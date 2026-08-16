const router = require('express').Router();
const doctorController = require('../controllers/doctor.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('doctors.view'), doctorController.list);
router.get('/:id', requirePermission('doctors.view'), validate(idParams, 'params'), doctorController.get);
router.post('/', requirePermission('doctors.create'), validate(hospitalValidator.doctor), doctorController.create);
router.put('/:id', requirePermission('doctors.update'), validate(idParams, 'params'), validate(hospitalValidator.doctor), doctorController.update);
router.delete('/:id', requirePermission('doctors.delete'), validate(idParams, 'params'), doctorController.remove);

module.exports = router;
