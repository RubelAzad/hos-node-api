const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const wardSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, unique: true, sparse: true },
    department: { type: Types.ObjectId, ref: 'Department', default: null },
    capacity: { type: Number, min: 1, default: 10 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

wardSchema.index({ name: 1 });
wardSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Ward', wardSchema);
