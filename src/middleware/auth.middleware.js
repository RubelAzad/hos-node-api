const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const buildAuthContext = (user) => {
  const permissions = new Set(user.permissions || []);
  const roles = [];
  (user.roles || []).forEach((role) => {
    if (!role || !role.active) return;
    roles.push(role.key);
    (role.permissions || []).forEach((p) => permissions.add(p));
  });
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    roles,
    permissions: [...permissions],
    permissionSet: permissions,
    user,
  };
};

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a valid token.', 401);
  }
  const token = authHeader.split(' ')[1];
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError('Access token expired', 401);
    }
    throw new AppError('Invalid access token', 401);
  }

  const user = await User.findById(payload.sub).select('+password').populate('roles');
  if (!user || user.deletedAt) throw new AppError('User account no longer exists', 401);
  if (user.status !== 'active') throw new AppError('User account is not active', 403);

  req.userId = user._id;
  req.user = buildAuthContext(user);
  req.rawUser = user;
  next();
});

module.exports = { authenticate, buildAuthContext };
