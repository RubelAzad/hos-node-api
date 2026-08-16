const mongoose = require('mongoose');

const { Schema, Types } = mongoose;

const notificationSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: '' },
    type: { type: String, default: 'info' },
    data: { type: Schema.Types.Mixed, default: null },
    readAt: { type: Date, default: null },
    isRead: { type: Boolean, default: false },
    sentBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1 });
notificationSchema.index({ user: 1, createdAt: -1 });

notificationSchema.methods.markRead = function () {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Notification', notificationSchema);
