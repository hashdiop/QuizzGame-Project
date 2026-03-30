const mongoose = require('mongoose');

const contactGroupSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

contactGroupSchema.index({ creator: 1 });

module.exports = mongoose.model('ContactGroup', contactGroupSchema);
