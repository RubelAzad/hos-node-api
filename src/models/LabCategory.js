const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const labCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, default: '' },
    color: { type: String, default: '#7b1fa2' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

labCategorySchema.plugin(softDeletePlugin);

module.exports = mongoose.model('LabCategory', labCategorySchema);
