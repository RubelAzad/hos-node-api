const router = require('express').Router();
const patientController = require('../controllers/patient.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const patientValidator = require('../validators/patient.validator');
const { idParams, docIdParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('patients.view'), patientController.list);
router.get('/by-id/:patientId', requirePermission('patients.view'), patientController.findByPatientId);
router.get('/:id', requirePermission('patients.view'), validate(idParams, 'params'), patientController.get);
router.post('/', requirePermission('patients.create'), validate(patientValidator.create), patientController.create);
router.put('/:id', requirePermission('patients.update'), validate(idParams, 'params'), validate(patientValidator.update), patientController.update);
router.delete('/:id', requirePermission('patients.delete'), validate(idParams, 'params'), patientController.remove);

router.get('/:id/documents', requirePermission('patients.view'), validate(idParams, 'params'), patientController.listDocuments);
router.post('/:id/documents', requirePermission('patients.update'), validate(idParams, 'params'), validate(patientValidator.addDocument), patientController.addDocument);
router.delete('/:id/documents/:docId', requirePermission('patients.update'), validate(docIdParams, 'params'), patientController.deleteDocument);

module.exports = router;
