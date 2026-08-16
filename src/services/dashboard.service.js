const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Medicine = require('../models/Medicine');
const Bed = require('../models/Bed');
const LabOrder = require('../models/LabOrder');
const Admission = require('../models/Admission');
const PharmacySale = require('../models/PharmacySale');

const dayStart = (d = new Date()) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
};

const dayEnd = (d = new Date()) => {
  const date = new Date(d);
  date.setHours(23, 59, 59, 999);
  return date;
};

const getOverview = async () => {
  const today = new Date();
  const start = dayStart(today);
  const end = dayEnd(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalPatients,
    totalDoctors,
    todayAppointments,
    todayCompletedAppointments,
    todayRevenue,
    monthRevenue,
    pendingLabOrders,
    availableBeds,
    occupiedBeds,
    lowStockMedicines,
    activeAdmissions,
    todayPatientRegistrations,
  ] = await Promise.all([
    Patient.countDocuments(),
    Doctor.countDocuments({ status: { $in: ['active', 'on_leave'] } }),
    Appointment.countDocuments({ appointmentDate: { $gte: start, $lte: end } }),
    Appointment.countDocuments({ appointmentDate: { $gte: start, $lte: end }, status: 'completed' }),
    Invoice.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$paidAmount' } } },
    ]),
    Invoice.aggregate([
      { $match: { createdAt: { $gte: monthStart }, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$paidAmount' } } },
    ]),
    LabOrder.countDocuments({ status: { $in: ['ordered', 'sample_collected', 'in_progress'] } }),
    Bed.countDocuments({ status: 'available' }),
    Bed.countDocuments({ status: 'occupied' }),
    Medicine.countDocuments({ $expr: { $lte: ['$stock', '$reorderLevel'] }, status: 'active' }),
    Admission.countDocuments({ status: { $in: ['admitted', 'transferred'] } }),
    Patient.countDocuments({ createdAt: { $gte: start, $lte: end } }),
  ]);

  return {
    patients: { total: totalPatients, today: todayPatientRegistrations },
    doctors: { total: totalDoctors },
    appointments: { today: todayAppointments, completedToday: todayCompletedAppointments },
    revenue: {
      today: todayRevenue.length ? todayRevenue[0].total : 0,
      month: monthRevenue.length ? monthRevenue[0].total : 0,
    },
    laboratory: { pendingOrders: pendingLabOrders },
    beds: { available: availableBeds, occupied: occupiedBeds },
    pharmacy: { lowStock: lowStockMedicines },
    admissions: { active: activeAdmissions },
  };
};

const getAppointmentStats = async (query) => {
  const start = query.from ? dayStart(new Date(query.from)) : dayStart(new Date(Date.now() - 6 * 86400000));
  const end = query.to ? dayEnd(new Date(query.to)) : dayEnd();

  const statuses = await Appointment.aggregate([
    { $match: { appointmentDate: { $gte: start, $lte: end }, deletedAt: null } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const daily = await Appointment.aggregate([
    { $match: { appointmentDate: { $gte: start, $lte: end }, deletedAt: null } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const revenue = await Payment.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end }, status: 'completed', deletedAt: null } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  return {
    from: start,
    to: end,
    byStatus: statuses.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    daily,
    revenueCollected: revenue.length ? revenue[0].total : 0,
  };
};

module.exports = { getOverview, getAppointmentStats, dayStart, dayEnd };
