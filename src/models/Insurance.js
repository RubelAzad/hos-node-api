const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const insuranceSchema = new Schema(
  {
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    provider: { type: String, required: true, trim: true },
    policyNumber: { type: String, required: true, trim: true },
    plan: { type: String, default: '' },
    holderName: { type: String, default: '' },
    holderRelationship: { type: String, default: 'self' },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    coveragePercent: { type: Number, min: 0, max: 100, default: 80 },
    status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

insuranceSchema.index({ patient: 1, status: 1 });
insuranceSchema.index({ policyNumber: 1 }, { unique: true });
insuranceSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Insurance', insuranceSchema);
