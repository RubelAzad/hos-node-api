const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const crudController = require('../utils/crud');
const Ward = require('../models/Ward');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Admission = require('../models/Admission');
const Discharge = require('../models/Discharge');

const wardCrud = crudController({
  model: Ward,
  modelName: 'Ward',
  populate: [{ path: 'department', select: 'name' }],
  searchable: ['name', 'code'],
  exact: ['status'],
});

const roomCrud = crudController({
  model: Room,
  modelName: 'Room',
  populate: [{ path: 'ward', select: 'name code' }],
  searchable: ['roomNumber'],
  exact: ['ward', 'roomType', 'status'],
});

const bedCrud = crudController({
  model: Bed,
  modelName: 'Bed',
  populate: [
    { path: 'ward', select: 'name code' },
    { path: 'room', select: 'roomNumber roomType chargePerDay' },
    { path: 'currentPatient', select: 'patientId name' },
  ],
  searchable: ['bedNumber'],
  exact: ['ward', 'room', 'status'],
});

const admissionCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.doctor) filter.doctor = req.query.doctor;
    if (req.query.ward) filter.ward = req.query.ward;
    const [total, rows] = await Promise.all([
      Admission.countDocuments(filter),
      Admission.find(filter)
        .populate('patient', 'patientId name phone gender')
        .populate('doctor', 'name')
        .populate('ward', 'name')
        .populate('room', 'roomNumber roomType')
        .populate('bed', 'bedNumber')
        .sort({ admittedAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Admissions fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Admission.findById(req.params.id)
      .populate('patient', 'patientId name phone gender bloodGroup')
      .populate('doctor', 'name')
      .populate('ward', 'name')
      .populate('room', 'roomNumber roomType chargePerDay')
      .populate('bed', 'bedNumber');
    if (!doc) return next(new AppError('Admission not found', 404));
    return sendSuccess(res, doc, 'Admission fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    if (!body.bed) throw new AppError('Bed is required for admission', 400);
    const bed = await Bed.findById(body.bed).populate('ward').populate('room');
    if (!bed) throw new AppError('Bed not found', 404);
    if (bed.status !== 'available') throw new AppError(`Bed is currently ${bed.status}`, 409);

    const admission = await Admission.create({
      patient: body.patient,
      doctor: body.doctor || null,
      ward: bed.ward ? bed.ward._id : null,
      room: bed.room ? bed.room._id : null,
      bed: bed._id,
      admittedAt: body.admittedAt || new Date(),
      expectedDischarge: body.expectedDischarge || null,
      reason: body.reason || '',
      admittedBy: req.user.id,
    });

    bed.status = 'occupied';
    bed.currentPatient = body.patient;
    await bed.save();

    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Admission', resourceType: 'Admission', resourceId: admission._id, body, req });
    return sendCreated(res, admission, 'Patient admitted successfully');
  }),
  transfer: asyncHandler(async (req, res, next) => {
    const admission = await Admission.findById(req.params.id);
    if (!admission) return next(new AppError('Admission not found', 404));
    if (admission.status !== 'admitted') throw new AppError(`Cannot transfer: admission is ${admission.status}`, 400);
    const { newBed } = req.validated;
    const target = await Bed.findById(newBed).populate('ward').populate('room');
    if (!target) throw new AppError('Target bed not found', 404);
    if (target.status !== 'available') throw new AppError(`Target bed is ${target.status}`, 409);

    if (admission.bed) {
      const oldBed = await Bed.findById(admission.bed);
      if (oldBed) {
        oldBed.status = 'available';
        oldBed.currentPatient = null;
        await oldBed.save();
      }
    }
    admission.transferredTo = admission.bed;
    admission.bed = target._id;
    admission.ward = target.ward ? target.ward._id : null;
    admission.room = target.room ? target.room._id : null;
    admission.status = 'transferred';
    await admission.save();

    target.status = 'occupied';
    target.currentPatient = admission.patient;
    await target.save();

    await recordAudit({ user: req.user.id, action: 'TRANSFER', module: 'Admission', resourceType: 'Admission', resourceId: admission._id, body: { newBed }, req });
    return sendSuccess(res, admission, 'Patient transferred to new bed successfully');
  }),
  cancel: asyncHandler(async (req, res, next) => {
    const admission = await Admission.findById(req.params.id);
    if (!admission) return next(new AppError('Admission not found', 404));
    if (!['admitted', 'transferred'].includes(admission.status)) {
      throw new AppError(`Cannot cancel admission with status "${admission.status}"`, 400);
    }
    admission.status = 'cancelled';
    await admission.save();
    if (admission.bed) {
      const bed = await Bed.findById(admission.bed);
      if (bed) {
        bed.status = 'available';
        bed.currentPatient = null;
        await bed.save();
      }
    }
    return sendSuccess(res, admission, 'Admission cancelled and bed released');
  }),
};

const dischargeCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.dischargeType) filter.dischargeType = req.query.dischargeType;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.dischargedAt = cond;
    }
    const [total, rows] = await Promise.all([
      Discharge.countDocuments(filter),
      Discharge.find(filter)
        .populate('patient', 'patientId name phone')
        .populate('admission', 'admissionNo')
        .sort({ dischargedAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Discharges fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Discharge.findById(req.params.id)
      .populate('patient', 'patientId name phone')
      .populate('admission', 'admissionNo bed ward room');
    if (!doc) return next(new AppError('Discharge not found', 404));
    return sendSuccess(res, doc, 'Discharge fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    const admission = await Admission.findById(body.admission);
    if (!admission) throw new AppError('Admission not found', 404);
    if (admission.status !== 'admitted' && admission.status !== 'transferred') {
      throw new AppError(`Cannot discharge admission with status "${admission.status}"`, 400);
    }

    const discharge = await Discharge.create({
      admission: admission._id,
      patient: admission.patient,
      dischargedAt: body.dischargedAt || new Date(),
      dischargeType: body.dischargeType || 'recovered',
      reason: body.reason || '',
      summary: body.summary || '',
      medications: body.medications || '',
      followUp: body.followUp || '',
      createdBy: req.user.id,
    });

    admission.status = 'discharged';
    admission.dischargedAt = discharge.dischargedAt;
    await admission.save();

    if (admission.bed) {
      const bed = await Bed.findById(admission.bed);
      if (bed) {
        bed.status = 'available';
        bed.currentPatient = null;
        await bed.save();
      }
    }

    await recordAudit({ user: req.user.id, action: 'DISCHARGE', module: 'Discharge', resourceType: 'Discharge', resourceId: discharge._id, body, req });
    return sendCreated(res, discharge, 'Patient discharged successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await Discharge.findById(req.params.id);
    if (!doc) return next(new AppError('Discharge not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Discharge updated successfully');
  }),
};

module.exports = { wardCrud, roomCrud, bedCrud, admissionCrud, dischargeCrud };
