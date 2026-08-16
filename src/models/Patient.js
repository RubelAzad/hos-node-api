const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const patientSchema = new Schema(
  {
    patientId: { type: String, trim: true },
    user: { type: Types.ObjectId, ref: 'User', default: null },
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    name: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''], default: '' },
    maritalStatus: { type: String, enum: ['single', 'married', 'divorced', 'widowed', 'other', ''], default: '' },
    occupation: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    emergencyContact: {
      name: { type: String, default: '' },
      relationship: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    medicalHistory: [{ type: String }],
    chronicConditions: [{ type: String }],
    allergies: [
      {
        name: { type: String, default: '' },
        reaction: { type: String, default: '' },
        severity: { type: String, enum: ['mild', 'moderate', 'severe', ''], default: '' },
      },
    ],
    insurance: {
      provider: { type: String, default: '' },
      policyNumber: { type: String, default: '' },
      validUntil: { type: Date, default: null },
    },
    photo: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

patientSchema.index({ name: 1 });
patientSchema.index({ phone: 1 });
patientSchema.index({ email: 1 });
patientSchema.index({ patientId: 1 }, { unique: true });
patientSchema.index({ user: 1 });
patientSchema.index({ status: 1 });
patientSchema.plugin(softDeletePlugin);

patientSchema.pre('validate', async function () {
  if (!this.patientId) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'patient' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.patientId = `PAT-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Patient', patientSchema);
