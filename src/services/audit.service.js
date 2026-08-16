const AuditLog = require('../models/AuditLog');

const recordAudit = async ({
  user,
  action,
  module,
  resourceType,
  resourceId,
  body,
  before,
  after,
  req,
  statusCode,
}) => {
  try {
    await AuditLog.create({
      user: user || null,
      action,
      module,
      resourceType: resourceType || module || '',
      resourceId: resourceId ? String(resourceId) : '',
      method: req ? req.method : '',
      path: req ? req.originalUrl : '',
      statusCode: statusCode || 0,
      ip: req ? req.ip || (req.connection && req.connection.remoteAddress) || '' : '',
      userAgent: req ? req.headers['user-agent'] || '' : '',
      body: body || null,
      before: before || null,
      after: after || null,
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
};

module.exports = { recordAudit };
