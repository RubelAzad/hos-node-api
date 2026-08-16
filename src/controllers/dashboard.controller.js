const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dashboardService = require('../services/dashboard.service');

const overview = asyncHandler(async (req, res) => {
  const data = await dashboardService.getOverview();
  return sendSuccess(res, data, 'Dashboard overview fetched successfully');
});

const appointmentStats = asyncHandler(async (req, res) => {
  const data = await dashboardService.getAppointmentStats(req.query);
  return sendSuccess(res, data, 'Appointment statistics fetched successfully');
});

module.exports = { overview, appointmentStats };
