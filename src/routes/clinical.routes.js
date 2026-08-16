const router = require('express').Router();
const clinicalController = require('../controllers/clinical.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const clinicalValidator = require('../validators/clinical.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

// Consultations
router.get('/consultations', requirePermission('consultations.view'), clinicalController.consultations.list);
router.get('/consultations/:id', requirePermission('consultations.view'), validate(idParams, 'params'), clinicalController.consultations.get);
router.post('/consultations', requirePermission('consultations.create'), validate(clinicalValidator.consultationCreate), clinicalController.createConsultation);
router.put('/consultations/:id', requirePermission('consultations.update'), validate(idParams, 'params'), validate(clinicalValidator.consultationUpdate), clinicalController.consultations.update);
router.patch('/consultations/:id/complete', requirePermission('consultations.update'), validate(idParams, 'params'), validate(clinicalValidator.completeConsultation), clinicalController.completeConsultation);
router.delete('/consultations/:id', requirePermission('consultations.delete'), validate(idParams, 'params'), clinicalController.consultations.remove);

// Diagnoses
router.get('/diagnoses', requirePermission('diagnoses.view'), clinicalController.diagnoses.list);
router.get('/diagnoses/:id', requirePermission('diagnoses.view'), validate(idParams, 'params'), clinicalController.diagnoses.get);
router.post('/diagnoses', requirePermission('diagnoses.create'), validate(clinicalValidator.diagnosisCreate), clinicalController.diagnoses.create);
router.put('/diagnoses/:id', requirePermission('diagnoses.update'), validate(idParams, 'params'), clinicalController.diagnoses.update);
router.delete('/diagnoses/:id', requirePermission('diagnoses.delete'), validate(idParams, 'params'), clinicalController.diagnoses.remove);

// Prescriptions
router.get('/prescriptions', requirePermission('prescriptions.view'), clinicalController.prescriptions.list);
router.get('/prescriptions/:id', requirePermission('prescriptions.view'), validate(idParams, 'params'), clinicalController.prescriptions.get);
router.post('/prescriptions', requirePermission('prescriptions.create'), validate(clinicalValidator.prescriptionCreate), clinicalController.prescriptions.create);
router.put('/prescriptions/:id', requirePermission('prescriptions.update'), validate(idParams, 'params'), clinicalController.prescriptions.update);
router.patch('/prescriptions/:id/dispense', requirePermission('prescriptions.update'), validate(idParams, 'params'), clinicalController.dispensePrescription);
router.delete('/prescriptions/:id', requirePermission('prescriptions.delete'), validate(idParams, 'params'), clinicalController.prescriptions.remove);

// Vital signs
router.get('/vitals', requirePermission('vitals.view'), clinicalController.vitals.list);
router.get('/vitals/:id', requirePermission('vitals.view'), validate(idParams, 'params'), clinicalController.vitals.get);
router.post('/vitals', requirePermission('vitals.create'), validate(clinicalValidator.vitalCreate), clinicalController.vitals.create);
router.put('/vitals/:id', requirePermission('vitals.update'), validate(idParams, 'params'), validate(clinicalValidator.vitalUpdate), clinicalController.vitals.update);
router.delete('/vitals/:id', requirePermission('vitals.delete'), validate(idParams, 'params'), clinicalController.vitals.remove);

// Treatment plans
router.get('/treatment-plans', requirePermission('treatment_plans.view'), clinicalController.treatmentPlans.list);
router.get('/treatment-plans/:id', requirePermission('treatment_plans.view'), validate(idParams, 'params'), clinicalController.treatmentPlans.get);
router.post('/treatment-plans', requirePermission('treatment_plans.create'), validate(clinicalValidator.treatmentPlanCreate), clinicalController.treatmentPlans.create);
router.put('/treatment-plans/:id', requirePermission('treatment_plans.update'), validate(idParams, 'params'), clinicalController.treatmentPlans.update);
router.delete('/treatment-plans/:id', requirePermission('treatment_plans.delete'), validate(idParams, 'params'), clinicalController.treatmentPlans.remove);

module.exports = router;
