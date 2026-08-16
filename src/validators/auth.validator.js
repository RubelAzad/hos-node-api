const Joi = require('joi');
const { passwordPolicy } = require('./common.validator');

const login = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refresh = Joi.object({
  refreshToken: Joi.string().required(),
});

const logout = Joi.object({
  refreshToken: Joi.string().allow('', null),
});

const changePassword = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: passwordPolicy.required(),
});

module.exports = { login, refresh, logout, changePassword };
