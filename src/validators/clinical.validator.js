const Joi = require('joi');
const { objectId } = require('./common.validator');

const vitalsFields = {
  height: Joi.number().min(0).max(300).allow(null),
  weight: Joi.number().min(0).max(500).allow(null),
  temperature: Joi.number().min(20).max(50).allow(null),
  bloodPressureSystolic: Joi.number().min(20).max(300).allow(null),
  bloodPressureDiastolic: Joi.number().min(20).max(200).allow(null),
  heartRate: Joi.number().min(0).max(400).allow(null),
  respiratoryRate: Joi.number().min(0).max(200).allow(null),
  oxygenSaturation: Joi.number().min(0).max(100).allow(null),
};

const consultationCreate = Joi.object({
  patient: objectId().required(),
  doctor: objectId().required(),
  appointment: objectId().allow(null),
  department: objectId().allow(null),
  symptoms: Joi.array().items(Joi.string()),
  subjective: Joi.string().allow('', null),
  objective: Joi.string().allow('', null),
  assessment: Joi.string().allow('', null),
  plan: Joi.string().allow('', null),
  ...vitalsFields,
  status: Joi.string().valid('in_progress', 'completed', 'cancelled').default('in_progress'),
  followUpDate: Joi.date().allow(null),
});

const consultationUpdate = consultationCreate.fork(['patient', 'doctor'], (s) => s.optional());
consultationUpdate.options({ presence: 'optional' });

const completeConsultation = Joi.object({
  followUpDate: Joi.date().allow(null),
});

const diagnosisCreate = Joi.object({
  consultation: objectId().required(),
  patient: objectId().required(),
  doctor: objectId().required(),
  title: Joi.string().trim().max(200).required(),
  description: Joi.string().allow('', null),
  icdCode: Joi.string().allow('', null),
  isPrimary: Joi.boolean().default(false),
  status: Joi.string().valid('active', 'resolved', 'chronic').default('active'),
});

const prescriptionCreate = Joi.object({
  consultation: objectId().allow(null),
  patient: objectId().required(),
  doctor: objectId().required(),
  diagnosis: Joi.string().allow('', null),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        medicine: objectId().allow(null),
        name: Joi.string().trim().required(),
        dosage: Joi.string().allow('', null),
        frequency: Joi.string().allow('', null),
        duration: Joi.string().allow('', null),
        instructions: Joi.string().allow('', null),
        quantity: Joi.number().min(1).default(1),
      })
    )
    .required(),
  notes: Joi.string().allow('', null),
});

const vitalCreate = Joi.object({
  patient: objectId().required(),
  consultation: objectId().allow(null),
  recordedAt: Joi.date().default(Date.now),
  ...vitalsFields,
  notes: Joi.string().allow('', null),
});

const vitalUpdate = vitalCreate.fork(['patient'], (s) => s.optional());
vitalUpdate.options({ presence: 'optional' });

const treatmentPlanCreate = Joi.object({
  patient: objectId().required(),
  doctor: objectId().required(),
  consultation: objectId().allow(null),
  title: Joi.string().trim().max(200).required(),
  description: Joi.string().allow('', null),
  startDate: Joi.date().allow(null),
  endDate: Joi.date().allow(null),
  status: Joi.string().valid('active', 'completed', 'cancelled').default('active'),
});

module.exports = {
  consultationCreate,
  consultationUpdate,
  completeConsultation,
  diagnosisCreate,
  prescriptionCreate,
  vitalCreate,
  vitalUpdate,
  treatmentPlanCreate,
};
