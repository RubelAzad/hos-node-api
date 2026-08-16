const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const treatmentPlanSchema = new Schema(
  {
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    consultation: { type: Types.ObjectId, ref: 'Consultation', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

treatmentPlanSchema.index({ patient: 1, status: 1 });
treatmentPlanSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('TreatmentPlan', treatmentPlanSchema);
