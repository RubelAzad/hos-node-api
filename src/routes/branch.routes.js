const router = require('express').Router();
const branchController = require('../controllers/hospital.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

const branch = branchController.branch;

router.use(authenticate);

router.get('/', requirePermission('branches.view'), branch.list);
router.get('/:id', requirePermission('branches.view'), validate(idParams, 'params'), branch.get);
router.post('/', requirePermission('branches.create'), validate(hospitalValidator.branch), branch.create);
router.put('/:id', requirePermission('branches.update'), validate(idParams, 'params'), validate(hospitalValidator.branch), branch.update);
router.delete('/:id', requirePermission('branches.delete'), validate(idParams, 'params'), branch.remove);

module.exports = router;
