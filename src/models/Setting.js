const mongoose = require('mongoose');

const { Schema } = mongoose;

const settingSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: Schema.Types.Mixed, default: null },
    type: { type: String, enum: ['string', 'number', 'boolean', 'json'], default: 'string' },
    description: { type: String, default: '' },
    isSystem: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

settingSchema.index({ key: 1 }, { unique: true });

module.exports = mongoose.model('Setting', settingSchema);
