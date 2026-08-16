const router = require('express').Router();
const billingController = require('../controllers/billing.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const billingValidator = require('../validators/billing.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

// Invoices
router.get('/invoices', requirePermission('billing.view'), billingController.invoiceCrud.list);
router.get('/invoices/:id', requirePermission('billing.view'), validate(idParams, 'params'), billingController.invoiceCrud.get);
router.post('/invoices', requirePermission('billing.create'), validate(billingValidator.invoiceCreate), billingController.invoiceCrud.create);
router.put('/invoices/:id', requirePermission('billing.update'), validate(idParams, 'params'), validate(billingValidator.invoiceUpdate), billingController.invoiceCrud.update);
router.post('/invoices/:id/issue', requirePermission('billing.create'), validate(idParams, 'params'), billingController.invoiceCrud.issue);
router.post('/invoices/:id/cancel', requirePermission('billing.update'), validate(idParams, 'params'), billingController.invoiceCrud.cancel);
router.delete('/invoices/:id', requirePermission('billing.delete'), validate(idParams, 'params'), billingController.invoiceCrud.remove);

// Payments
router.get('/payments', requirePermission('billing.view'), billingController.paymentCrud.list);
router.get('/payments/:id', requirePermission('billing.view'), validate(idParams, 'params'), billingController.paymentCrud.get);
router.post('/payments', requirePermission('billing.payment'), validate(billingValidator.paymentCreate), billingController.paymentCrud.create);
router.post('/payments/:id/refund', requirePermission('billing.refund'), validate(idParams, 'params'), validate(billingValidator.paymentRefund), billingController.paymentCrud.refund);
router.delete('/payments/:id', requirePermission('billing.delete'), validate(idParams, 'params'), billingController.paymentCrud.remove);

module.exports = router;
