const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema } = mongoose;

const hospitalSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, unique: true, index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    website: { type: String, default: '' },
    logo: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    currency: { type: String, default: 'USD' },
    timezone: { type: String, default: 'UTC' },
    isDefault: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

hospitalSchema.index({ name: 1 });
hospitalSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Hospital', hospitalSchema);
