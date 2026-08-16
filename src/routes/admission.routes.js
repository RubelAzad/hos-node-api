const router = require('express').Router();
const admissionController = require('../controllers/admission.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const admissionValidator = require('../validators/admission.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

// Wards
router.get('/wards', requirePermission('wards.view'), admissionController.wardCrud.list);
router.get('/wards/:id', requirePermission('wards.view'), validate(idParams, 'params'), admissionController.wardCrud.get);
router.post('/wards', requirePermission('wards.create'), validate(admissionValidator.ward), admissionController.wardCrud.create);
router.put('/wards/:id', requirePermission('wards.update'), validate(idParams, 'params'), validate(admissionValidator.ward), admissionController.wardCrud.update);
router.delete('/wards/:id', requirePermission('wards.delete'), validate(idParams, 'params'), admissionController.wardCrud.remove);

// Rooms
router.get('/rooms', requirePermission('rooms.view'), admissionController.roomCrud.list);
router.get('/rooms/:id', requirePermission('rooms.view'), validate(idParams, 'params'), admissionController.roomCrud.get);
router.post('/rooms', requirePermission('rooms.create'), validate(admissionValidator.room), admissionController.roomCrud.create);
router.put('/rooms/:id', requirePermission('rooms.update'), validate(idParams, 'params'), validate(admissionValidator.room), admissionController.roomCrud.update);
router.delete('/rooms/:id', requirePermission('rooms.delete'), validate(idParams, 'params'), admissionController.roomCrud.remove);

// Beds
router.get('/beds', requirePermission('beds.view'), admissionController.bedCrud.list);
router.get('/beds/:id', requirePermission('beds.view'), validate(idParams, 'params'), admissionController.bedCrud.get);
router.post('/beds', requirePermission('beds.create'), validate(admissionValidator.bed), admissionController.bedCrud.create);
router.put('/beds/:id', requirePermission('beds.update'), validate(idParams, 'params'), validate(admissionValidator.bed), admissionController.bedCrud.update);
router.delete('/beds/:id', requirePermission('beds.delete'), validate(idParams, 'params'), admissionController.bedCrud.remove);

// Admissions
router.get('/', requirePermission('admissions.view'), admissionController.admissionCrud.list);
router.get('/:id', requirePermission('admissions.view'), validate(idParams, 'params'), admissionController.admissionCrud.get);
router.post('/', requirePermission('admissions.create'), validate(admissionValidator.admissionCreate), admissionController.admissionCrud.create);
router.post('/:id/transfer', requirePermission('admissions.update'), validate(idParams, 'params'), validate(admissionValidator.transfer), admissionController.admissionCrud.transfer);
router.post('/:id/cancel', requirePermission('admissions.update'), validate(idParams, 'params'), admissionController.admissionCrud.cancel);

// Discharges
router.get('/discharges', requirePermission('admissions.discharge'), admissionController.dischargeCrud.list);
router.get('/discharges/:id', requirePermission('admissions.discharge'), validate(idParams, 'params'), admissionController.dischargeCrud.get);
router.post('/discharges', requirePermission('admissions.discharge'), validate(admissionValidator.dischargeCreate), admissionController.dischargeCrud.create);
router.put('/discharges/:id', requirePermission('admissions.discharge'), validate(idParams, 'params'), validate(admissionValidator.dischargeCreate), admissionController.dischargeCrud.update);

module.exports = router;
