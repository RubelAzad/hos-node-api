const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const { isStaff } = require('./patient.controller');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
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

const computeTotals = (items, discount, tax) => {
  const enriched = items.map((it) => ({ ...it, amount: it.quantity * it.unitPrice }));
  const subtotal = enriched.reduce((s, i) => s + i.amount, 0);
  const totalAmount = subtotal - (discount || 0) + (tax || 0);
  return { enriched, subtotal, discount: discount || 0, tax: tax || 0, totalAmount };
};

const invoiceCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = await ownScopeFilter(req);
    if (req.query.status) filter.status = req.query.status;
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.appointment) filter.appointment = req.query.appointment;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.createdAt = cond;
    }
    const [total, rows] = await Promise.all([
      Invoice.countDocuments(filter),
      Invoice.find(filter)
        .populate('patient', 'patientId name phone')
        .populate('issuedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Invoices fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Invoice.findById(req.params.id)
      .populate('patient', 'patientId name phone email')
      .populate('appointment', 'appointmentNo')
      .populate('admission', 'admissionNo')
      .populate('issuedBy', 'name');
    if (!doc) return next(new AppError('Invoice not found', 404));
    await assertAccess(req, doc);
    return sendSuccess(res, doc, 'Invoice fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    if (!body.items || !body.items.length) throw new AppError('At least one item is required', 400);
    const { enriched, subtotal, discount, tax, totalAmount } = computeTotals(body.items, body.discount, body.tax);
    const invoice = await Invoice.create({
      patient: body.patient,
      appointment: body.appointment || null,
      admission: body.admission || null,
      items: enriched,
      subtotal,
      discount,
      tax,
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      status: body.status || 'draft',
      dueDate: body.dueDate || null,
      notes: body.notes || '',
      issuedBy: req.user.id,
    });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Invoice', resourceType: 'Invoice', resourceId: invoice._id, body, req });
    return sendCreated(res, invoice, 'Invoice created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await Invoice.findById(req.params.id);
    if (!doc) return next(new AppError('Invoice not found', 404));
    if (['paid', 'cancelled'].includes(doc.status)) throw new AppError(`Cannot update a ${doc.status} invoice`, 400);
    const body = req.validated;
    let items = doc.items;
    if (body.items && body.items.length) {
      const { enriched, subtotal, discount, tax, totalAmount } = computeTotals(body.items, body.discount ?? doc.discount, body.tax ?? doc.tax);
      items = enriched;
      doc.subtotal = subtotal;
      doc.discount = discount;
      doc.tax = tax;
      doc.totalAmount = totalAmount;
    }
    ['patient', 'appointment', 'admission', 'dueDate', 'notes'].forEach((k) => {
      if (body[k] !== undefined) doc[k] = body[k];
    });
    doc.items = items;
    doc.dueAmount = Math.max(doc.totalAmount - doc.paidAmount, 0);
    if (doc.status === 'draft') doc.status = 'issued';
    await doc.save();
    return sendUpdated(res, doc, 'Invoice updated successfully');
  }),
  issue: asyncHandler(async (req, res, next) => {
    const doc = await Invoice.findById(req.params.id);
    if (!doc) return next(new AppError('Invoice not found', 404));
    if (doc.status === 'cancelled') throw new AppError('Cancelled invoice cannot be issued', 400);
    doc.status = 'issued';
    await doc.save();
    return sendSuccess(res, doc, 'Invoice issued successfully');
  }),
  cancel: asyncHandler(async (req, res, next) => {
    const doc = await Invoice.findById(req.params.id);
    if (!doc) return next(new AppError('Invoice not found', 404));
    if (doc.status === 'paid') throw new AppError('Paid invoice cannot be cancelled. Use refund instead.', 400);
    if (doc.paidAmount > 0) throw new AppError('Invoice with payments must be refunded first', 400);
    doc.status = 'cancelled';
    await doc.save();
    return sendSuccess(res, doc, 'Invoice cancelled successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await Invoice.findById(req.params.id);
    if (!doc) return next(new AppError('Invoice not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Invoice deleted successfully');
  }),
};

const paymentCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = await ownScopeFilter(req);
    if (req.query.status) filter.status = req.query.status;
    if (req.query.method) filter.method = req.query.method;
    if (req.query.invoice) filter.invoice = req.query.invoice;
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.createdAt = cond;
    }
    const [total, rows] = await Promise.all([
      Payment.countDocuments(filter),
      Payment.find(filter)
        .populate('patient', 'patientId name phone')
        .populate('invoice', 'invoiceNo totalAmount')
        .populate('receivedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Payments fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Payment.findById(req.params.id)
      .populate('patient', 'patientId name phone')
      .populate('invoice', 'invoiceNo totalAmount dueAmount')
      .populate('receivedBy', 'name');
    if (!doc) return next(new AppError('Payment not found', 404));
    await assertAccess(req, doc);
    return sendSuccess(res, doc, 'Payment fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    const payment = await Payment.create({
      invoice: body.invoice || null,
      patient: body.patient,
      amount: body.amount,
      method: body.method || 'cash',
      reference: body.reference || '',
      status: 'completed',
      receivedBy: req.user.id,
    });

    if (body.invoice) {
      const invoice = await Invoice.findById(body.invoice);
      if (!invoice) throw new AppError('Invoice not found', 404);
      if (invoice.status === 'cancelled') throw new AppError('Cannot pay a cancelled invoice', 400);
      invoice.paidAmount = Math.min(invoice.paidAmount + body.amount, invoice.totalAmount);
      invoice.dueAmount = Math.max(invoice.totalAmount - invoice.paidAmount, 0);
      invoice.status = invoice.dueAmount <= 0 ? 'paid' : invoice.paidAmount > 0 ? 'partial' : invoice.status;
      await invoice.save();
      await Payment.updateOne({ _id: payment._id }, { patient: invoice.patient });
    }

    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Payment', resourceType: 'Payment', resourceId: payment._id, body, req });
    return sendCreated(res, payment, 'Payment recorded successfully');
  }),
  refund: asyncHandler(async (req, res, next) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return next(new AppError('Payment not found', 404));
    if (payment.status === 'refunded') throw new AppError('Payment already refunded', 400);
    const refundAmount = req.validated.refundAmount || payment.amount;
    if (refundAmount > payment.amount) throw new AppError('Refund amount cannot exceed payment amount', 400);

    payment.status = 'refunded';
    payment.refundAmount = refundAmount;
    payment.refundReason = req.validated.refundReason || '';
    payment.refundedAt = new Date();
    await payment.save();

    if (payment.invoice) {
      const invoice = await Invoice.findById(payment.invoice);
      if (invoice) {
        invoice.paidAmount = Math.max(invoice.paidAmount - refundAmount, 0);
        invoice.dueAmount = invoice.totalAmount - invoice.paidAmount;
        invoice.status = invoice.dueAmount > 0 ? (invoice.paidAmount > 0 ? 'partial' : 'issued') : 'paid';
        await invoice.save();
      }
    }

    await recordAudit({ user: req.user.id, action: 'REFUND', module: 'Payment', resourceType: 'Payment', resourceId: payment._id, body: req.validated, req });
    return sendUpdated(res, payment, 'Payment refunded successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await Payment.findById(req.params.id);
    if (!doc) return next(new AppError('Payment not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Payment deleted successfully');
  }),
};

module.exports = { invoiceCrud, paymentCrud, computeTotals };
