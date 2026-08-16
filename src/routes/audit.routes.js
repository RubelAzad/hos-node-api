const router = require('express').Router();
const auditController = require('../controllers/audit.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

router.use(authenticate);

router.get('/', requirePermission('audit_logs.view'), auditController.list);
router.get('/actions', requirePermission('audit_logs.view'), auditController.actions);

module.exports = router;
