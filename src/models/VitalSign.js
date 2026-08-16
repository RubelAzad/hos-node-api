const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const vitalSignSchema = new Schema(
  {
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    consultation: { type: Types.ObjectId, ref: 'Consultation', default: null },
    recordedBy: { type: Types.ObjectId, ref: 'User', default: null },
    recordedAt: { type: Date, default: Date.now },
    temperature: { type: Number, default: null },
    heartRate: { type: Number, default: null },
    bloodPressureSystolic: { type: Number, default: null },
    bloodPressureDiastolic: { type: Number, default: null },
    respiratoryRate: { type: Number, default: null },
    oxygenSaturation: { type: Number, default: null },
    height: { type: Number, default: null },
    weight: { type: Number, default: null },
    bmi: { type: Number, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

vitalSignSchema.index({ patient: 1, recordedAt: -1 });
vitalSignSchema.index({ consultation: 1 });
vitalSignSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('VitalSign', vitalSignSchema);
