const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  isCorrect: { type: Boolean, default: false },
});

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    order: { type: Number, required: true, default: 0 },
    text: { type: String, required: [true, 'Texte de la question requis'] },
    type: {
      type: String,
      enum: ['single', 'multiple', 'boolean', 'text'],
      required: true,
    },
    options: [optionSchema],
  },
  { timestamps: true }
);

questionSchema.index({ quiz: 1, order: 1 });

module.exports = mongoose.model('Question', questionSchema);
