const router = require('express').Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Hospital API is running', data: { uptime: process.uptime(), timestamp: new Date().toISOString() } });
});

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/roles', require('./role.routes'));
router.use('/permissions', require('./permission.routes'));
router.use('/audit-logs', require('./audit.routes'));
router.use('/settings', require('./setting.routes'));

router.use('/hospitals', require('./hospital.routes'));
router.use('/branches', require('./branch.routes'));
router.use('/departments', require('./department.routes'));
router.use('/doctors', require('./doctor.routes'));
router.use('/staff', require('./staff.routes'));
router.use('/doctor-schedules', require('./doctorSchedule.routes'));

router.use('/patients', require('./patient.routes'));
router.use('/appointments', require('./appointment.routes'));
router.use('/clinical', require('./clinical.routes'));
router.use('/laboratory', require('./lab.routes'));
router.use('/pharmacy', require('./pharmacy.routes'));
router.use('/admissions', require('./admission.routes'));
router.use('/billing', require('./billing.routes'));
router.use('/insurance', require('./insurance.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/reports', require('./report.routes'));

module.exports = router;
