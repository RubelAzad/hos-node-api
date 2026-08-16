const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const patientDocumentSchema = new Schema(
  {
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['report', 'prescription', 'id', 'insurance', 'other'], default: 'other' },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: '' },
    description: { type: String, default: '' },
    uploadedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

patientDocumentSchema.index({ patient: 1, type: 1 });
patientDocumentSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('PatientDocument', patientDocumentSchema);
