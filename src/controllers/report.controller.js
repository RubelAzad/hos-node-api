const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const reportService = require('../services/report.service');

const REPORTS = {
  appointments: reportService.appointmentReport,
  revenue: reportService.revenueReport,
  patients: reportService.patientReport,
  pharmacy: reportService.pharmacyReport,
  laboratory: reportService.laboratoryReport,
  prescriptions: reportService.prescriptionReport,
};

const generate = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const fn = REPORTS[type];
  if (!fn) return next(new AppError(`Unknown report type "${type}". Available: ${Object.keys(REPORTS).join(', ')}`, 400));
  const data = await fn(req.query);
  return sendSuccess(res, data, `Report "${type}" generated successfully`);
});

const exportCsv = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const fn = REPORTS[type];
  if (!fn) return next(new AppError(`Unknown report type "${type}"`, 400));
  if (type === 'revenue' || type === 'pharmacy' || type === 'laboratory') {
    return next(new AppError('CSV export is only available for list reports: appointments, patients, prescriptions', 400));
  }
  const data = await fn(req.query);
  const csv = reportService.toCsv(data);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${type}_report_${Date.now()}.csv"`);
  return res.status(200).send(csv);
});

module.exports = { generate, exportCsv };
