const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const roomSchema = new Schema(
  {
    ward: { type: Types.ObjectId, ref: 'Ward', required: true, index: true },
    roomNumber: { type: String, required: true, trim: true },
    roomType: { type: String, enum: ['general', 'semi_private', 'private', 'icu', 'operation', 'delivery'], default: 'general' },
    capacity: { type: Number, min: 1, default: 1 },
    chargePerDay: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

roomSchema.index({ ward: 1, roomNumber: 1 }, { unique: true });
roomSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Room', roomSchema);
