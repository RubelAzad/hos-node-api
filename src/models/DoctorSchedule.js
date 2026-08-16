const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const doctorScheduleSchema = new Schema(
  {
    doctor: { type: Types.ObjectId, ref: 'Doctor', required: true, index: true },
    hospital: { type: Types.ObjectId, ref: 'Hospital', default: null, index: true },
    branch: { type: Types.ObjectId, ref: 'Branch', default: null, index: true },
    department: { type: Types.ObjectId, ref: 'Department', default: null, index: true },
    dayOfWeek: { type: Number, min: 0, max: 6, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    slotDuration: { type: Number, default: 15, min: 5 },
    maxPatients: { type: Number, default: 20, min: 1 },
    isAvailable: { type: Boolean, default: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

doctorScheduleSchema.index({ doctor: 1, dayOfWeek: 1 });
doctorScheduleSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('DoctorSchedule', doctorScheduleSchema);
