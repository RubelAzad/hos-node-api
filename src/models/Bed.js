const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const bedSchema = new Schema(
  {
    ward: { type: Types.ObjectId, ref: 'Ward', required: true, index: true },
    room: { type: Types.ObjectId, ref: 'Room', required: true, index: true },
    bedNumber: { type: String, required: true, trim: true },
    status: { type: String, enum: ['available', 'occupied', 'reserved', 'maintenance'], default: 'available' },
    currentPatient: { type: Types.ObjectId, ref: 'Patient', default: null },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

bedSchema.index({ ward: 1, room: 1, bedNumber: 1 }, { unique: true });
bedSchema.index({ status: 1 });
bedSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Bed', bedSchema);
