const Joi = require('joi');
const { objectId } = require('./common.validator');

const ward = Joi.object({
  name: Joi.string().trim().max(100).required(),
  code: Joi.string().max(50).allow('', null),
  department: objectId().allow(null),
  capacity: Joi.number().integer().min(1).default(10),
  description: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const room = Joi.object({
  ward: objectId().required(),
  roomNumber: Joi.string().trim().max(50).required(),
  roomType: Joi.string().valid('general', 'semi_private', 'private', 'icu', 'operation', 'delivery').default('general'),
  capacity: Joi.number().integer().min(1).default(1),
  chargePerDay: Joi.number().min(0).default(0),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const bed = Joi.object({
  ward: objectId().required(),
  room: objectId().required(),
  bedNumber: Joi.string().trim().max(50).required(),
  status: Joi.string().valid('available', 'occupied', 'reserved', 'maintenance').default('available'),
});

const admissionCreate = Joi.object({
  patient: objectId().required(),
  doctor: objectId().allow(null),
  bed: objectId().required(),
  admittedAt: Joi.date().allow(null),
  expectedDischarge: Joi.date().allow(null),
  reason: Joi.string().allow('', null),
});

const transfer = Joi.object({
  newBed: objectId().required(),
});

const dischargeCreate = Joi.object({
  admission: objectId().required(),
  dischargedAt: Joi.date().allow(null),
  dischargeType: Joi.string().valid('recovered', 'referred', 'absconded', 'death', 'lama', 'transfer').default('recovered'),
  reason: Joi.string().allow('', null),
  summary: Joi.string().allow('', null),
  medications: Joi.string().allow('', null),
  followUp: Joi.string().allow('', null),
});

module.exports = { ward, room, bed, admissionCreate, transfer, dischargeCreate };
