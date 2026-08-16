const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const appointmentSchema = new Schema(
  {
    appointmentNo: { type: String, unique: true, trim: true },
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    patient: { type: Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    department: { type: Types.ObjectId, ref: 'Department', default: null, index: true },
    appointmentDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    type: { type: String, enum: ['consultation', 'follow_up', 'checkup', 'procedure', 'emergency'], default: 'consultation' },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'],
      default: 'scheduled',
      index: true,
    },
    priority: { type: String, enum: ['normal', 'urgent', 'emergency'], default: 'normal' },
    queueNumber: { type: Number, default: null },
    notes: { type: String, default: '' },
    consultation: { type: Types.ObjectId, ref: 'Consultation', default: null },
    cancelReason: { type: String, default: '' },
    cancelledBy: { type: Types.ObjectId, ref: 'User', default: null },
    cancelledAt: { type: Date, default: null },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

appointmentSchema.index({ patient: 1, appointmentDate: 1 });
appointmentSchema.index({ doctor: 1, appointmentDate: 1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
appointmentSchema.index({ department: 1, appointmentDate: 1 });
appointmentSchema.plugin(softDeletePlugin);

appointmentSchema.pre('validate', async function () {
  if (!this.appointmentNo) {
    const Counter = require('./Counter');
    try {
      const counter = await Counter.findOneAndUpdate(
        { name: 'appointment' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      this.appointmentNo = `APT-${String(counter.seq).padStart(6, '0')}`;
    } catch (err) {
      throw err;
    }
  }
});

module.exports = mongoose.model('Appointment', appointmentSchema);
