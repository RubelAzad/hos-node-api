const Joi = require('joi');
const { objectId } = require('./common.validator');

const category = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: Joi.string().allow('', null),
  color: Joi.string().max(20).default('#7b1fa2'),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const test = Joi.object({
  name: Joi.string().trim().max(100).required(),
  code: Joi.string().max(50).allow('', null),
  category: objectId().allow(null),
  description: Joi.string().allow('', null),
  specimenType: Joi.string().max(50).default('blood'),
  preparation: Joi.string().allow('', null),
  unit: Joi.string().max(50).allow('', null),
  referenceRange: Joi.string().allow('', null),
  price: Joi.number().min(0).default(0),
  turnaroundTime: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const orderCreate = Joi.object({
  patient: objectId().required(),
  doctor: objectId().allow(null),
  consultation: objectId().allow(null),
  department: objectId().allow(null),
  priority: Joi.string().valid('routine', 'urgent', 'stat').default('routine'),
  items: Joi.array().items(objectId()).min(1).required(),
  notes: Joi.string().allow('', null),
});

const reportCreate = Joi.object({
  order: objectId().required(),
  patient: objectId().allow(null),
  doctor: objectId().allow(null),
  test: objectId().required(),
  testName: Joi.string().allow('', null),
  result: Joi.any().allow(null),
  unit: Joi.string().allow('', null),
  referenceRange: Joi.string().allow('', null),
  isAbnormal: Joi.boolean().default(false),
  interpretation: Joi.string().allow('', null),
  notes: Joi.string().allow('', null),
  attachmentUrl: Joi.string().uri().allow('', null),
});

module.exports = { category, test, orderCreate, reportCreate };
