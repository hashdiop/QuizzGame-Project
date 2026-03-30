const ContactGroup = require('../models/ContactGroup');
const Contact = require('../models/Contact');

const list = async (req, res) => {
  try {
    const groups = await ContactGroup.find({ creator: req.user._id }).sort({ name: 1 });
    res.json({
      success: true,
      groups: groups.map((g) => ({ id: g._id, name: g.name, createdAt: g.createdAt })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const create = async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nom du groupe requis.' });
    }
    const group = await ContactGroup.create({ creator: req.user._id, name });
    res.status(201).json({
      success: true,
      group: { id: group._id, name: group.name, createdAt: group.createdAt },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const update = async (req, res) => {
  try {
    const group = await ContactGroup.findOne({ _id: req.params.groupId, creator: req.user._id });
    if (!group) return res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    const name = (req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nom du groupe requis.' });
    }
    group.name = name;
    await group.save();
    res.json({
      success: true,
      group: { id: group._id, name: group.name, createdAt: group.createdAt },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const remove = async (req, res) => {
  try {
    const group = await ContactGroup.findOne({ _id: req.params.groupId, creator: req.user._id });
    if (!group) return res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    await Contact.updateMany({ group: group._id }, { $unset: { group: 1 } });
    await ContactGroup.findByIdAndDelete(group._id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, create, update, remove };
