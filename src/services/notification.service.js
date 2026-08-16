const Notification = require('../models/Notification');

const createNotification = async ({ user, title, body = '', type = 'info', data = null, sentBy = null }) => {
  if (!user) return null;
  return Notification.create({ user, title, body, type, data, sentBy });
};

const notifyMany = async ({ users, title, body, type, data, sentBy }) => {
  if (!users || !users.length) return [];
  const docs = users.map((u) => ({ user: u, title, body, type, data, sentBy }));
  return Notification.insertMany(docs);
};

const listNotifications = async (userId, query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(query.limit, 10) || 20, 100);
  const skip = (page - 1) * limit;
  const filter = { user: userId };
  if (query.unread === 'true') filter.isRead = false;
  const [total, rows] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
  ]);
  const unread = await Notification.countDocuments({ user: userId, isRead: false });
  return {
    rows,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
    },
    unread,
  };
};

module.exports = { createNotification, notifyMany, listNotifications };
