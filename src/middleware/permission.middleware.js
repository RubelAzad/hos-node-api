const AppError = require('../utils/AppError');
const { env } = require('../config/env');

const requirePermission = (...requiredPermissions) => (req, res, next) => {
  if (!req.user) return next(new AppError('Authentication required', 401));

  const required = new Set(requiredPermissions.flat());
  const hasSuperAdmin = req.user.roles.includes('super_admin');
  if (hasSuperAdmin) return next();

  const granted = new Set(req.user.permissions);
  const missing = [...required].filter((p) => !granted.has(p));
  if (missing.length) {
    return next(new AppError(`Access denied. Missing permission(s): ${missing.join(', ')}`, 403));
  }
  return next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError('Authentication required', 401));
  if (roles.flat().some((r) => req.user.roles.includes(r))) return next();
  return next(new AppError('Access denied. Role not permitted.', 403));
};

module.exports = { requirePermission, requireRole };
