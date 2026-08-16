const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const pharmacySaleItemSchema = new Schema(
  {
    medicine: { type: Types.ObjectId, ref: 'Medicine', required: true },
    name: { type: String, trim: true, default: '' },
    quantity: { type: Number, min: 1, required: true },
    price: { type: Number, min: 0, default: 0 },
    total: { type: Number, default: 0 },
  },
  { _id: true }
);

const pharmacySaleSchema = new Schema(
  {
    saleNo: { type: String, unique: true, trim: true },
    patient: { type: Types.ObjectId, ref: 'Patient', default: null, index: true },
    prescription: { type: Types.ObjectId, ref: 'Prescription', default: null },
    items: [pharmacySaleItemSchema],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, min: 0, default: 0 },
    tax: { type: Number, min: 0, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ['cash', 'card', 'mobile', 'insurance', 'other'], default: 'cash' },
    status: { type: String, enum: ['completed', 'cancelled', 'refunded'], default: 'completed' },
    refundAmount: { type: Number, min: 0, default: 0 },
    refundReason: { type: String, default: '' },
    soldBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

pharmacySaleSchema.index({ patient: 1, createdAt: -1 });
pharmacySaleSchema.index({ createdAt: -1 });
pharmacySaleSchema.index({ status: 1 });
pharmacySaleSchema.plugin(softDeletePlugin);

pharmacySaleSchema.pre('validate', async function () {
  if (!this.saleNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'pharmacySale' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.saleNo = `SL-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('PharmacySale', pharmacySaleSchema);
