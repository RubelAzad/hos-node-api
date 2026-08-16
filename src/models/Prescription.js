const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const prescriptionItemSchema = new Schema(
  {
    medicine: { type: Types.ObjectId, ref: 'Medicine', default: null },
    name: { type: String, required: true, trim: true },
    dosage: { type: String, default: '' },
    frequency: { type: String, default: '' },
    duration: { type: String, default: '' },
    instructions: { type: String, default: '' },
    quantity: { type: Number, min: 1, default: 1 },
  },
  { _id: true }
);

const prescriptionSchema = new Schema(
  {
    prescriptionNo: { type: String, unique: true, trim: true },
    consultation: { type: Types.ObjectId, ref: 'Consultation', default: null, index: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    diagnosis: { type: String, default: '' },
    items: [prescriptionItemSchema],
    notes: { type: String, default: '' },
    status: { type: String, enum: ['active', 'dispensed', 'completed', 'cancelled'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

prescriptionSchema.index({ patient: 1, createdAt: -1 });
prescriptionSchema.index({ doctor: 1, createdAt: -1 });
prescriptionSchema.index({ status: 1 });
prescriptionSchema.plugin(softDeletePlugin);

prescriptionSchema.pre('validate', async function () {
  if (!this.prescriptionNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'prescription' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.prescriptionNo = `RX-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Prescription', prescriptionSchema);
