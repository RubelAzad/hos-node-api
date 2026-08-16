const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const Role = require('../models/Role');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.search) filter.name = new RegExp(req.query.search, 'i');
  const [total, rows] = await Promise.all([
    Role.countDocuments(filter),
    Role.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit),
  ]);
  return sendSuccess(res, rows, 'Roles fetched successfully', 200, getPaginationMeta(total, page, limit));
});

const get = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new AppError('Role not found', 404));
  return sendSuccess(res, role, 'Role fetched successfully');
});

const create = asyncHandler(async (req, res) => {
  const body = req.validated;
  const key = body.key.toLowerCase().trim().replace(/\s+/g, '_');
  const exists = await Role.findOne({ key });
  if (exists) throw new AppError('Role with this key already exists', 409);
  const role = await Role.create({ ...body, key });
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'roles', resourceType: 'Role', resourceId: role._id, body, req });
  return sendCreated(res, role, 'Role created successfully');
});

const update = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new AppError('Role not found', 404));
  const body = req.validated;
  if (body.key && body.key.toLowerCase().trim().replace(/\s+/g, '_') !== role.key) {
    const exists = await Role.findOne({ key: body.key.toLowerCase().trim().replace(/\s+/g, '_') });
    if (exists) throw new AppError('Role with this key already exists', 409);
    role.key = body.key.toLowerCase().trim().replace(/\s+/g, '_');
  }
  ['label', 'description', 'permissions', 'active'].forEach((k) => {
    if (body[k] !== undefined) role[k] = body[k];
  });
  await role.save();
  await recordAudit({ user: req.user.id, action: 'UPDATE', module: 'roles', resourceType: 'Role', resourceId: role._id, body, req });
  return sendUpdated(res, role, 'Role updated successfully');
});

const remove = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new AppError('Role not found', 404));
  if (role.isSystem) throw new AppError('System roles cannot be deleted', 400);
  await role.softDelete(req.user.id);
  await recordAudit({ user: req.user.id, action: 'DELETE', module: 'roles', resourceType: 'Role', resourceId: role._id, body: { _id: role._id }, req });
  return sendDeleted(res, 'Role deleted successfully');
});

const setPermissions = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new AppError('Role not found', 404));
  const { permissions } = req.validated;
  role.permissions = permissions;
  await role.save();
  await recordAudit({ user: req.user.id, action: 'SET_PERMISSIONS', module: 'roles', resourceType: 'Role', resourceId: role._id, body: { permissions }, req });
  return sendUpdated(res, role, 'Role permissions updated successfully');
});

module.exports = { list, get, create, update, remove, setPermissions };
