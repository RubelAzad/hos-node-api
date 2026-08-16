const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const invoiceItemSchema = new Schema(
  {
    description: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['consultation', 'lab', 'pharmacy', 'room', 'procedure', 'admission', 'other'],
      default: 'other',
    },
    reference: { type: String, default: '' },
    quantity: { type: Number, min: 1, default: 1 },
    unitPrice: { type: Number, min: 0, default: 0 },
    amount: { type: Number, default: 0 },
  },
  { _id: true }
);

const invoiceSchema = new Schema(
  {
    invoiceNo: { type: String, unique: true, trim: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    appointment: { type: Types.ObjectId, ref: 'Appointment', default: null },
    admission: { type: Types.ObjectId, ref: 'Admission', default: null },
    items: [invoiceItemSchema],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, min: 0, default: 0 },
    tax: { type: Number, min: 0, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, min: 0, default: 0 },
    dueAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'issued', 'partial', 'paid', 'cancelled', 'refunded'], default: 'draft', index: true },
    dueDate: { type: Date, default: null },
    notes: { type: String, default: '' },
    issuedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

invoiceSchema.index({ patient: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, createdAt: -1 });
invoiceSchema.index({ createdAt: -1 });
invoiceSchema.plugin(softDeletePlugin);

invoiceSchema.pre('validate', async function () {
  if (!this.invoiceNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'invoice' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.invoiceNo = `INV-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Invoice', invoiceSchema);
