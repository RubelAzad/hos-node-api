const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const labTestSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, unique: true },
    category: { type: Types.ObjectId, ref: 'LabCategory', default: null },
    description: { type: String, default: '' },
    specimenType: { type: String, default: 'blood' },
    preparation: { type: String, default: '' },
    unit: { type: String, default: '' },
    referenceRange: { type: String, default: '' },
    price: { type: Number, min: 0, default: 0 },
    turnaroundTime: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

labTestSchema.index({ name: 1 });
labTestSchema.index({ category: 1 });
labTestSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('LabTest', labTestSchema);
