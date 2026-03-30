const mongoose = require('mongoose');

const quizLinkSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    participantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    token: { type: String, required: true, unique: true },
    used: { type: Boolean, default: false },
    usedAt: { type: Date },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

quizLinkSchema.index({ token: 1 }, { unique: true });
quizLinkSchema.index({ quiz: 1, participantEmail: 1 });

module.exports = mongoose.model('QuizLink', quizLinkSchema);
