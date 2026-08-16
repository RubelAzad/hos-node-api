const Joi = require('joi');
const { objectId } = require('./common.validator');

const address = Joi.object({
  street: Joi.string().allow('', null),
  city: Joi.string().allow('', null),
  state: Joi.string().allow('', null),
  postalCode: Joi.string().allow('', null),
  country: Joi.string().allow('', null),
});

const hospital = Joi.object({
  name: Joi.string().trim().max(200).required(),
  code: Joi.string().max(50).allow('', null),
  email: Joi.string().email().allow('', null),
  phone: Joi.string().max(20).allow('', null),
  website: Joi.string().allow('', null),
  logo: Joi.string().allow('', null),
  address,
  currency: Joi.string().max(10).default('USD'),
  timezone: Joi.string().max(50).default('UTC'),
  isDefault: Joi.boolean().default(false),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const branch = Joi.object({
  hospital: objectId().allow(null),
  name: Joi.string().trim().max(200).required(),
  code: Joi.string().max(50).allow('', null),
  email: Joi.string().email().allow('', null),
  phone: Joi.string().max(20).allow('', null),
  address,
  isDefault: Joi.boolean().default(false),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const department = Joi.object({
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  name: Joi.string().trim().max(200).required(),
  code: Joi.string().max(50).allow('', null),
  description: Joi.string().allow('', null),
  headDoctor: objectId().allow(null),
  color: Joi.string().max(20).default('#1976d2'),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const doctor = Joi.object({
  user: objectId().allow(null),
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  departments: Joi.array().items(objectId()),
  employeeId: Joi.string().max(50).allow('', null),
  name: Joi.string().trim().max(200).required(),
  email: Joi.string().email().allow('', null),
  phone: Joi.string().max(20).allow('', null),
  gender: Joi.string().valid('male', 'female', 'other').default('other'),
  dateOfBirth: Joi.date().allow(null),
  qualification: Joi.array().items(Joi.string()),
  specialization: Joi.string().max(100).allow('', null),
  experienceYears: Joi.number().min(0).default(0),
  licenseNumber: Joi.string().allow('', null),
  registrationNumber: Joi.string().allow('', null),
  consultationFee: Joi.number().min(0).default(0),
  bio: Joi.string().allow('', null),
  photo: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'on_leave', 'inactive').default('active'),
});

const staff = Joi.object({
  user: objectId().allow(null),
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  department: objectId().allow(null),
  employeeId: Joi.string().max(50).allow('', null),
  name: Joi.string().trim().max(200).required(),
  email: Joi.string().email().allow('', null),
  phone: Joi.string().max(20).allow('', null),
  gender: Joi.string().valid('male', 'female', 'other').default('other'),
  designation: Joi.string().max(100).allow('', null),
  role: Joi.string().max(100).allow('', null),
  joiningDate: Joi.date().allow(null),
  salary: Joi.number().min(0).default(0),
  bloodGroup: Joi.string().allow('', null),
  address,
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const doctorSchedule = Joi.object({
  doctor: objectId().required(),
  hospital: objectId().allow(null),
  branch: objectId().allow(null),
  department: objectId().allow(null),
  dayOfWeek: Joi.number().integer().min(0).max(6).required(),
  startTime: Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).required().messages({ 'string.pattern.base': 'startTime must be in HH:mm format' }),
  endTime: Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).required().messages({ 'string.pattern.base': 'endTime must be in HH:mm format' }),
  slotDuration: Joi.number().min(5).default(15),
  maxPatients: Joi.number().integer().min(1).default(20),
  isAvailable: Joi.boolean().default(true),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const insurance = Joi.object({
  patient: objectId().required(),
  provider: Joi.string().trim().max(200).required(),
  policyNumber: Joi.string().trim().required(),
  plan: Joi.string().allow('', null),
  holderName: Joi.string().allow('', null),
  holderRelationship: Joi.string().default('self'),
  validFrom: Joi.date().allow(null),
  validUntil: Joi.date().allow(null),
  coveragePercent: Joi.number().min(0).max(100).default(80),
  status: Joi.string().valid('active', 'expired', 'cancelled').default('active'),
});

module.exports = { hospital, branch, department, doctor, staff, doctorSchedule, insurance };
