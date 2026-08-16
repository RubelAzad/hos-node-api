const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const { generatePassword } = require('../utils/password');
const Patient = require('../models/Patient');
const PatientDocument = require('../models/PatientDocument');
const User = require('../models/User');
const Role = require('../models/Role');

const STAFF_ROLES = ['super_admin', 'hospital_admin', 'doctor', 'nurse', 'receptionist', 'pharmacist', 'lab_technician', 'accountant', 'hr_manager', 'store_manager'];

const isStaff = (roles) => roles.some((r) => STAFF_ROLES.includes(r));

const patientScope = (req) => {
  if (isStaff(req.user.roles) || req.user.roles.includes('super_admin')) return {};
  return { user: req.user.id };
};

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = patientScope(req);
  if (req.query.search) {
    const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { phone: regex }, { email: regex }, { patientId: regex }];
  }
  if (req.query.gender) filter.gender = req.query.gender;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;
  if (req.query.hospital) filter.hospital = req.query.hospital;
  if (req.query.branch) filter.branch = req.query.branch;

  const [total, rows] = await Promise.all([
    Patient.countDocuments(filter),
    Patient.find(filter)
      .populate('user', 'name email status')
      .populate('hospital', 'name')
      .populate('branch', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);
  return sendSuccess(res, rows, 'Patients fetched successfully', 200, getPaginationMeta(total, page, limit));
});

const get = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id)
    .populate('user', 'name email status')
    .populate('hospital', 'name')
    .populate('branch', 'name');
  if (!patient) return next(new AppError('Patient not found', 404));
  const scope = patientScope(req);
  if (Object.keys(scope).length && String(patient[Object.keys(scope)[0]]) !== String(scope[Object.keys(scope)[0]])) {
    return next(new AppError('Access denied to this patient record', 403));
  }
  return sendSuccess(res, patient, 'Patient fetched successfully');
});

const findByPatientId = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findOne({ patientId: req.params.patientId });
  if (!patient) return next(new AppError('Patient not found', 404));
  const scope = patientScope(req);
  if (Object.keys(scope).length && String(patient.user) !== String(req.user.id)) {
    return next(new AppError('Access denied to this patient record', 403));
  }
  return sendSuccess(res, patient, 'Patient fetched successfully');
});

const create = asyncHandler(async (req, res) => {
  const body = req.validated;
  if (req.user.roles.includes('patient')) {
    const existing = await Patient.findOne({ user: req.user.id });
    if (existing) throw new AppError('Patient profile already exists for this account', 409);
  }
  const patient = await Patient.create({ ...body, createdBy: req.user.id });

  if (body.createUser) {
    const role = await Role.findOne({ key: 'patient' });
    const password = body.password || generatePassword();
    const user = await User.create({
      name: body.name,
      email: body.email,
      phone: body.phone,
      password,
      roles: role ? [role._id] : [],
      status: 'active',
      createdBy: req.user.id,
    });
    patient.user = user._id;
    await patient.save();
  }
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'patients', resourceType: 'Patient', resourceId: patient._id, body, req });
  return sendCreated(res, patient, 'Patient registered successfully');
});

const update = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return next(new AppError('Patient not found', 404));
  const scope = patientScope(req);
  if (Object.keys(scope).length && String(patient[Object.keys(scope)[0]]) !== String(scope[Object.keys(scope)[0]])) {
    return next(new AppError('Access denied to this patient record', 403));
  }
  const body = req.validated;
  delete body.createUser;
  delete body.password;
  Object.assign(patient, body);
  await patient.save();
  await recordAudit({ user: req.user.id, action: 'UPDATE', module: 'patients', resourceType: 'Patient', resourceId: patient._id, body, req });
  return sendUpdated(res, patient, 'Patient updated successfully');
});

const remove = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return next(new AppError('Patient not found', 404));
  const scope = patientScope(req);
  if (Object.keys(scope).length && String(patient[Object.keys(scope)[0]]) !== String(scope[Object.keys(scope)[0]])) {
    return next(new AppError('Access denied to this patient record', 403));
  }
  await patient.softDelete(req.user.id);
  await recordAudit({ user: req.user.id, action: 'DELETE', module: 'patients', resourceType: 'Patient', resourceId: patient._id, body: { _id: patient._id }, req });
  return sendDeleted(res, 'Patient deleted successfully');
});

// ----- Patient Documents -----
const listDocuments = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return next(new AppError('Patient not found', 404));
  const rows = await PatientDocument.find({ patient: patient._id }).sort({ createdAt: -1 });
  return sendSuccess(res, rows, 'Documents fetched successfully');
});

const addDocument = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return next(new AppError('Patient not found', 404));
  const doc = await PatientDocument.create({ ...req.validated, patient: patient._id, uploadedBy: req.user.id });
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'patient_documents', resourceType: 'PatientDocument', resourceId: doc._id, body: req.validated, req });
  return sendCreated(res, doc, 'Document uploaded successfully');
});

const deleteDocument = asyncHandler(async (req, res, next) => {
  const doc = await PatientDocument.findById(req.params.docId);
  if (!doc) return next(new AppError('Document not found', 404));
  await doc.softDelete(req.user.id);
  return sendDeleted(res, 'Document deleted successfully');
});

module.exports = { list, get, findByPatientId, create, update, remove, listDocuments, addDocument, deleteDocument, patientScope, isStaff };
