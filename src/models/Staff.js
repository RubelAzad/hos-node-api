const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const staffSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', default: null },
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    department: { type: Types.ObjectId, ref: 'Department', default: null, index: true },
    employeeId: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    designation: { type: String, trim: true },
    role: { type: String, trim: true },
    joiningDate: { type: Date, default: null },
    salary: { type: Number, min: 0, default: 0 },
    bloodGroup: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

staffSchema.index({ name: 1 });
staffSchema.index({ designation: 1 });
staffSchema.index({ status: 1 });
staffSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Staff', staffSchema);
