const router = require('express').Router();
const roleController = require('../controllers/role.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const { idParams } = require('../validators/common.validator');
const userValidator = require('../validators/user.validator');

const roleCreate = require('joi').object({
  key: require('joi').string().trim().max(100).required(),
  label: require('joi').string().trim().max(200).required(),
  description: require('joi').string().allow('', null),
  permissions: require('joi').array().items(require('joi').string()),
  active: require('joi').boolean().default(true),
});

const roleUpdate = roleCreate.fork(['key', 'label'], (s) => s.optional());

router.use(authenticate);

router.get('/', requirePermission('roles.view'), roleController.list);
router.get('/:id', requirePermission('roles.view'), validate(idParams, 'params'), roleController.get);
router.post('/', requirePermission('roles.create'), validate(roleCreate), roleController.create);
router.put('/:id', requirePermission('roles.update'), validate(idParams, 'params'), validate(roleUpdate), roleController.update);
router.put('/:id/permissions', requirePermission('roles.update'), validate(idParams, 'params'), validate(userValidator.setPermissions), roleController.setPermissions);
router.delete('/:id', requirePermission('roles.delete'), validate(idParams, 'params'), roleController.remove);

module.exports = router;
