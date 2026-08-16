const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const { isStaff } = require('./patient.controller');
const LabCategory = require('../models/LabCategory');
const LabTest = require('../models/LabTest');
const LabOrder = require('../models/LabOrder');
const LabReport = require('../models/LabReport');
const Patient = require('../models/Patient');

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
  if (!doc.patient || !ids.includes(String(doc.patient))) throw new AppError('Access denied to this record', 403);
};

// ----- Categories -----
const categoryCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.search) filter.name = new RegExp(req.query.search, 'i');
    if (req.query.status) filter.status = req.query.status;
    const [total, rows] = await Promise.all([
      LabCategory.countDocuments(filter),
      LabCategory.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    ]);
    return sendSuccess(res, rows, 'Lab categories fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await LabCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Lab category not found', 404));
    return sendSuccess(res, doc, 'Lab category fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const doc = await LabCategory.create({ ...req.validated, createdBy: req.user.id });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'LabCategory', resourceType: 'LabCategory', resourceId: doc._id, body: req.validated, req });
    return sendCreated(res, doc, 'Lab category created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await LabCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Lab category not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Lab category updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await LabCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Lab category not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Lab category deleted successfully');
  }),
};

// ----- Tests -----
const testCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.search) {
      const regex = new RegExp(req.query.search, 'i');
      filter.$or = [{ name: regex }, { code: regex }];
    }
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    const [total, rows] = await Promise.all([
      LabTest.countDocuments(filter),
      LabTest.find(filter).populate('category', 'name').sort({ name: 1 }).skip(skip).limit(limit),
    ]);
    return sendSuccess(res, rows, 'Lab tests fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await LabTest.findById(req.params.id).populate('category', 'name');
    if (!doc) return next(new AppError('Lab test not found', 404));
    return sendSuccess(res, doc, 'Lab test fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const doc = await LabTest.create({ ...req.validated, createdBy: req.user.id });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'LabTest', resourceType: 'LabTest', resourceId: doc._id, body: req.validated, req });
    return sendCreated(res, doc, 'Lab test created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await LabTest.findById(req.params.id);
    if (!doc) return next(new AppError('Lab test not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Lab test updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await LabTest.findById(req.params.id);
    if (!doc) return next(new AppError('Lab test not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Lab test deleted successfully');
  }),
};

// ----- Orders -----
const orderCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = await ownScopeFilter(req);
    if (req.query.status) filter.status = req.query.status;
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.doctor) filter.doctor = req.query.doctor;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.createdAt = cond;
    }
    const [total, rows] = await Promise.all([
      LabOrder.countDocuments(filter),
      LabOrder.find(filter)
        .populate('patient', 'patientId name phone')
        .populate('doctor', 'name')
        .populate('items.test', 'name code unit referenceRange')
        .populate('items.report', 'reportNo status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Lab orders fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await LabOrder.findById(req.params.id)
      .populate('patient', 'patientId name phone gender')
      .populate('doctor', 'name')
      .populate('department', 'name')
      .populate('items.test', 'name code unit referenceRange')
      .populate('items.report', 'reportNo status result isAbnormal');
    if (!doc) return next(new AppError('Lab order not found', 404));
    await assertAccess(req, doc);
    return sendSuccess(res, doc, 'Lab order fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    if (!body.items || !body.items.length) throw new AppError('At least one test is required', 400);
    const tests = await LabTest.find({ _id: { $in: body.items }, status: 'active' });
    if (tests.length !== body.items.length) throw new AppError('One or more tests are invalid or inactive', 400);
    const items = tests.map((t) => ({ test: t._id, name: t.name, price: t.price || 0 }));
    const order = await LabOrder.create({ ...body, items, createdBy: req.user.id });
    const reports = await Promise.all(
      items.map((it) => LabReport.create({
        order: order._id,
        patient: body.patient,
        doctor: body.doctor || null,
        test: it.test,
        testName: it.name,
        unit: '',
        referenceRange: '',
        status: 'pending',
        createdBy: req.user.id,
      }))
    );
    for (let i = 0; i < items.length; i += 1) {
      order.items[i].report = reports[i]._id;
    }
    await order.save();
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'LabOrder', resourceType: 'LabOrder', resourceId: order._id, body, req });
    return sendCreated(res, order, 'Lab order created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await LabOrder.findById(req.params.id);
    if (!doc) return next(new AppError('Lab order not found', 404));
    await assertAccess(req, doc);
    if (['completed', 'cancelled'].includes(doc.status)) throw new AppError(`Order is already ${doc.status}`, 400);
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Lab order updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await LabOrder.findById(req.params.id);
    if (!doc) return next(new AppError('Lab order not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Lab order deleted successfully');
  }),
};

const collectSample = asyncHandler(async (req, res, next) => {
  const doc = await LabOrder.findById(req.params.id);
  if (!doc) return next(new AppError('Lab order not found', 404));
  if (doc.status === 'completed' || doc.status === 'cancelled') throw new AppError(`Order is already ${doc.status}`, 400);
  doc.status = 'sample_collected';
  doc.sampleCollectedAt = new Date();
  doc.sampleCollectedBy = req.user.id;
  await doc.save();
  return sendSuccess(res, doc, 'Sample collected successfully');
});

const startProcessing = asyncHandler(async (req, res, next) => {
  const doc = await LabOrder.findById(req.params.id);
  if (!doc) return next(new AppError('Lab order not found', 404));
  if (['completed', 'cancelled'].includes(doc.status)) throw new AppError(`Order is already ${doc.status}`, 400);
  doc.status = 'in_progress';
  await doc.save();
  return sendSuccess(res, doc, 'Order processing started');
});

const completeOrder = asyncHandler(async (req, res, next) => {
  const doc = await LabOrder.findById(req.params.id);
  if (!doc) return next(new AppError('Lab order not found', 404));
  const pending = await LabReport.countDocuments({ order: doc._id, status: { $ne: 'completed' } });
  if (pending > 0) throw new AppError(`Cannot complete order: ${pending} report(s) still pending`, 400);
  doc.status = 'completed';
  doc.completedAt = new Date();
  await doc.save();
  return sendSuccess(res, doc, 'Lab order completed successfully');
});

// ----- Reports -----
const reportCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = await ownScopeFilter(req);
    if (req.query.status) filter.status = req.query.status;
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.order) filter.order = req.query.order;
    if (req.query.isAbnormal) filter.isAbnormal = req.query.isAbnormal === 'true';
    const [total, rows] = await Promise.all([
      LabReport.countDocuments(filter),
      LabReport.find(filter)
        .populate('patient', 'patientId name')
        .populate('doctor', 'name')
        .populate('test', 'name code')
        .populate('order', 'orderNo')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Lab reports fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await LabReport.findById(req.params.id)
      .populate('patient', 'patientId name gender bloodGroup')
      .populate('doctor', 'name')
      .populate('test', 'name code')
      .populate('order', 'orderNo');
    if (!doc) return next(new AppError('Lab report not found', 404));
    await assertAccess(req, doc);
    return sendSuccess(res, doc, 'Lab report fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    const order = await LabOrder.findById(body.order);
    if (!order) throw new AppError('Lab order not found', 404);
    const doc = await LabReport.create({
      ...body,
      order: order._id,
      patient: body.patient || order.patient,
      doctor: body.doctor || order.doctor || null,
      status: 'completed',
      enteredBy: req.user.id,
      completedAt: new Date(),
      createdBy: req.user.id,
    });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'LabReport', resourceType: 'LabReport', resourceId: doc._id, body, req });
    return sendCreated(res, doc, 'Lab report created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await LabReport.findById(req.params.id);
    if (!doc) return next(new AppError('Lab report not found', 404));
    await assertAccess(req, doc);
    const body = req.validated;
    Object.assign(doc, body, { status: 'completed', enteredBy: req.user.id, completedAt: new Date() });
    await doc.save();
    return sendUpdated(res, doc, 'Lab report updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await LabReport.findById(req.params.id);
    if (!doc) return next(new AppError('Lab report not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Lab report deleted successfully');
  }),
};

module.exports = { categoryCrud, testCrud, orderCrud, reportCrud, collectSample, startProcessing, completeOrder };
