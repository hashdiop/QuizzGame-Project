const Question = require('../models/Question');
const Quiz = require('../models/Quiz');

const list = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const questions = await Question.find({ quiz: req.params.quizId }).sort({ order: 1 });
    res.json({ success: true, questions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const create = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { order, text, type, options } = req.body;
    const question = await Question.create({
      quiz: quiz._id,
      order: order ?? 0,
      text,
      type,
      options: options || [],
    });
    res.status(201).json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const update = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate('quiz');
    if (!question) return res.status(404).json({ success: false, message: 'Question introuvable.' });
    const quiz = question.quiz;
    if (quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const { order, text, type, options } = req.body;
    if (order !== undefined) question.order = order;
    if (text !== undefined) question.text = text;
    if (type !== undefined) question.type = type;
    if (options !== undefined) question.options = options;
    await question.save();
    res.json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const remove = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate('quiz');
    if (!question) return res.status(404).json({ success: false, message: 'Question introuvable.' });
    if (question.quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    await Question.findByIdAndDelete(question._id);
    res.json({ success: true, message: 'Question supprimée.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, create, update, remove };
