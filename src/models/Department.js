const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const departmentSchema = new Schema(
  {
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, unique: true, index: true },
    description: { type: String, default: '' },
    headDoctor: { type: Types.ObjectId, ref: 'Doctor', default: null },
    color: { type: String, default: '#1976d2' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

departmentSchema.index({ hospital: 1, branch: 1, name: 1 });
departmentSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Department', departmentSchema);
