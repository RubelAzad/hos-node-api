const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const labReportSchema = new Schema(
  {
    reportNo: { type: String, unique: true, trim: true },
    order: { type: Types.ObjectId, ref: 'LabOrder', required: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', default: null, index: true },
    test: { type: Types.ObjectId, ref: 'LabTest', required: true, index: true },
    testName: { type: String, default: '' },
    result: { type: Schema.Types.Mixed, default: null },
    unit: { type: String, default: '' },
    referenceRange: { type: String, default: '' },
    isAbnormal: { type: Boolean, default: false },
    interpretation: { type: String, default: '' },
    notes: { type: String, default: '' },
    attachmentUrl: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'completed', 'cancelled'], default: 'pending' },
    enteredBy: { type: Types.ObjectId, ref: 'User', default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

labReportSchema.index({ patient: 1, createdAt: -1 });
labReportSchema.index({ order: 1 });
labReportSchema.index({ test: 1, createdAt: -1 });
labReportSchema.plugin(softDeletePlugin);

labReportSchema.pre('validate', async function () {
  if (!this.reportNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'labReport' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.reportNo = `LBR-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('LabReport', labReportSchema);
