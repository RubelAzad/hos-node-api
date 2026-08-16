const router = require('express').Router();
const permissionController = require('../controllers/permission.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

router.use(authenticate);

router.get('/', requirePermission('permissions.view'), permissionController.list);
router.get('/grouped', requirePermission('permissions.view'), permissionController.grouped);

module.exports = router;
