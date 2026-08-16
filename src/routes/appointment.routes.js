const router = require('express').Router();
const appointmentController = require('../controllers/appointment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const appointmentValidator = require('../validators/appointment.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('appointments.view'), appointmentController.list);
router.get('/queue', requirePermission('appointments.view'), appointmentController.queue);
router.get('/:id', requirePermission('appointments.view'), validate(idParams, 'params'), appointmentController.get);
router.post('/', requirePermission('appointments.create'), validate(appointmentValidator.create), appointmentController.create);
router.put('/:id', requirePermission('appointments.update'), validate(idParams, 'params'), validate(appointmentValidator.update), appointmentController.update);

router.patch('/:id/confirm', requirePermission('appointments.update'), validate(idParams, 'params'), appointmentController.confirm);
router.patch('/:id/check-in', requirePermission('appointments.update'), validate(idParams, 'params'), appointmentController.checkIn);
router.patch('/:id/start', requirePermission('appointments.update'), validate(idParams, 'params'), appointmentController.start);
router.patch('/:id/complete', requirePermission('appointments.update'), validate(idParams, 'params'), appointmentController.complete);
router.patch('/:id/no-show', requirePermission('appointments.update'), validate(idParams, 'params'), appointmentController.noShow);
router.patch('/:id/cancel', requirePermission('appointments.cancel'), validate(idParams, 'params'), validate(appointmentValidator.cancel), appointmentController.cancel);

module.exports = router;
