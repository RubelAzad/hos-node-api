const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const User = require('../models/User');
const { generatePassword } = require('../utils/password');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.search) {
    const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.role) filter.roles = req.query.role;
  const [total, rows] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select('-password')
      .populate('roles', 'key label')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);
  return sendSuccess(res, rows, 'Users fetched successfully', 200, getPaginationMeta(total, page, limit));
});

const get = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password').populate('roles', 'key label permissions');
  if (!user) return next(new AppError('User not found', 404));
  return sendSuccess(res, user, 'User fetched successfully');
});

const create = asyncHandler(async (req, res) => {
  const body = req.validated;
  const email = body.email.toLowerCase().trim();
  const exists = await User.findOne({ email });
  if (exists) throw new AppError('User with this email already exists', 409);

  const user = await User.create({
    name: body.name,
    email,
    phone: body.phone || '',
    password: body.password || generatePassword(),
    roles: body.roles || [],
    permissions: body.permissions || [],
    status: body.status || 'active',
    createdBy: req.user.id,
  });
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'users', resourceType: 'User', resourceId: user._id, body, req });
  return sendCreated(res, user.toSafeJSON(), 'User created successfully');
});

const update = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) return next(new AppError('User not found', 404));
  const body = req.validated;
  const email = body.email ? body.email.toLowerCase().trim() : null;
  if (email && email !== user.email) {
    const exists = await User.findOne({ email });
    if (exists) throw new AppError('User with this email already exists', 409);
    user.email = email;
  }
  ['name', 'phone', 'status', 'roles', 'permissions'].forEach((k) => {
    if (body[k] !== undefined) user[k] = body[k];
  });
  if (body.password) user.password = body.password;
  await user.save();
  await recordAudit({ user: req.user.id, action: 'UPDATE', module: 'users', resourceType: 'User', resourceId: user._id, body, req });
  return sendUpdated(res, user.toSafeJSON(), 'User updated successfully');
});

const remove = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (String(user._id) === String(req.user.id)) throw new AppError('You cannot delete your own account', 400);
  await user.softDelete(req.user.id);
  await recordAudit({ user: req.user.id, action: 'DELETE', module: 'users', resourceType: 'User', resourceId: user._id, body: { _id: user._id }, req });
  return sendDeleted(res, 'User deleted successfully');
});

const updateStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  const { status } = req.validated;
  if (String(user._id) === String(req.user.id) && status !== 'active') {
    throw new AppError('You cannot change your own status', 400);
  }
  user.status = status;
  await user.save();
  await recordAudit({ user: req.user.id, action: 'UPDATE_STATUS', module: 'users', resourceType: 'User', resourceId: user._id, body: { status }, req });
  return sendUpdated(res, { id: user._id, status: user.status }, 'User status updated successfully');
});

const setPermissions = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  const { permissions } = req.validated;
  user.permissions = permissions;
  await user.save();
  await recordAudit({ user: req.user.id, action: 'SET_PERMISSIONS', module: 'users', resourceType: 'User', resourceId: user._id, body: { permissions }, req });
  return sendUpdated(res, { id: user._id, permissions: user.permissions }, 'User permissions updated successfully');
});

const resetPassword = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) return next(new AppError('User not found', 404));
  const { newPassword } = req.validated;
  user.password = newPassword;
  await user.save();
  await recordAudit({ user: req.user.id, action: 'RESET_PASSWORD', module: 'users', resourceType: 'User', resourceId: user._id, req });
  return sendSuccess(res, null, 'Password reset successfully');
});

module.exports = { list, get, create, update, remove, updateStatus, setPermissions, resetPassword };
