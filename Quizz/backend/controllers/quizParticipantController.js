const QuizParticipant = require('../models/QuizParticipant');
const QuizLink = require('../models/QuizLink');
const Quiz = require('../models/Quiz');
const Contact = require('../models/Contact');
const { generateLinkToken } = require('../utils/generateToken');
const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BULK_EMAILS = 500;

function parseEmailsFromBuffer(buffer, mimeType) {
  const emails = [];
  const errors = [];
  const isCsv = mimeType === 'text/csv' || mimeType === 'application/csv';
  if (isCsv) {
    const content = buffer.toString('utf8');
    const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true });
    const colNames = rows[0] ? Object.keys(rows[0]).map((k) => k.toLowerCase()) : [];
    const emailCol = colNames.find((c) => ['email', 'e-mail', 'mail'].includes(c)) || colNames[0];
    if (!emailCol) return { emails: [], errors: [{ row: 1, reason: 'no_email_column' }] };
    rows.forEach((row, i) => {
      const raw = row[emailCol] || row[Object.keys(row).find((k) => k.toLowerCase() === emailCol)];
      const email = (raw || '').toString().toLowerCase().trim();
      if (!email) {
        errors.push({ row: i + 2, email: raw, reason: 'empty' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        errors.push({ row: i + 2, email: raw, reason: 'invalid_format' });
        return;
      }
      emails.push({ email, row: i + 2 });
    });
  } else {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    const colNames = data[0] ? Object.keys(data[0]).map((k) => (k || '').toString().toLowerCase()) : [];
    const emailCol = colNames.find((c) => ['email', 'e-mail', 'mail'].includes(c)) || colNames[0];
    if (!emailCol) return { emails: [], errors: [{ row: 1, reason: 'no_email_column' }] };
    data.forEach((row, i) => {
      const key = Object.keys(row).find((k) => k.toLowerCase() === emailCol);
      const raw = key ? row[key] : '';
      const email = (raw || '').toString().toLowerCase().trim();
      if (!email) {
        errors.push({ row: i + 2, email: raw, reason: 'empty' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        errors.push({ row: i + 2, email: raw, reason: 'invalid_format' });
        return;
      }
      emails.push({ email, row: i + 2 });
    });
  }
  return { emails, errors };
}

const list = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const participants = await QuizParticipant.find({ quiz: req.params.quizId }).sort({ createdAt: -1 });
    const links = await QuizLink.find({ quiz: req.params.quizId });
    const linkByEmail = new Map(links.map((l) => [l.participantEmail, l]));
    res.json({
      success: true,
      participants: participants.map((p) => ({
        id: p._id,
        email: p.email,
        createdAt: p.createdAt,
        hasLink: linkByEmail.has(p.email),
        linkId: linkByEmail.get(p.email)?._id,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const addOne = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const email = (req.body.email || '').toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email requis.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Format email invalide.' });
    }
    const existing = await QuizParticipant.findOne({ quiz: quiz._id, email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà dans la liste.' });
    }
    const participant = await QuizParticipant.create({ quiz: quiz._id, email });
    res.status(201).json({
      success: true,
      participant: { id: participant._id, email: participant.email, createdAt: participant.createdAt, hasLink: false },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const addBulk = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Fichier requis (CSV ou Excel).' });
    }
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { emails: rawEmails, errors: parseErrors } = parseEmailsFromBuffer(req.file.buffer, req.file.mimetype);
    if (rawEmails.length > MAX_BULK_EMAILS) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${MAX_BULK_EMAILS} emails par fichier. Reçu: ${rawEmails.length}.`,
      });
    }
    const seen = new Set();
    const uniqueEmails = [];
    rawEmails.forEach(({ email }) => {
      if (!seen.has(email)) {
        seen.add(email);
        uniqueEmails.push(email);
      }
    });
    const existing = await QuizParticipant.find({ quiz: quiz._id, email: { $in: uniqueEmails } });
    const existingSet = new Set(existing.map((p) => p.email));
    const toAdd = uniqueEmails.filter((e) => !existingSet.has(e));
    const added = await QuizParticipant.insertMany(toAdd.map((email) => ({ quiz: quiz._id, email })));
    res.status(201).json({
      success: true,
      added: added.length,
      skipped: uniqueEmails.length - added.length,
      participants: added.map((p) => ({ id: p._id, email: p.email, createdAt: p.createdAt, hasLink: false })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const update = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const participant = await QuizParticipant.findOne({ _id: req.params.participantId, quiz: req.params.quizId });
    if (!participant) return res.status(404).json({ success: false, message: 'Participant introuvable.' });
    const email = (req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ success: false, message: 'Email requis.' });
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Format email invalide.' });
    }
    const duplicate = await QuizParticipant.findOne({ quiz: quiz._id, email, _id: { $ne: participant._id } });
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà dans la liste.' });
    }
    const oldEmail = participant.email;
    participant.email = email;
    await participant.save();
    await QuizLink.updateOne(
      { quiz: quiz._id, participantEmail: oldEmail },
      { $set: { participantEmail: email } }
    );
    res.json({
      success: true,
      participant: { id: participant._id, email: participant.email, createdAt: participant.createdAt },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const remove = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const participant = await QuizParticipant.findOne({ _id: req.params.participantId, quiz: req.params.quizId });
    if (!participant) return res.status(404).json({ success: false, message: 'Participant introuvable.' });
    await QuizLink.deleteOne({ quiz: quiz._id, participantEmail: participant.email });
    await QuizParticipant.findByIdAndDelete(participant._id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const generateLink = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const participant = await QuizParticipant.findOne({ _id: req.params.participantId, quiz: req.params.quizId });
    if (!participant) return res.status(404).json({ success: false, message: 'Participant introuvable.' });
    let existing = await QuizLink.findOne({ quiz: quiz._id, participantEmail: participant.email });
    if (existing) {
      return res.json({
        success: true,
        link: {
          id: existing._id,
          token: existing.token,
          participantEmail: existing.participantEmail,
          used: existing.used,
          usedAt: existing.usedAt,
          expiresAt: existing.expiresAt,
        },
      });
    }
    let token = generateLinkToken();
    while (await QuizLink.findOne({ token })) token = generateLinkToken();
    const link = await QuizLink.create({
      quiz: quiz._id,
      participantEmail: participant.email,
      token,
    });
    res.status(201).json({
      success: true,
      link: {
        id: link._id,
        token: link.token,
        participantEmail: link.participantEmail,
        used: link.used,
        usedAt: link.usedAt,
        expiresAt: link.expiresAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const generateAll = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const participants = await QuizParticipant.find({ quiz: quiz._id });
    const existingLinks = await QuizLink.find({ quiz: quiz._id });
    const existingEmails = new Set(existingLinks.map((l) => l.participantEmail));
    const toGenerate = participants.filter((p) => !existingEmails.has(p.email));
    const created = [];
    for (const p of toGenerate) {
      let token = generateLinkToken();
      while (await QuizLink.findOne({ token })) token = generateLinkToken();
      const link = await QuizLink.create({
        quiz: quiz._id,
        participantEmail: p.email,
        token,
      });
      created.push({
        id: link._id,
        token: link.token,
        participantEmail: link.participantEmail,
        used: link.used,
        usedAt: link.usedAt,
        expiresAt: link.expiresAt,
      });
    }
    res.status(201).json({
      success: true,
      generated: created.length,
      links: created,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const importFromAddressBook = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { contactIds, groupId } = req.body;
    let contacts = [];
    if (groupId) {
      contacts = await Contact.find({ creator: req.user._id, group: groupId });
    } else if (Array.isArray(contactIds) && contactIds.length > 0) {
      contacts = await Contact.find({ _id: { $in: contactIds }, creator: req.user._id });
    } else {
      return res.status(400).json({ success: false, message: 'Indiquez contactIds ou groupId.' });
    }
    const emails = [...new Set(contacts.map((c) => c.email))];
    if (emails.length === 0) {
      return res.json({ success: true, added: 0, skipped: 0, participants: [] });
    }
    const existing = await QuizParticipant.find({ quiz: quiz._id, email: { $in: emails } });
    const existingSet = new Set(existing.map((p) => p.email));
    const toAdd = emails.filter((e) => !existingSet.has(e));
    const added = await QuizParticipant.insertMany(toAdd.map((email) => ({ quiz: quiz._id, email })));
    const allParticipants = await QuizParticipant.find({ quiz: quiz._id }).sort({ createdAt: -1 });
    const links = await QuizLink.find({ quiz: quiz._id });
    const linkByEmail = new Map(links.map((l) => [l.participantEmail, l]));
    res.status(201).json({
      success: true,
      added: added.length,
      skipped: emails.length - added.length,
      participants: allParticipants.map((p) => ({
        id: p._id,
        email: p.email,
        createdAt: p.createdAt,
        hasLink: linkByEmail.has(p.email),
        linkId: linkByEmail.get(p.email)?._id,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, addOne, addBulk, update, remove, generateLink, generateAll, importFromAddressBook };
