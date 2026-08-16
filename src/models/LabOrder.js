const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const labOrderItemSchema = new Schema(
  {
    test: { type: Types.ObjectId, ref: 'LabTest', required: true },
    name: { type: String, trim: true, default: '' },
    price: { type: Number, min: 0, default: 0 },
    report: { type: Types.ObjectId, ref: 'LabReport', default: null },
  },
  { _id: true }
);

const labOrderSchema = new Schema(
  {
    orderNo: { type: String, unique: true, trim: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', default: null, index: true },
    consultation: { type: Types.ObjectId, ref: 'Consultation', default: null },
    department: { type: Types.ObjectId, ref: 'Department', default: null },
    items: [labOrderItemSchema],
    priority: { type: String, enum: ['routine', 'urgent', 'stat'], default: 'routine' },
    status: {
      type: String,
      enum: ['ordered', 'sample_collected', 'in_progress', 'completed', 'cancelled'],
      default: 'ordered',
      index: true,
    },
    sampleCollectedAt: { type: Date, default: null },
    sampleCollectedBy: { type: Types.ObjectId, ref: 'User', default: null },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

labOrderSchema.index({ patient: 1, createdAt: -1 });
labOrderSchema.index({ doctor: 1, createdAt: -1 });
labOrderSchema.index({ status: 1, createdAt: -1 });
labOrderSchema.plugin(softDeletePlugin);

labOrderSchema.pre('validate', async function () {
  if (!this.orderNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'labOrder' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.orderNo = `LBO-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('LabOrder', labOrderSchema);
