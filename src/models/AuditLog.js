const mongoose = require('mongoose');

const { Schema, Types } = mongoose;

const auditLogSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', default: null, index: true },
    action: { type: String, required: true, index: true },
    module: { type: String, default: '', index: true },
    resourceType: { type: String, default: '' },
    resourceId: { type: String, default: '' },
    method: { type: String, default: '' },
    path: { type: String, default: '' },
    statusCode: { type: Number, default: 0 },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    body: { type: Schema.Types.Mixed, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
