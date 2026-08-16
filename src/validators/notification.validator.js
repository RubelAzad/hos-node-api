const Joi = require('joi');
const { objectId } = require('./common.validator');

const send = Joi.object({
  users: Joi.array().items(objectId()).min(1).required(),
  title: Joi.string().trim().max(200).required(),
  body: Joi.string().allow('', null),
  type: Joi.string().max(50).default('info'),
  data: Joi.any().allow(null),
});

module.exports = { send };
