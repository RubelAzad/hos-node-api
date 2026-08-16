const router = require('express').Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const userValidator = require('../validators/user.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('users.view'), userController.list);
router.get('/:id', requirePermission('users.view'), validate(idParams, 'params'), userController.get);
router.post('/', requirePermission('users.create'), validate(userValidator.create), userController.create);
router.put('/:id', requirePermission('users.update'), validate(idParams, 'params'), validate(userValidator.update), userController.update);
router.patch('/:id/status', requirePermission('users.update'), validate(idParams, 'params'), validate(userValidator.updateStatus), userController.updateStatus);
router.put('/:id/permissions', requirePermission('users.update'), validate(idParams, 'params'), validate(userValidator.setPermissions), userController.setPermissions);
router.post('/:id/reset-password', requirePermission('users.update'), validate(idParams, 'params'), validate(userValidator.resetPassword), userController.resetPassword);
router.delete('/:id', requirePermission('users.delete'), validate(idParams, 'params'), userController.remove);

module.exports = router;
