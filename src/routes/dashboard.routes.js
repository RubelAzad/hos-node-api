const router = require('express').Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

router.use(authenticate);

router.get('/overview', requirePermission('dashboard.view'), dashboardController.overview);
router.get('/appointments', requirePermission('dashboard.view'), dashboardController.appointmentStats);

module.exports = router;
