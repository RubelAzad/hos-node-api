const router = require('express').Router();
const pharmacyController = require('../controllers/pharmacy.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const pharmacyValidator = require('../validators/pharmacy.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

// Medicines
router.get('/medicines', requirePermission('medicines.view'), pharmacyController.medicineCrud.list);
router.get('/medicines/:id', requirePermission('medicines.view'), validate(idParams, 'params'), pharmacyController.medicineCrud.get);
router.post('/medicines', requirePermission('medicines.create'), validate(pharmacyValidator.medicine), pharmacyController.medicineCrud.create);
router.put('/medicines/:id', requirePermission('medicines.update'), validate(idParams, 'params'), validate(pharmacyValidator.medicine), pharmacyController.medicineCrud.update);
router.patch('/medicines/:id/stock', requirePermission('stock.update'), validate(idParams, 'params'), validate(pharmacyValidator.adjustStock), pharmacyController.medicineCrud.adjustStock);
router.delete('/medicines/:id', requirePermission('medicines.delete'), validate(idParams, 'params'), pharmacyController.medicineCrud.remove);

// Categories
router.get('/categories', requirePermission('medicine_categories.view'), pharmacyController.categoryCrud.list);
router.get('/categories/:id', requirePermission('medicine_categories.view'), validate(idParams, 'params'), pharmacyController.categoryCrud.get);
router.post('/categories', requirePermission('medicine_categories.create'), validate(pharmacyValidator.category), pharmacyController.categoryCrud.create);
router.put('/categories/:id', requirePermission('medicine_categories.update'), validate(idParams, 'params'), validate(pharmacyValidator.category), pharmacyController.categoryCrud.update);
router.delete('/categories/:id', requirePermission('medicine_categories.delete'), validate(idParams, 'params'), pharmacyController.categoryCrud.remove);

// Suppliers
router.get('/suppliers', requirePermission('suppliers.view'), pharmacyController.supplierCrud.list);
router.get('/suppliers/:id', requirePermission('suppliers.view'), validate(idParams, 'params'), pharmacyController.supplierCrud.get);
router.post('/suppliers', requirePermission('suppliers.create'), validate(pharmacyValidator.supplier), pharmacyController.supplierCrud.create);
router.put('/suppliers/:id', requirePermission('suppliers.update'), validate(idParams, 'params'), validate(pharmacyValidator.supplier), pharmacyController.supplierCrud.update);
router.delete('/suppliers/:id', requirePermission('suppliers.delete'), validate(idParams, 'params'), pharmacyController.supplierCrud.remove);

// Purchases
router.get('/purchases', requirePermission('purchases.view'), pharmacyController.purchaseCrud.list);
router.get('/purchases/:id', requirePermission('purchases.view'), validate(idParams, 'params'), pharmacyController.purchaseCrud.get);
router.post('/purchases', requirePermission('purchases.create'), validate(pharmacyValidator.purchaseCreate), pharmacyController.purchaseCrud.create);
router.delete('/purchases/:id', requirePermission('purchases.update'), validate(idParams, 'params'), pharmacyController.purchaseCrud.remove);

// Sales
router.get('/sales', requirePermission('pharmacy_sales.view'), pharmacyController.saleCrud.list);
router.get('/sales/:id', requirePermission('pharmacy_sales.view'), validate(idParams, 'params'), pharmacyController.saleCrud.get);
router.post('/sales', requirePermission('pharmacy_sales.create'), validate(pharmacyValidator.saleCreate), pharmacyController.saleCrud.create);
router.post('/sales/:id/refund', requirePermission('pharmacy_sales.refund'), validate(idParams, 'params'), validate(pharmacyValidator.refund), pharmacyController.saleCrud.refund);

module.exports = router;
