const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ContactGroup',
      default: null,
    },
  },
  { timestamps: true }
);

contactSchema.index({ creator: 1, email: 1 }, { unique: true });
contactSchema.index({ creator: 1, group: 1 });

module.exports = mongoose.model('Contact', contactSchema);
