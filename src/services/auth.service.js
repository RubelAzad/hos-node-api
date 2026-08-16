const crypto = require('crypto');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const User = require('../models/User');
const Token = require('../models/Token');
const { recordAudit } = require('./audit.service');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const parseDuration = (str) => {
  const match = String(str).match(/^(\d+)\s*(m|h|d|s)$/);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const [, num, unit] = match;
  const n = parseInt(num, 10);
  const mult = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return n * mult[unit];
};

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const buildAuthResponse = async (user, ip, userAgent) => {
  const accessToken = signAccessToken({ sub: String(user._id) });
  const refreshToken = signRefreshToken({ sub: String(user._id) });
  const tokenDoc = await Token.create({
    user: user._id,
    token: hashToken(refreshToken),
    type: 'refresh',
    expiresAt: new Date(Date.now() + parseDuration(env.JWT_REFRESH_EXPIRES)),
    ip: ip || '',
    userAgent: userAgent || '',
  });
  const data = {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      roles: (user.roles || []).map((r) => r.key),
      permissions: [],
      status: user.status,
    },
    accessToken,
    refreshToken,
    tokenId: String(tokenDoc._id),
    expiresIn: Math.floor(parseDuration(env.JWT_ACCESS_EXPIRES) / 1000),
  };
  return data;
};

const login = async ({ email, password }, ip, userAgent) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select('+password')
    .populate('roles');
  if (!user || user.deletedAt) {
    throw new AppError('Invalid email or password', 401);
  }
  if (user.status === 'suspended') throw new AppError('Account suspended. Contact administrator.', 403);
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError('Account temporarily locked. Try again later.', 429);
  }
  const valid = await user.comparePassword(password);
  if (!valid) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    await recordAudit({ user: user._id, action: 'FAILED_LOGIN', module: 'auth', req: { originalUrl: '/auth/login', method: 'POST', ip, headers: { 'user-agent': userAgent } } });
    throw new AppError('Invalid email or password', 401);
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();
  user.status = user.status === 'inactive' ? user.status : user.status;
  await user.save();

  const data = await buildAuthResponse(user, ip, userAgent);
  const permissions = new Set(user.permissions || []);
  (user.roles || []).forEach((r) => (r.permissions || []).forEach((p) => permissions.add(p)));
  data.user.permissions = [...permissions];

  await recordAudit({ user: user._id, action: 'LOGIN', module: 'auth', req: { originalUrl: '/auth/login', method: 'POST', ip, headers: { 'user-agent': userAgent } } });
  return { data, user };
};

const refresh = async (refreshToken, ip, userAgent) => {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new AppError('Invalid refresh token', 401);
  }
  const hashed = hashToken(refreshToken);
  const tokenDoc = await Token.findOne({ token: hashed, type: 'refresh' });
  if (!tokenDoc || tokenDoc.revokedAt) throw new AppError('Refresh token has been revoked', 401);
  if (tokenDoc.expiresAt < new Date()) throw new AppError('Refresh token expired', 401);

  const user = await User.findById(payload.sub).select('+password').populate('roles');
  if (!user || user.deletedAt) throw new AppError('User no longer exists', 401);
  if (user.status !== 'active') throw new AppError('User account is not active', 403);

  // Rotate tokens
  tokenDoc.revokedAt = new Date();
  await tokenDoc.save();

  const data = await buildAuthResponse(user, ip, userAgent);
  await recordAudit({ user: user._id, action: 'REFRESH', module: 'auth', req: { originalUrl: '/auth/refresh', method: 'POST', ip, headers: { 'user-agent': userAgent } } });
  return { data, user };
};

const logout = async (refreshToken, userId) => {
  if (refreshToken) {
    const hashed = hashToken(refreshToken);
    await Token.updateOne({ token: hashed, type: 'refresh' }, { revokedAt: new Date() });
  } else if (userId) {
    await Token.updateMany({ user: userId, type: 'refresh', revokedAt: null }, { revokedAt: new Date() });
  }
  return true;
};

const revokeAllTokens = async (userId) => {
  await Token.updateMany({ user: userId, type: 'refresh', revokedAt: null }, { revokedAt: new Date() });
};

module.exports = {
  login,
  refresh,
  logout,
  revokeAllTokens,
  buildAuthResponse,
  hashToken,
  parseDuration,
};
