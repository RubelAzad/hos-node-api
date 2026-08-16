const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const PharmacySale = require('../models/PharmacySale');
const LabOrder = require('../models/LabOrder');
const LabReport = require('../models/LabReport');
const Medicine = require('../models/Medicine');
const Prescription = require('../models/Prescription');
const { dayStart, dayEnd } = require('./dashboard.service');

const buildRange = (query) => {
  const from = dayStart(query.from ? new Date(query.from) : new Date(Date.now() - 29 * 86400000));
  const to = dayEnd(query.to ? new Date(query.to) : new Date());
  return { from, to };
};

const appointmentReport = async (query) => {
  const { from, to } = buildRange(query);
  const filter = { appointmentDate: { $gte: from, $lte: to } };
  if (query.status) filter.status = query.status;
  if (query.doctor) filter.doctor = query.doctor;
  if (query.department) filter.department = query.department;
  if (query.patient) filter.patient = query.patient;
  const rows = await Appointment.find(filter)
    .populate('patient', 'patientId name phone gender')
    .populate('doctor', 'name specialization')
    .populate('department', 'name')
    .sort({ appointmentDate: 1 });
  return rows.map((a) => ({
    appointmentNo: a.appointmentNo,
    date: a.appointmentDate,
    patient: a.patient ? a.patient.name : '',
    patientId: a.patient ? a.patient.patientId : '',
    doctor: a.doctor ? a.doctor.name : '',
    department: a.department ? a.department.name : '',
    type: a.type,
    status: a.status,
    priority: a.priority,
  }));
};

const revenueReport = async (query) => {
  const { from, to } = buildRange(query);
  const invoices = await Invoice.find({
    createdAt: { $gte: from, $lte: to },
    status: { $ne: 'cancelled' },
  })
    .populate('patient', 'name patientId')
    .sort({ createdAt: 1 });
  const payments = await Payment.find({
    createdAt: { $gte: from, $lte: to },
    status: { $in: ['completed', 'refunded'] },
  }).sort({ createdAt: 1 });

  const byMethod = await Payment.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to }, status: { $in: ['completed', 'refunded'] } } },
    { $group: { _id: '$method', collected: { $sum: { $cond: [{ $eq: ['$status', 'refunded'] }, 0, '$amount'] } }, refunded: { $sum: { $cond: [{ $eq: ['$status', 'refunded'] }, '$refundAmount', 0] } } } },
  ]);

  return {
    range: { from, to },
    summary: {
      totalInvoiced: invoices.reduce((s, i) => s + i.totalAmount, 0),
      totalCollected: payments.reduce((s, p) => s + (p.status === 'refunded' ? 0 : p.amount), 0),
      totalRefunded: payments.reduce((s, p) => s + (p.status === 'refunded' ? p.refundAmount : 0), 0),
      outstanding: invoices.reduce((s, i) => s + i.dueAmount, 0),
    },
    byMethod,
    invoices: invoices.map((i) => ({
      invoiceNo: i.invoiceNo,
      date: i.createdAt,
      patient: i.patient ? i.patient.name : '',
      total: i.totalAmount,
      paid: i.paidAmount,
      due: i.dueAmount,
      status: i.status,
    })),
  };
};

const patientReport = async (query) => {
  const { from, to } = buildRange(query);
  const filter = { createdAt: { $gte: from, $lte: to } };
  if (query.status) filter.status = query.status;
  const rows = await Patient.find(filter).sort({ createdAt: -1 });
  return rows.map((p) => ({
    patientId: p.patientId,
    name: p.name,
    gender: p.gender,
    phone: p.phone,
    email: p.email,
    bloodGroup: p.bloodGroup,
    registeredAt: p.createdAt,
    status: p.status,
  }));
};

const pharmacyReport = async (query) => {
  const { from, to } = buildRange(query);
  const sales = await PharmacySale.find({
    createdAt: { $gte: from, $lte: to },
    status: { $ne: 'cancelled' },
  }).sort({ createdAt: 1 });

  const topItems = await PharmacySale.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to }, status: 'completed', deletedAt: null } },
    { $unwind: '$items' },
    { $group: { _id: '$items.medicine', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.total' } } },
    { $sort: { quantity: -1 } },
    { $limit: 10 },
  ]);

  const lowStock = await Medicine.find({ $expr: { $lte: ['$stock', '$reorderLevel'] }, status: 'active' }).sort({ stock: 1 });

  return {
    range: { from, to },
    summary: {
      totalSales: sales.length,
      totalRevenue: sales.reduce((s, x) => s + (x.status === 'refunded' ? 0 : x.totalAmount), 0),
      totalRefunded: sales.reduce((s, x) => s + x.refundAmount, 0),
    },
    topItems,
    lowStock: lowStock.map((m) => ({ name: m.name, stock: m.stock, reorderLevel: m.reorderLevel, unit: m.unit })),
  };
};

const laboratoryReport = async (query) => {
  const { from, to } = buildRange(query);
  const orders = await LabOrder.find({ createdAt: { $gte: from, $lte: to } })
    .populate('patient', 'name patientId')
    .sort({ createdAt: 1 });
  const reports = await LabReport.find({ createdAt: { $gte: from, $lte: to } }).populate('test', 'name');
  const abnormal = reports.filter((r) => r.isAbnormal).length;
  return {
    range: { from, to },
    summary: {
      totalOrders: orders.length,
      completed: orders.filter((o) => o.status === 'completed').length,
      inProgress: orders.filter((o) => ['ordered', 'sample_collected', 'in_progress'].includes(o.status)).length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
      totalReports: reports.length,
      abnormalReports: abnormal,
    },
    orders: orders.map((o) => ({
      orderNo: o.orderNo,
      date: o.createdAt,
      patient: o.patient ? o.patient.name : '',
      tests: o.items.length,
      status: o.status,
    })),
  };
};

const prescriptionReport = async (query) => {
  const { from, to } = buildRange(query);
  const rows = await Prescription.find({ createdAt: { $gte: from, $lte: to } })
    .populate('patient', 'name patientId')
    .populate('doctor', 'name')
    .sort({ createdAt: -1 });
  return rows.map((p) => ({
    prescriptionNo: p.prescriptionNo,
    date: p.createdAt,
    patient: p.patient ? p.patient.name : '',
    doctor: p.doctor ? p.doctor.name : '',
    items: p.items.length,
    status: p.status,
  }));
};

const toCsv = (rows) => {
  if (!rows || !rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  rows.forEach((r) => {
    lines.push(headers.map((h) => {
      const v = r[h];
      if (v === null || v === undefined) return '';
      const str = v instanceof Date ? v.toISOString() : String(v);
      return `"${str.replace(/"/g, '""')}"`;
    }).join(','));
  });
  return lines.join('\n');
};

module.exports = {
  appointmentReport,
  revenueReport,
  patientReport,
  pharmacyReport,
  laboratoryReport,
  prescriptionReport,
  toCsv,
};
