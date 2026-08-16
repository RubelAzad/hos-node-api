const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const admissionSchema = new Schema(
  {
    admissionNo: { type: String, unique: true, trim: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', default: null, index: true },
    ward: { type: Types.ObjectId, ref: 'Ward', default: null },
    room: { type: Types.ObjectId, ref: 'Room', default: null },
    bed: { type: Types.ObjectId, ref: 'Bed', default: null },
    admittedAt: { type: Date, default: Date.now },
    expectedDischarge: { type: Date, default: null },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['admitted', 'transferred', 'discharged', 'cancelled'],
      default: 'admitted',
    },
    transferredTo: { type: Types.ObjectId, ref: 'Bed', default: null },
    dischargedAt: { type: Date, default: null },
    admittedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

admissionSchema.index({ patient: 1, admittedAt: -1 });
admissionSchema.index({ status: 1 });
admissionSchema.plugin(softDeletePlugin);

admissionSchema.pre('validate', async function () {
  if (!this.admissionNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'admission' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.admissionNo = `ADM-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Admission', admissionSchema);
