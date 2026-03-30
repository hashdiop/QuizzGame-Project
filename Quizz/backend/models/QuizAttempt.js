const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  chosenOptionIndices: [Number],
  booleanValue: { type: Boolean },
  textValue: { type: String },
});

const quizAttemptSchema = new mongoose.Schema(
  {
    quizLink: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizLink',
      required: true,
      unique: true,
    },
    answers: [answerSchema],
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ quizLink: 1 }, { unique: true });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
