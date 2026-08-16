const router = require('express').Router();
const insuranceController = require('../controllers/insurance.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('insurance.view'), insuranceController.list);
router.get('/:id', requirePermission('insurance.view'), validate(idParams, 'params'), insuranceController.get);
router.post('/', requirePermission('insurance.create'), validate(hospitalValidator.insurance), insuranceController.create);
router.put('/:id', requirePermission('insurance.update'), validate(idParams, 'params'), validate(hospitalValidator.insurance), insuranceController.update);
router.delete('/:id', requirePermission('insurance.delete'), validate(idParams, 'params'), insuranceController.remove);

module.exports = router;
