const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const purchaseItemSchema = new Schema(
  {
    medicine: { type: Types.ObjectId, ref: 'Medicine', required: true },
    name: { type: String, trim: true, default: '' },
    quantity: { type: Number, min: 1, required: true },
    costPrice: { type: Number, min: 0, default: 0 },
    batchNumber: { type: String, default: '' },
    expiryDate: { type: Date, default: null },
    subtotal: { type: Number, default: 0 },
  },
  { _id: true }
);

const purchaseSchema = new Schema(
  {
    purchaseNo: { type: String, unique: true, trim: true },
    supplier: { type: Types.ObjectId, ref: 'Supplier', required: true, index: true },
    items: [purchaseItemSchema],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, min: 0, default: 0 },
    tax: { type: Number, min: 0, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, min: 0, default: 0 },
    paymentStatus: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
    purchasedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

purchaseSchema.index({ supplier: 1, purchasedAt: -1 });
purchaseSchema.plugin(softDeletePlugin);

purchaseSchema.pre('validate', async function () {
  if (!this.purchaseNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'purchase' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.purchaseNo = `PO-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Purchase', purchaseSchema);
