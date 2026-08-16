const Joi = require('joi');
const { objectId } = require('./common.validator');

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const create = Joi.object({
  patient: objectId().allow(null),
  doctor: objectId().required(),
  department: objectId().allow(null),
  appointmentDate: Joi.date().required(),
  startTime: Joi.string().regex(timeRegex).required().messages({ 'string.pattern.base': 'startTime must be in HH:mm format' }),
  endTime: Joi.string().regex(timeRegex).required().messages({ 'string.pattern.base': 'endTime must be in HH:mm format' }),
  type: Joi.string().valid('consultation', 'follow_up', 'checkup', 'procedure', 'emergency').default('consultation'),
  reason: Joi.string().allow('', null),
  priority: Joi.string().valid('normal', 'urgent', 'emergency').default('normal'),
  notes: Joi.string().allow('', null),
  skipScheduleCheck: Joi.boolean().default(false),
});

const update = Joi.object({
  patient: objectId(),
  doctor: objectId(),
  department: objectId().allow(null),
  appointmentDate: Joi.date(),
  startTime: Joi.string().regex(timeRegex),
  endTime: Joi.string().regex(timeRegex),
  type: Joi.string().valid('consultation', 'follow_up', 'checkup', 'procedure', 'emergency'),
  reason: Joi.string().allow('', null),
  priority: Joi.string().valid('normal', 'urgent', 'emergency'),
  notes: Joi.string().allow('', null),
}).min(1);

const cancel = Joi.object({
  cancelReason: Joi.string().allow('', null).default(''),
});

module.exports = { create, update, cancel };
