const QuizLink = require('../models/QuizLink');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { generateLinkToken } = require('../utils/generateToken');
const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const MAX_BULK_EMAILS = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildLinkUrl(token) {
  return `${BASE_URL}/api/play/${token}`;
}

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

const createOne = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { participantEmail, expiresAt } = req.body;
    const email = (participantEmail || '').toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email participant requis.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Format email invalide.' });
    }
    const existing = await QuizLink.findOne({ quiz: quiz._id, participantEmail: email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Un lien existe déjà pour cet email sur ce quiz.',
      });
    }
    let token = generateLinkToken();
    while (await QuizLink.findOne({ token })) token = generateLinkToken();
    const link = await QuizLink.create({
      quiz: quiz._id,
      participantEmail: email,
      token,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });
    res.status(201).json({
      success: true,
      link: {
        email: link.participantEmail,
        token: link.token,
        url: buildLinkUrl(link.token),
        expiresAt: link.expiresAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const createBulk = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Fichier requis (CSV ou Excel).' });
    }
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    }
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const mime = req.file.mimetype;
    const buffer = req.file.buffer;
    const { emails: rawEmails, errors: parseErrors } = parseEmailsFromBuffer(buffer, mime);

    if (rawEmails.length > MAX_BULK_EMAILS) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${MAX_BULK_EMAILS} emails par fichier. Reçu: ${rawEmails.length}.`,
      });
    }

    const seen = new Set();
    const duplicates = [];
    const uniqueEmails = [];
    rawEmails.forEach(({ email, row }) => {
      if (seen.has(email)) {
        duplicates.push({ row, email, reason: 'duplicate' });
      } else {
        seen.add(email);
        uniqueEmails.push({ email, row });
      }
    });

    const existingLinks = await QuizLink.find({
      quiz: quiz._id,
      participantEmail: { $in: uniqueEmails.map((e) => e.email) },
    });
    const existingSet = new Set(existingLinks.map((l) => l.participantEmail));

    const toCreate = uniqueEmails.filter((e) => !existingSet.has(e.email));
    const alreadyHasLink = uniqueEmails.filter((e) => existingSet.has(e.email));

    const linksCreated = [];
    const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : undefined;

    for (const { email } of toCreate) {
      let token = generateLinkToken();
      while (await QuizLink.findOne({ token })) token = generateLinkToken();
      const link = await QuizLink.create({
        quiz: quiz._id,
        participantEmail: email,
        token,
        expiresAt,
      });
      linksCreated.push({
        email: link.participantEmail,
        link: buildLinkUrl(link.token),
        expiresAt: link.expiresAt,
      });
    }

    const errors = [
      ...parseErrors,
      ...duplicates,
      ...alreadyHasLink.map((e) => ({ row: e.row, email: e.email, reason: 'alreadyHasLink' })),
    ];

    res.status(201).json({
      success: true,
      created: linksCreated.length,
      skipped: {
        duplicates: duplicates.length,
        invalid: parseErrors.length,
        alreadyHasLink: alreadyHasLink.length,
      },
      links: linksCreated,
      errors: errors.length ? errors : undefined,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const regenerate = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const link = await QuizLink.findOne({ _id: req.params.linkId, quiz: req.params.quizId });
    if (!link) return res.status(404).json({ success: false, message: 'Lien introuvable.' });
    let newToken = generateLinkToken();
    while (await QuizLink.findOne({ token: newToken })) newToken = generateLinkToken();
    link.token = newToken;
    link.used = false;
    link.usedAt = undefined;
    await link.save();
    res.json({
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

const list = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const links = await QuizLink.find({ quiz: req.params.quizId }).sort({ createdAt: -1 });
    const usedLinkIds = links.filter((l) => l.used).map((l) => l._id);
    const attempts = usedLinkIds.length
      ? await QuizAttempt.find({ quizLink: { $in: usedLinkIds } }).lean()
      : [];
    const attemptByLinkId = new Map(attempts.map((a) => [a.quizLink.toString(), a]));

    res.json({
      success: true,
      links: links.map((l) => {
        const base = {
          id: l._id,
          token: l.token,
          participantEmail: l.participantEmail,
          used: l.used,
          usedAt: l.usedAt,
          expiresAt: l.expiresAt,
          createdAt: l.createdAt,
        };
        if (l.used) {
          const attempt = attemptByLinkId.get(l._id.toString());
          if (attempt) {
            base.score = attempt.score;
            base.maxScore = attempt.maxScore;
            base.completedAt = attempt.createdAt;
          }
        }
        return base;
      }),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const removeLink = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const link = await QuizLink.findOne({ _id: req.params.linkId, quiz: req.params.quizId });
    if (!link) return res.status(404).json({ success: false, message: 'Lien introuvable.' });
    await QuizLink.findByIdAndDelete(link._id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { createOne, createBulk, list, regenerate, removeLink };
