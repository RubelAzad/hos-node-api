const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const { isStaff } = require('./patient.controller');
const Consultation = require('../models/Consultation');
const Diagnosis = require('../models/Diagnosis');
const Prescription = require('../models/Prescription');
const VitalSign = require('../models/VitalSign');
const TreatmentPlan = require('../models/TreatmentPlan');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');

const ownScopeFilter = async (req) => {
  if (isStaff(req.user.roles) || req.user.roles.includes('super_admin')) return {};
  const patients = await Patient.find({ user: req.user.id }).select('_id');
  const ids = patients.map((p) => p._id);
  return { patient: { $in: ids } };
};

const assertAccess = async (req, doc) => {
  if (isStaff(req.user.roles) || req.user.roles.includes('super_admin')) return;
  const patients = await Patient.find({ user: req.user.id }).select('_id');
  const ids = patients.map((p) => String(p._id));
  if (!doc.patient || !ids.includes(String(doc.patient))) {
    throw new AppError('Access denied to this record', 403);
  }
};

const makeController = ({ model, modelName, populate, searchable, exact, sort = { createdAt: -1 } }) => {
  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = await ownScopeFilter(req);
    if (req.query.search && searchable.length) {
      const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = searchable.map((f) => ({ [f]: regex }));
    }
    exact.forEach((f) => {
      if (req.query[f] !== undefined && req.query[f] !== '') filter[f] = req.query[f];
    });
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.createdAt = cond;
    }
    const [total, rows] = await Promise.all([
      model.countDocuments(filter),
      model.find(filter).populate(populate).sort(sort).skip(skip).limit(limit),
    ]);
    return sendSuccess(res, rows, `${modelName} fetched successfully`, 200, getPaginationMeta(total, page, limit));
  });

  const get = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id).populate(populate);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    await assertAccess(req, doc);
    return sendSuccess(res, doc, `${modelName} fetched successfully`);
  });

  const create = asyncHandler(async (req, res) => {
    const body = req.validated || req.body;
    const doc = await model.create({ ...body, createdBy: req.user.id });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: modelName, resourceType: modelName, resourceId: doc._id, body, req });
    return sendCreated(res, doc, `${modelName} created successfully`);
  });

  const update = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    await assertAccess(req, doc);
    const body = req.validated || req.body;
    Object.assign(doc, body);
    await doc.save();
    await recordAudit({ user: req.user.id, action: 'UPDATE', module: modelName, resourceType: modelName, resourceId: doc._id, body, req });
    return sendUpdated(res, doc, `${modelName} updated successfully`);
  });

  const remove = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    await assertAccess(req, doc);
    await doc.softDelete(req.user.id);
    await recordAudit({ user: req.user.id, action: 'DELETE', module: modelName, resourceType: modelName, resourceId: doc._id, body: { _id: doc._id }, req });
    return sendDeleted(res, `${modelName} deleted successfully`);
  });

  return { list, get, create, update, remove };
};

const consultationController = makeController({
  model: Consultation,
  modelName: 'Consultation',
  populate: [
    { path: 'patient', select: 'patientId name phone gender' },
    { path: 'doctor', select: 'name specialization' },
    { path: 'appointment', select: 'appointmentNo status' },
    { path: 'department', select: 'name' },
    { path: 'createdBy', select: 'name' },
  ],
  searchable: [],
  exact: ['patient', 'doctor', 'department', 'status', 'appointment'],
});

const createConsultation = asyncHandler(async (req, res) => {
  const body = req.validated || req.body;
  const doc = await Consultation.create({ ...body, createdBy: req.user.id });
  if (body.appointment) {
    const appointment = await Appointment.findById(body.appointment);
    if (appointment && !['cancelled', 'no_show', 'completed'].includes(appointment.status)) {
      appointment.status = 'in_progress';
      appointment.consultation = doc._id;
      await appointment.save();
    }
  }
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Consultation', resourceType: 'Consultation', resourceId: doc._id, body, req });
  return sendCreated(res, doc, 'Consultation created successfully');
});

const completeConsultation = asyncHandler(async (req, res, next) => {
  const doc = await Consultation.findById(req.params.id);
  if (!doc) return next(new AppError('Consultation not found', 404));
  await assertAccess(req, doc);
  doc.status = 'completed';
  if (req.validated && req.validated.followUpDate) doc.followUpDate = req.validated.followUpDate;
  await doc.save();
  if (doc.appointment) {
    await Appointment.findByIdAndUpdate(doc.appointment, { status: 'completed' });
  }
  return sendSuccess(res, doc, 'Consultation completed successfully');
});

const diagnosisController = makeController({
  model: Diagnosis,
  modelName: 'Diagnosis',
  populate: [
    { path: 'consultation', select: 'subjective objective' },
    { path: 'patient', select: 'patientId name' },
    { path: 'doctor', select: 'name' },
  ],
  searchable: ['title', 'icdCode'],
  exact: ['patient', 'doctor', 'status', 'consultation'],
});

const prescriptionController = makeController({
  model: Prescription,
  modelName: 'Prescription',
  populate: [
    { path: 'consultation', select: 'assessment plan' },
    { path: 'patient', select: 'patientId name phone' },
    { path: 'doctor', select: 'name' },
    { path: 'items.medicine', select: 'name strength unit' },
  ],
  searchable: ['prescriptionNo'],
  exact: ['patient', 'doctor', 'status', 'consultation'],
});

const dispensePrescription = asyncHandler(async (req, res, next) => {
  const doc = await Prescription.findById(req.params.id);
  if (!doc) return next(new AppError('Prescription not found', 404));
  await assertAccess(req, doc);
  if (doc.status === 'cancelled') throw new AppError('Cancelled prescription cannot be dispensed', 400);
  doc.status = 'dispensed';
  await doc.save();
  return sendSuccess(res, doc, 'Prescription marked as dispensed');
});

const vitalSignController = makeController({
  model: VitalSign,
  modelName: 'VitalSign',
  populate: [
    { path: 'patient', select: 'patientId name' },
    { path: 'consultation', select: '_id' },
    { path: 'recordedBy', select: 'name' },
  ],
  searchable: [],
  exact: ['patient', 'consultation'],
  sort: { recordedAt: -1 },
});

const treatmentPlanController = makeController({
  model: TreatmentPlan,
  modelName: 'TreatmentPlan',
  populate: [
    { path: 'patient', select: 'patientId name' },
    { path: 'doctor', select: 'name' },
    { path: 'consultation', select: '_id' },
  ],
  searchable: ['title'],
  exact: ['patient', 'doctor', 'status'],
});

module.exports = {
  consultations: consultationController,
  createConsultation,
  completeConsultation,
  diagnoses: diagnosisController,
  prescriptions: prescriptionController,
  dispensePrescription,
  vitals: vitalSignController,
  treatmentPlans: treatmentPlanController,
};
