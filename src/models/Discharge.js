const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const dischargeSchema = new Schema(
  {
    admission: { type: Types.ObjectId, ref: 'Admission', required: true, unique: true, index: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    dischargedAt: { type: Date, default: Date.now },
    dischargeType: { type: String, enum: ['recovered', 'referred', 'absconded', 'death', 'lama', 'transfer'], default: 'recovered' },
    reason: { type: String, default: '' },
    summary: { type: String, default: '' },
    medications: { type: String, default: '' },
    followUp: { type: String, default: '' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

dischargeSchema.index({ patient: 1, dischargedAt: -1 });
dischargeSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Discharge', dischargeSchema);
