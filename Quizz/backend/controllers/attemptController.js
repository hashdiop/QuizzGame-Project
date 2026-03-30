const QuizAttempt = require('../models/QuizAttempt');
const QuizLink = require('../models/QuizLink');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');

const list = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const links = await QuizLink.find({ quiz: quiz._id }).select('_id');
    const linkIds = links.map((l) => l._id);
    const attempts = await QuizAttempt.find({ quizLink: { $in: linkIds } })
      .populate('quizLink', 'participantEmail')
      .sort({ completedAt: -1 });
    res.json({
      success: true,
      attempts: attempts.map((a) => ({
        id: a._id,
        participantEmail: a.quizLink.participantEmail,
        score: a.score,
        maxScore: a.maxScore,
        completedAt: a.completedAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const getOne = async (req, res) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.id).populate({
      path: 'quizLink',
      populate: { path: 'quiz' },
    }).lean();
    if (!attempt) return res.status(404).json({ success: false, message: 'Tentative introuvable.' });
    const quiz = attempt.quizLink?.quiz;
    if (!quiz) return res.status(404).json({ success: false, message: 'Tentative introuvable.' });
    if (req.user.role !== 'admin' && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }
    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 }).lean();
    res.json({
      success: true,
      attempt: {
        id: attempt._id,
        score: attempt.score,
        maxScore: attempt.maxScore,
        completedAt: attempt.completedAt,
        participantEmail: attempt.quizLink?.participantEmail,
        answers: (attempt.answers || []).map((a) => ({
          questionId: a.questionId?.toString(),
          chosenOptionIndices: a.chosenOptionIndices,
          booleanValue: a.booleanValue,
          textValue: a.textValue,
        })),
      },
      questions: questions.map((q) => ({
        id: q._id.toString(),
        text: q.text,
        type: q.type,
        options: (q.options || []).map((o) => ({ text: o.text, isCorrect: !!o.isCorrect })),
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, getOne };
