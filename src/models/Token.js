const mongoose = require('mongoose');

const { Schema, Types } = mongoose;

const tokenSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true },
    type: { type: String, enum: ['refresh', 'access', 'reset', 'verify'], default: 'refresh' },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    replacedBy: { type: Types.ObjectId, ref: 'Token', default: null },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true }
);

tokenSchema.index({ user: 1, type: 1 });
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
tokenSchema.index({ token: 1 }, { unique: true });

module.exports = mongoose.model('Token', tokenSchema);
