const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/auth.service');
const User = require('../models/User');
const { recordAudit } = require('../services/audit.service');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated;
  const { data } = await authService.login({ email, password }, req.ip, req.headers['user-agent']);
  return sendSuccess(res, data, 'Login successful');
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.validated;
  const { data } = await authService.refresh(refreshToken, req.ip, req.headers['user-agent']);
  return sendSuccess(res, data, 'Token refreshed successfully');
});

const logout = asyncHandler(async (req, res) => {
  const refreshToken = (req.validated || {}).refreshToken;
  await authService.logout(refreshToken, req.userId);
  return sendSuccess(res, null, 'Logged out successfully');
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('roles');
  if (!user) throw new AppError('User not found', 404);
  return sendSuccess(res, {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    roles: (user.roles || []).map((r) => ({ key: r.key, label: r.label })),
    permissions: req.user.permissions,
    patient: user.patient,
    doctor: user.doctor,
    staff: user.staff,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated;
  const user = await User.findById(req.user.id).select('+password');
  if (!user) throw new AppError('User not found', 404);
  const valid = await user.comparePassword(currentPassword);
  if (!valid) throw new AppError('Current password is incorrect', 400);
  if (currentPassword === newPassword) throw new AppError('New password must be different from current password', 400);
  user.password = newPassword;
  await user.save();
  await authService.revokeAllTokens(user._id);
  await recordAudit({ user: user._id, action: 'CHANGE_PASSWORD', module: 'auth', req });
  return sendSuccess(res, null, 'Password changed successfully. Please login again.');
});

module.exports = { login, refresh, logout, me, changePassword };
