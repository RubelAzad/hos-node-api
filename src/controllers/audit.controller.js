const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.user) filter.user = req.query.user;
  if (req.query.action) filter.action = req.query.action;
  if (req.query.module) filter.module = req.query.module;
  if (req.query.from || req.query.to) {
    const cond = {};
    if (req.query.from) cond.$gte = new Date(req.query.from);
    if (req.query.to) cond.$lte = new Date(req.query.to);
    filter.createdAt = cond;
  }
  const [total, rows] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);
  return sendSuccess(res, rows, 'Audit logs fetched successfully', 200, getPaginationMeta(total, page, limit));
});

const actions = asyncHandler(async (req, res) => {
  const rows = await AuditLog.distinct('action');
  return sendSuccess(res, rows, 'Audit actions fetched successfully');
});

module.exports = { list, actions };
