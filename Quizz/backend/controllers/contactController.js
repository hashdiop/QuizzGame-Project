const Contact = require('../models/Contact');
const ContactGroup = require('../models/ContactGroup');
const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');
const multer = require('multer');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BULK = 500;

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
      if (!email) return;
      if (!EMAIL_REGEX.test(email)) return;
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
      if (!email) return;
      if (!EMAIL_REGEX.test(email)) return;
      emails.push({ email, row: i + 2 });
    });
  }
  return { emails, errors };
}

const list = async (req, res) => {
  try {
    const query = { creator: req.user._id };
    if (req.query.groupId) query.group = req.query.groupId;
    const contacts = await Contact.find(query).populate('group', 'name').sort({ email: 1 });
    res.json({
      success: true,
      contacts: contacts.map((c) => ({
        id: c._id,
        email: c.email,
        groupId: c.group?._id,
        groupName: c.group?.name,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const addOne = async (req, res) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ success: false, message: 'Email requis.' });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ success: false, message: 'Format email invalide.' });
    const groupId = req.body.groupId || null;
    if (groupId) {
      const group = await ContactGroup.findOne({ _id: groupId, creator: req.user._id });
      if (!group) return res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    }
    const existing = await Contact.findOne({ creator: req.user._id, email });
    if (existing) return res.status(400).json({ success: false, message: 'Cet email est déjà dans le carnet.' });
    const contact = await Contact.create({ creator: req.user._id, email, group: groupId });
    const populated = await Contact.findById(contact._id).populate('group', 'name');
    res.status(201).json({
      success: true,
      contact: {
        id: populated._id,
        email: populated.email,
        groupId: populated.group?._id,
        groupName: populated.group?.name,
        createdAt: populated.createdAt,
      },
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
    const groupId = req.body.groupId || null;
    if (groupId) {
      const group = await ContactGroup.findOne({ _id: groupId, creator: req.user._id });
      if (!group) return res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    }
    const { emails: rawEmails } = parseEmailsFromBuffer(req.file.buffer, req.file.mimetype);
    if (rawEmails.length > MAX_BULK) {
      return res.status(400).json({ success: false, message: `Maximum ${MAX_BULK} emails par fichier. Reçu: ${rawEmails.length}.` });
    }
    const seen = new Set();
    const uniqueEmails = [];
    rawEmails.forEach(({ email }) => {
      if (!seen.has(email)) { seen.add(email); uniqueEmails.push(email); }
    });
    const existing = await Contact.find({ creator: req.user._id, email: { $in: uniqueEmails } });
    const existingSet = new Set(existing.map((c) => c.email));
    const toAdd = uniqueEmails.filter((e) => !existingSet.has(e));
    const added = await Contact.insertMany(toAdd.map((email) => ({ creator: req.user._id, email, group: groupId })));
    res.status(201).json({
      success: true,
      added: added.length,
      skipped: uniqueEmails.length - added.length,
      contacts: added.map((c) => ({ id: c._id, email: c.email, groupId, createdAt: c.createdAt })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const update = async (req, res) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, creator: req.user._id });
    if (!contact) return res.status(404).json({ success: false, message: 'Contact introuvable.' });
    const email = (req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ success: false, message: 'Email requis.' });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ success: false, message: 'Format email invalide.' });
    const groupId = req.body.groupId !== undefined ? req.body.groupId : contact.group?.toString();
    if (groupId) {
      const group = await ContactGroup.findOne({ _id: groupId, creator: req.user._id });
      if (!group) return res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    }
    const duplicate = await Contact.findOne({ creator: req.user._id, email, _id: { $ne: contact._id } });
    if (duplicate) return res.status(400).json({ success: false, message: 'Cet email est déjà dans le carnet.' });
    contact.email = email;
    contact.group = groupId || null;
    await contact.save();
    const populated = await Contact.findById(contact._id).populate('group', 'name');
    res.json({
      success: true,
      contact: {
        id: populated._id,
        email: populated.email,
        groupId: populated.group?._id,
        groupName: populated.group?.name,
        createdAt: populated.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const remove = async (req, res) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, creator: req.user._id });
    if (!contact) return res.status(404).json({ success: false, message: 'Contact introuvable.' });
    await Contact.findByIdAndDelete(contact._id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, addOne, addBulk, update, remove };
