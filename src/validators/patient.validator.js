const Joi = require('joi');
const { objectId, passwordPolicy } = require('./common.validator');

const create = Joi.object({
  name: Joi.string().trim().max(100).required(),
  gender: Joi.string().valid('male', 'female', 'other').required(),
  dateOfBirth: Joi.date().allow(null),
  phone: Joi.string().max(20).required(),
  email: Joi.string().email().allow('', null),
  bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', '').allow('', null),
  maritalStatus: Joi.string().valid('single', 'married', 'divorced', 'widowed', 'other', '').allow('', null),
  occupation: Joi.string().max(100).allow('', null),
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  address: Joi.object({
    street: Joi.string().allow('', null),
    city: Joi.string().allow('', null),
    state: Joi.string().allow('', null),
    postalCode: Joi.string().allow('', null),
    country: Joi.string().allow('', null),
  }),
  emergencyContact: Joi.object({
    name: Joi.string().allow('', null),
    relationship: Joi.string().allow('', null),
    phone: Joi.string().allow('', null),
  }),
  medicalHistory: Joi.array().items(Joi.string()),
  chronicConditions: Joi.array().items(Joi.string()),
  allergies: Joi.array().items(
    Joi.object({
      name: Joi.string().allow('', null),
      reaction: Joi.string().allow('', null),
      severity: Joi.string().valid('mild', 'moderate', 'severe', '').allow('', null),
    })
  ),
  insurance: Joi.object({
    provider: Joi.string().allow('', null),
    policyNumber: Joi.string().allow('', null),
    validUntil: Joi.date().allow(null),
  }),
  status: Joi.string().valid('active', 'inactive').default('active'),
  createUser: Joi.boolean().default(false),
  password: passwordPolicy.allow('', null),
});

const update = Joi.object({
  name: Joi.string().trim().max(100),
  gender: Joi.string().valid('male', 'female', 'other'),
  dateOfBirth: Joi.date().allow(null),
  phone: Joi.string().max(20),
  email: Joi.string().email().allow('', null),
  bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', '').allow('', null),
  maritalStatus: Joi.string().valid('single', 'married', 'divorced', 'widowed', 'other', '').allow('', null),
  occupation: Joi.string().max(100).allow('', null),
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  address: Joi.object({
    street: Joi.string().allow('', null),
    city: Joi.string().allow('', null),
    state: Joi.string().allow('', null),
    postalCode: Joi.string().allow('', null),
    country: Joi.string().allow('', null),
  }),
  emergencyContact: Joi.object({
    name: Joi.string().allow('', null),
    relationship: Joi.string().allow('', null),
    phone: Joi.string().allow('', null),
  }),
  medicalHistory: Joi.array().items(Joi.string()),
  chronicConditions: Joi.array().items(Joi.string()),
  allergies: Joi.array().items(
    Joi.object({
      name: Joi.string().allow('', null),
      reaction: Joi.string().allow('', null),
      severity: Joi.string().valid('mild', 'moderate', 'severe', '').allow('', null),
    })
  ),
  insurance: Joi.object({
    provider: Joi.string().allow('', null),
    policyNumber: Joi.string().allow('', null),
    validUntil: Joi.date().allow(null),
  }),
  status: Joi.string().valid('active', 'inactive'),
}).min(1);

const addDocument = Joi.object({
  title: Joi.string().trim().max(200).required(),
  type: Joi.string().valid('report', 'prescription', 'id', 'insurance', 'other').default('other'),
  fileUrl: Joi.string().uri().required(),
  fileSize: Joi.number().min(0).default(0),
  mimeType: Joi.string().allow('', null),
  description: Joi.string().allow('', null),
});

module.exports = { create, update, addDocument };
