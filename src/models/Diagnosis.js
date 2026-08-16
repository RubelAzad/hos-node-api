const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const diagnosisSchema = new Schema(
  {
    consultation: { type: Types.ObjectId, ref: 'Consultation', required: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    icdCode: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'resolved', 'chronic'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

diagnosisSchema.index({ patient: 1, status: 1 });
diagnosisSchema.index({ consultation: 1 });
diagnosisSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Diagnosis', diagnosisSchema);
