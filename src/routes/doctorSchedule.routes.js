const router = require('express').Router();
const scheduleController = require('../controllers/doctorSchedule.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('doctor_schedules.view'), scheduleController.list);
router.get('/:id', requirePermission('doctor_schedules.view'), validate(idParams, 'params'), scheduleController.get);
router.post('/', requirePermission('doctor_schedules.create'), validate(hospitalValidator.doctorSchedule), scheduleController.create);
router.put('/:id', requirePermission('doctor_schedules.update'), validate(idParams, 'params'), validate(hospitalValidator.doctorSchedule), scheduleController.update);
router.delete('/:id', requirePermission('doctor_schedules.delete'), validate(idParams, 'params'), scheduleController.remove);

module.exports = router;
