const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const DoctorSchedule = require('../models/DoctorSchedule');
const Department = require('../models/Department');
const { patientScope } = require('./patient.controller');

const ACTIVE_STATUSES = ['scheduled', 'confirmed', 'checked_in', 'in_progress'];

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...patientScope(req) };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.doctor) filter.doctor = req.query.doctor;
  if (req.query.patient) filter.patient = req.query.patient;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.date) {
    const d = new Date(req.query.date);
    const start = new Date(d); start.setHours(0, 0, 0, 0);
    const end = new Date(d); end.setHours(23, 59, 59, 999);
    filter.appointmentDate = { $gte: start, $lte: end };
  }
  if (req.query.from || req.query.to) {
    const cond = {};
    if (req.query.from) cond.$gte = new Date(req.query.from);
    if (req.query.to) cond.$lte = new Date(req.query.to);
    filter.appointmentDate = cond;
  }

  const [total, rows] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      .populate('patient', 'patientId name phone gender')
      .populate('doctor', 'name specialization')
      .populate('department', 'name')
      .populate('createdBy', 'name')
      .sort({ appointmentDate: 1, startTime: 1 })
      .skip(skip)
      .limit(limit),
  ]);
  return sendSuccess(res, rows, 'Appointments fetched successfully', 200, getPaginationMeta(total, page, limit));
});

const get = asyncHandler(async (req, res, next) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate('patient', 'patientId name phone gender email bloodGroup')
    .populate('doctor', 'name specialization')
    .populate('department', 'name')
    .populate('createdBy', 'name');
  if (!appointment) return next(new AppError('Appointment not found', 404));
  const scope = patientScope(req);
  if (Object.keys(scope).length) {
    const patient = await Patient.findById(appointment.patient);
    if (!patient || String(patient.user) !== String(req.user.id)) {
      return next(new AppError('Access denied to this appointment', 403));
    }
  }
  return sendSuccess(res, appointment, 'Appointment fetched successfully');
});

const create = asyncHandler(async (req, res) => {
  const body = req.validated;
  let patientId = body.patient;
  if (req.user.roles.includes('patient')) {
    const profile = await Patient.findOne({ user: req.user.id });
    if (!profile) throw new AppError('No patient profile linked to this account', 400);
    patientId = profile._id;
  }
  const doctor = await Doctor.findById(body.doctor).populate('departments');
  if (!doctor) throw new AppError('Doctor not found', 404);

  let department = body.department;
  if (!department) {
    if (doctor.departments && doctor.departments.length) department = doctor.departments[0]._id;
  }
  if (department) {
    const dept = await Department.findById(department);
    if (!dept) throw new AppError('Department not found', 404);
  }

  const appointmentDate = new Date(body.appointmentDate);
  if (Number.isNaN(appointmentDate.getTime())) throw new AppError('Invalid appointment date', 400);

  if (!body.skipScheduleCheck) {
    const dayOfWeek = appointmentDate.getDay();
    const schedule = await DoctorSchedule.findOne({ doctor: body.doctor, dayOfWeek, isAvailable: true, status: 'active' });
    if (!schedule) {
      if (body.type !== 'emergency') throw new AppError('Doctor has no schedule on the selected day', 400);
    } else {
      if (body.startTime < schedule.startTime || body.startTime >= schedule.endTime) {
        throw new AppError(`Doctor is available between ${schedule.startTime} and ${schedule.endTime}`, 400);
      }
    }
  }

  const overlap = await Appointment.findOne({
    doctor: body.doctor,
    appointmentDate,
    status: { $in: ACTIVE_STATUSES },
    $or: [
      { startTime: { $lt: body.endTime }, endTime: { $gt: body.startTime } },
    ],
  });
  if (overlap) throw new AppError('Doctor already has an appointment in the selected time slot', 409);

  const dayStart = new Date(appointmentDate); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(appointmentDate); dayEnd.setHours(23, 59, 59, 999);
  const queueNumber = (await Appointment.countDocuments({ doctor: body.doctor, appointmentDate: { $gte: dayStart, $lte: dayEnd } })) + 1;

  const appointment = await Appointment.create({
    ...body,
    patient: patientId,
    department,
    appointmentDate,
    queueNumber,
    createdBy: req.user.id,
  });
  await recordAudit({ user: req.user.id, action: 'CREATE', module: 'appointments', resourceType: 'Appointment', resourceId: appointment._id, body, req });
  return sendCreated(res, appointment, 'Appointment created successfully');
});

const update = asyncHandler(async (req, res, next) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return next(new AppError('Appointment not found', 404));
  if (!ACTIVE_STATUSES.includes(appointment.status)) {
    throw new AppError(`Cannot update an appointment with status "${appointment.status}"`, 400);
  }
  const body = req.validated;
  if (body.doctor && String(body.doctor) !== String(appointment.doctor)) {
    const doctor = await Doctor.findById(body.doctor);
    if (!doctor) throw new AppError('Doctor not found', 404);
  }
  if (body.appointmentDate) body.appointmentDate = new Date(body.appointmentDate);
  Object.assign(appointment, body);
  await appointment.save();
  await recordAudit({ user: req.user.id, action: 'UPDATE', module: 'appointments', resourceType: 'Appointment', resourceId: appointment._id, body, req });
  return sendUpdated(res, appointment, 'Appointment updated successfully');
});

const changeStatus = (newStatus, auditAction) => asyncHandler(async (req, res, next) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return next(new AppError('Appointment not found', 404));
  appointment.status = newStatus;
  if (newStatus === 'cancelled') {
    appointment.cancelReason = req.validated.cancelReason || '';
    appointment.cancelledBy = req.user.id;
    appointment.cancelledAt = new Date();
  }
  await appointment.save();
  await recordAudit({ user: req.user.id, action: auditAction, module: 'appointments', resourceType: 'Appointment', resourceId: appointment._id, body: { status: newStatus }, req });
  return sendSuccess(res, appointment, `Appointment ${newStatus.replace('_', ' ')} successfully`);
});

const confirm = changeStatus('confirmed', 'CONFIRM_APPOINTMENT');
const checkIn = changeStatus('checked_in', 'CHECK_IN_APPOINTMENT');
const start = changeStatus('in_progress', 'START_APPOINTMENT');
const complete = changeStatus('completed', 'COMPLETE_APPOINTMENT');
const noShow = changeStatus('no_show', 'NO_SHOW_APPOINTMENT');
const cancel = changeStatus('cancelled', 'CANCEL_APPOINTMENT');

const queue = asyncHandler(async (req, res) => {
  const { doctor, date } = req.query;
  if (!doctor) throw new AppError('doctor query parameter is required', 400);
  const target = date ? new Date(date) : new Date();
  const start = new Date(target); start.setHours(0, 0, 0, 0);
  const end = new Date(target); end.setHours(23, 59, 59, 999);
  const rows = await Appointment.find({
    doctor,
    appointmentDate: { $gte: start, $lte: end },
    status: { $in: ACTIVE_STATUSES },
  })
    .populate('patient', 'patientId name phone gender')
    .sort({ queueNumber: 1 });
  return sendSuccess(res, rows, 'Appointment queue fetched successfully');
});

module.exports = {
  list,
  get,
  create,
  update,
  confirm,
  checkIn,
  start,
  complete,
  noShow,
  cancel,
  queue,
};
