const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const paymentSchema = new Schema(
  {
    paymentNo: { type: String, unique: true, trim: true },
    invoice: { type: Types.ObjectId, ref: 'Invoice', default: null },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    amount: { type: Number, min: 0, required: true },
    method: { type: String, enum: ['cash', 'card', 'mobile', 'insurance', 'cheque', 'other'], default: 'cash' },
    reference: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'completed', index: true },
    refundAmount: { type: Number, min: 0, default: 0 },
    refundedAt: { type: Date, default: null },
    refundReason: { type: String, default: '' },
    receivedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ patient: 1, createdAt: -1 });
paymentSchema.index({ invoice: 1 });
paymentSchema.plugin(softDeletePlugin);

paymentSchema.pre('validate', async function () {
  if (!this.paymentNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'payment' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.paymentNo = `PAY-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Payment', paymentSchema);
