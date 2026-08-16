const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const doctorSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', default: null },
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    departments: [{ type: Types.ObjectId, ref: 'Department' }],
    employeeId: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    dateOfBirth: { type: Date, default: null },
    qualification: [{ type: String }],
    specialization: { type: String, trim: true },
    experienceYears: { type: Number, default: 0 },
    licenseNumber: { type: String, trim: true },
    registrationNumber: { type: String, trim: true },
    consultationFee: { type: Number, min: 0, default: 0 },
    bio: { type: String, default: '' },
    photo: { type: String, default: '' },
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

doctorSchema.index({ name: 1 });
doctorSchema.index({ specialization: 1 });
doctorSchema.index({ status: 1 });
doctorSchema.index({ departments: 1 });
doctorSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Doctor', doctorSchema);
