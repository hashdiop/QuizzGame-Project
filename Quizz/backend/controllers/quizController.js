const Quiz = require('../models/Quiz');
const QuizParticipant = require('../models/QuizParticipant');
const QuizLink = require('../models/QuizLink');
const QuizAttempt = require('../models/QuizAttempt');

const list = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = req.user.role === 'admin' ? {} : { creator: req.user._id };
    if (status && ['draft', 'published'].includes(status)) filter.status = status;
    const quizzes = await Quiz.find(filter).populate('creator', 'email').sort({ createdAt: -1 });
    res.json({ success: true, quizzes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const create = async (req, res) => {
  try {
    if (req.user.role !== 'creator') {
      return res.status(403).json({ success: false, message: 'Seuls les créateurs peuvent créer un quiz.' });
    }
    const { title, description, status, availableFrom, availableUntil } = req.body;
    const quiz = await Quiz.create({
      title,
      description: description || undefined,
      creator: req.user._id,
      status: status || 'draft',
      availableFrom: availableFrom ? new Date(availableFrom) : undefined,
      availableUntil: availableUntil ? new Date(availableUntil) : undefined,
    });
    await quiz.populate('creator', 'email');
    res.status(201).json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const getOne = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('creator', 'email');
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    }
    if (req.user.role !== 'admin' && quiz.creator._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const update = async (req, res) => {
  try {
    let quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    }
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { title, description, status, availableFrom, availableUntil } = req.body;
    if (title !== undefined) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (status !== undefined) quiz.status = status;
    if (availableFrom !== undefined) quiz.availableFrom = availableFrom ? new Date(availableFrom) : null;
    if (availableUntil !== undefined) quiz.availableUntil = availableUntil ? new Date(availableUntil) : null;
    await quiz.save();
    await quiz.populate('creator', 'email');
    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const remove = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    }
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const Question = require('../models/Question');
    const QuizLink = require('../models/QuizLink');
    const QuizAttempt = require('../models/QuizAttempt');
    const links = await QuizLink.find({ quiz: quiz._id });
    const linkIds = links.map((l) => l._id);
    await QuizAttempt.deleteMany({ quizLink: { $in: linkIds } });
    await QuizLink.deleteMany({ quiz: quiz._id });
    await Question.deleteMany({ quiz: quiz._id });
    await Quiz.findByIdAndDelete(quiz._id);
    res.json({ success: true, message: 'Quiz supprimé.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const stats = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    }
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const links = await QuizLink.find({ quiz: quiz._id }).select('_id used').lean();
    const linkIds = links.map((l) => l._id);
    const [participantsCount, attemptDocs] = await Promise.all([
      QuizParticipant.countDocuments({ quiz: quiz._id }),
      linkIds.length === 0 ? [] : QuizAttempt.find({ quizLink: { $in: linkIds } }).select('score maxScore').lean(),
    ]);
    const linksCount = links.length;
    const linksUsedCount = links.filter((l) => l.used).length;
    const attemptsCount = attemptDocs.length;
    const maxScore = attemptDocs[0]?.maxScore ?? 0;
    const totalScore = attemptDocs.reduce((sum, a) => sum + (a.score ?? 0), 0);
    const averageScore = attemptsCount > 0 ? Math.round((totalScore / attemptsCount) * 10) / 10 : null;

    res.json({
      success: true,
      stats: {
        participantsCount,
        linksCount,
        linksUsedCount,
        linksActiveCount: linksCount - linksUsedCount,
        attemptsCount,
        maxScore,
        averageScore,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, create, getOne, update, remove, stats };
