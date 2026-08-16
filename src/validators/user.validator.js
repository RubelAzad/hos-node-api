const Joi = require('joi');
const { objectId, passwordPolicy } = require('./common.validator');

const roleRefs = Joi.array().items(objectId());

const create = Joi.object({
  name: Joi.string().trim().max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().max(20).allow('', null),
  password: passwordPolicy.allow('', null),
  roles: roleRefs.allow(null),
  permissions: Joi.array().items(Joi.string()).allow(null),
  status: Joi.string().valid('active', 'inactive', 'suspended').default('active'),
});

const update = Joi.object({
  name: Joi.string().trim().max(100),
  email: Joi.string().email(),
  phone: Joi.string().max(20).allow('', null),
  password: passwordPolicy,
  roles: roleRefs,
  permissions: Joi.array().items(Joi.string()),
  status: Joi.string().valid('active', 'inactive', 'suspended'),
}).min(1);

const updateStatus = Joi.object({
  status: Joi.string().valid('active', 'inactive', 'suspended').required(),
});

const setPermissions = Joi.object({
  permissions: Joi.array().items(Joi.string()).required(),
});

const resetPassword = Joi.object({
  newPassword: passwordPolicy.required(),
});

module.exports = { create, update, updateStatus, setPermissions, resetPassword };
