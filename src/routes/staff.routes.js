const router = require('express').Router();
const staffController = require('../controllers/staff.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('staff.view'), staffController.list);
router.get('/:id', requirePermission('staff.view'), validate(idParams, 'params'), staffController.get);
router.post('/', requirePermission('staff.create'), validate(hospitalValidator.staff), staffController.create);
router.put('/:id', requirePermission('staff.update'), validate(idParams, 'params'), validate(hospitalValidator.staff), staffController.update);
router.delete('/:id', requirePermission('staff.delete'), validate(idParams, 'params'), staffController.remove);

module.exports = router;
