const router = require('express').Router();
const reportController = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

router.use(authenticate);

router.get('/:type', requirePermission('reports.view'), reportController.generate);
router.get('/:type/export', requirePermission('reports.export'), reportController.exportCsv);

module.exports = router;
