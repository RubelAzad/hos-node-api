const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { listNotifications, createNotification } = require('../services/notification.service');
const User = require('../models/User');

const myNotifications = asyncHandler(async (req, res) => {
  const result = await listNotifications(req.user.id, req.query);
  return sendSuccess(res, result.rows, 'Notifications fetched successfully', 200, { ...result.meta, unread: result.unread });
});

const unreadCount = asyncHandler(async (req, res) => {
  const Notification = require('../models/Notification');
  const unread = await Notification.countDocuments({ user: req.user.id, isRead: false });
  return sendSuccess(res, { unread }, 'Unread notification count fetched successfully');
});

const markRead = asyncHandler(async (req, res, next) => {
  const Notification = require('../models/Notification');
  const doc = await Notification.findOne({ _id: req.params.id, user: req.user.id });
  if (!doc) return next(new AppError('Notification not found', 404));
  await doc.markRead();
  return sendSuccess(res, doc, 'Notification marked as read');
});

const markAllRead = asyncHandler(async (req, res) => {
  const Notification = require('../models/Notification');
  const result = await Notification.updateMany({ user: req.user.id, isRead: false }, { isRead: true, readAt: new Date() });
  return sendSuccess(res, { updated: result.modifiedCount }, 'All notifications marked as read');
});

const send = asyncHandler(async (req, res) => {
  const body = req.validated;
  const users = await User.find({ _id: { $in: body.users } }).select('_id');
  const sent = await Promise.all(
    users.map((u) => createNotification({ user: u._id, title: body.title, body: body.body || '', type: body.type || 'info', data: body.data || null, sentBy: req.user.id }))
  );
  return sendSuccess(res, sent, 'Notifications sent successfully');
});

module.exports = { myNotifications, unreadCount, markRead, markAllRead, send };
