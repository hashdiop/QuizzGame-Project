const mongoose = require('mongoose');

const quizParticipantSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

quizParticipantSchema.index({ quiz: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('QuizParticipant', quizParticipantSchema);
