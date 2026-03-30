const QuizLink = require('../models/QuizLink');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const QuizAttempt = require('../models/QuizAttempt');
const User = require('../models/User');
const { checkQuizAvailability } = require('../middleware/validateQuizAvailability');
const { sendScoreToParticipant, sendScoreNotificationToCreator } = require('../services/email');

const getByToken = async (req, res) => {
  try {
    const link = await QuizLink.findOne({ token: req.params.token }).populate('quiz');
    if (!link) {
      return res.status(404).json({ success: false, message: 'Lien invalide ou introuvable.' });
    }
    if (link.used) {
      return res.status(403).json({ success: false, message: 'Ce lien a déjà été utilisé.' });
    }
    if (link.expiresAt && new Date() > new Date(link.expiresAt)) {
      return res.status(403).json({ success: false, message: 'Ce lien a expiré.' });
    }
    const quiz = link.quiz;
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    const availability = checkQuizAvailability(quiz);
    if (!availability.valid) {
      return res.status(403).json({ success: false, message: availability.message });
    }
    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 });
    const quizPublic = {
      id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      availableFrom: quiz.availableFrom,
      availableUntil: quiz.availableUntil,
    };
    const questionsPublic = questions.map((q) => ({
      id: q._id,
      order: q.order,
      text: q.text,
      type: q.type,
      options: q.type === 'text' ? [] : q.options.map((o, idx) => ({ index: idx, text: o.text })),
    }));
    res.json({
      success: true,
      quiz: quizPublic,
      questions: questionsPublic,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const submit = async (req, res) => {
  try {
    const link = await QuizLink.findOne({ token: req.params.token }).populate('quiz');
    if (!link) {
      return res.status(404).json({ success: false, message: 'Lien invalide ou introuvable.' });
    }
    if (link.used) {
      return res.status(403).json({ success: false, message: 'Ce lien a déjà été utilisé.' });
    }
    if (link.expiresAt && new Date() > new Date(link.expiresAt)) {
      return res.status(403).json({ success: false, message: 'Ce lien a expiré.' });
    }
    const quiz = link.quiz;
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz introuvable.' });
    const availability = checkQuizAvailability(quiz);
    if (!availability.valid) {
      return res.status(403).json({ success: false, message: availability.message });
    }

    const answers = req.body.answers;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'answers doit être un tableau.' });
    }

    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 });
    const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));
    let score = 0;
    const answerDocs = [];

    const normalizeText = (s) => (s || '').trim().toLowerCase();

    for (const a of answers) {
      const q = questionMap.get(a.questionId);
      if (!q) continue;
      let correct = false;
      if (q.type === 'boolean') {
        const userVal = a.booleanValue;
        const correctOpt = q.options.find((o) => o.isCorrect);
        const correctBool = correctOpt && (correctOpt.text || '').toLowerCase().includes('vrai');
        correct = userVal === correctBool;
      } else if (q.type === 'text') {
        const userText = normalizeText(a.textValue);
        const accepted = (q.options || []).map((o) => normalizeText(o.text)).filter(Boolean);
        correct = accepted.length > 0 && accepted.includes(userText);
      } else {
        const chosen = (a.chosenOptionIndices || []).sort((x, y) => x - y);
        const correctIndices = q.options
          .map((o, i) => (o.isCorrect ? i : -1))
          .filter((i) => i >= 0)
          .sort((x, y) => x - y);
        correct =
          chosen.length === correctIndices.length &&
          chosen.every((c, i) => c === correctIndices[i]);
      }
      if (correct) score++;
      answerDocs.push({
        questionId: q._id,
        chosenOptionIndices: a.chosenOptionIndices,
        booleanValue: a.booleanValue,
        textValue: a.textValue,
      });
    }

    const maxScore = questions.length;
    const attempt = await QuizAttempt.create({
      quizLink: link._id,
      answers: answerDocs,
      score,
      maxScore,
    });

    link.used = true;
    link.usedAt = new Date();
    await link.save();

    const participantEmail = link.participantEmail;
    const quizTitle = quiz.title || 'Quiz';
    const finalScore = attempt.score;
    const finalMaxScore = attempt.maxScore;

    sendScoreToParticipant(participantEmail, quizTitle, finalScore, finalMaxScore).catch(() => {});

    const creator = await User.findById(quiz.creator).select('email').lean();
    if (creator?.email) {
      sendScoreNotificationToCreator(creator.email, participantEmail, quizTitle, finalScore, finalMaxScore).catch(() => {});
    }

    res.json({
      success: true,
      score: attempt.score,
      maxScore: attempt.maxScore,
      completedAt: attempt.completedAt,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { getByToken, submit };
