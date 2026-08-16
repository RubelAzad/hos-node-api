const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const medicineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    genericName: { type: String, default: '' },
    brandName: { type: String, default: '' },
    category: { type: Types.ObjectId, ref: 'MedicineCategory', default: null, index: true },
    code: { type: String, trim: true, unique: true, sparse: true },
    unit: { type: String, enum: ['tablet', 'capsule', 'ml', 'mg', 'piece', 'vial', 'bottle', 'pack', 'drop', 'unit'], default: 'unit' },
    strength: { type: String, default: '' },
    price: { type: Number, min: 0, default: 0 },
    costPrice: { type: Number, min: 0, default: 0 },
    stock: { type: Number, min: 0, default: 0 },
    reorderLevel: { type: Number, min: 0, default: 10 },
    expiryDate: { type: Date, default: null },
    batchNumber: { type: String, default: '' },
    manufacturer: { type: String, default: '' },
    requiresPrescription: { type: Boolean, default: false },
    description: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive', 'discontinued'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

medicineSchema.index({ name: 1 });
medicineSchema.index({ genericName: 1 });
medicineSchema.index({ status: 1 });
medicineSchema.index({ stock: 1 });
medicineSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Medicine', medicineSchema);
