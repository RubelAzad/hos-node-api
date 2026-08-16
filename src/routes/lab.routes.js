const router = require('express').Router();
const labController = require('../controllers/lab.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const labValidator = require('../validators/lab.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

// Categories
router.get('/categories', requirePermission('lab_categories.view'), labController.categoryCrud.list);
router.get('/categories/:id', requirePermission('lab_categories.view'), validate(idParams, 'params'), labController.categoryCrud.get);
router.post('/categories', requirePermission('lab_categories.create'), validate(labValidator.category), labController.categoryCrud.create);
router.put('/categories/:id', requirePermission('lab_categories.update'), validate(idParams, 'params'), validate(labValidator.category), labController.categoryCrud.update);
router.delete('/categories/:id', requirePermission('lab_categories.delete'), validate(idParams, 'params'), labController.categoryCrud.remove);

// Tests
router.get('/tests', requirePermission('lab_tests.view'), labController.testCrud.list);
router.get('/tests/:id', requirePermission('lab_tests.view'), validate(idParams, 'params'), labController.testCrud.get);
router.post('/tests', requirePermission('lab_tests.create'), validate(labValidator.test), labController.testCrud.create);
router.put('/tests/:id', requirePermission('lab_tests.update'), validate(idParams, 'params'), validate(labValidator.test), labController.testCrud.update);
router.delete('/tests/:id', requirePermission('lab_tests.delete'), validate(idParams, 'params'), labController.testCrud.remove);

// Orders
router.get('/orders', requirePermission('lab_orders.view'), labController.orderCrud.list);
router.get('/orders/:id', requirePermission('lab_orders.view'), validate(idParams, 'params'), labController.orderCrud.get);
router.post('/orders', requirePermission('lab_orders.create'), validate(labValidator.orderCreate), labController.orderCrud.create);
router.put('/orders/:id', requirePermission('lab_orders.update'), validate(idParams, 'params'), labController.orderCrud.update);
router.patch('/orders/:id/collect-sample', requirePermission('lab_orders.update'), validate(idParams, 'params'), labController.collectSample);
router.patch('/orders/:id/process', requirePermission('lab_orders.update'), validate(idParams, 'params'), labController.startProcessing);
router.patch('/orders/:id/complete', requirePermission('lab_orders.update'), validate(idParams, 'params'), labController.completeOrder);
router.delete('/orders/:id', requirePermission('lab_orders.update'), validate(idParams, 'params'), labController.orderCrud.remove);

// Reports
router.get('/reports', requirePermission('lab_reports.view'), labController.reportCrud.list);
router.get('/reports/:id', requirePermission('lab_reports.view'), validate(idParams, 'params'), labController.reportCrud.get);
router.post('/reports', requirePermission('lab_reports.create'), validate(labValidator.reportCreate), labController.reportCrud.create);
router.put('/reports/:id', requirePermission('lab_reports.update'), validate(idParams, 'params'), validate(labValidator.reportCreate), labController.reportCrud.update);
router.delete('/reports/:id', requirePermission('lab_reports.update'), validate(idParams, 'params'), labController.reportCrud.remove);

module.exports = router;
