const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const consultationSchema = new Schema(
  {
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    appointment: { type: Types.ObjectId, ref: 'Appointment', default: null },
    department: { type: Types.ObjectId, ref: 'Department', default: null, index: true },
    symptoms: [{ type: String }],
    subjective: { type: String, default: '' },
    objective: { type: String, default: '' },
    assessment: { type: String, default: '' },
    plan: { type: String, default: '' },
    height: { type: Number, default: null },
    weight: { type: Number, default: null },
    temperature: { type: Number, default: null },
    bloodPressureSystolic: { type: Number, default: null },
    bloodPressureDiastolic: { type: Number, default: null },
    heartRate: { type: Number, default: null },
    respiratoryRate: { type: Number, default: null },
    oxygenSaturation: { type: Number, default: null },
    status: { type: String, enum: ['in_progress', 'completed', 'cancelled'], default: 'in_progress' },
    followUpDate: { type: Date, default: null },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

consultationSchema.index({ patient: 1, createdAt: -1 });
consultationSchema.index({ doctor: 1, createdAt: -1 });
consultationSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Consultation', consultationSchema);
