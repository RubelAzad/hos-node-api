const router = require('express').Router();
const departmentController = require('../controllers/department.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('departments.view'), departmentController.list);
router.get('/:id', requirePermission('departments.view'), validate(idParams, 'params'), departmentController.get);
router.post('/', requirePermission('departments.create'), validate(hospitalValidator.department), departmentController.create);
router.put('/:id', requirePermission('departments.update'), validate(idParams, 'params'), validate(hospitalValidator.department), departmentController.update);
router.delete('/:id', requirePermission('departments.delete'), validate(idParams, 'params'), departmentController.remove);

module.exports = router;
