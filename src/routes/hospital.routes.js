const router = require('express').Router();
const { hospital, branch } = require('../controllers/hospital.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const hospitalValidator = require('../validators/hospital.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', requirePermission('hospitals.view'), hospital.list);
router.get('/:id', requirePermission('hospitals.view'), validate(idParams, 'params'), hospital.get);
router.post('/', requirePermission('hospitals.create'), validate(hospitalValidator.hospital), hospital.create);
router.put('/:id', requirePermission('hospitals.update'), validate(idParams, 'params'), validate(hospitalValidator.hospital), hospital.update);
router.delete('/:id', requirePermission('hospitals.delete'), validate(idParams, 'params'), hospital.remove);

router.get('/:id/branches', requirePermission('branches.view'), validate(idParams, 'params'), branch.list);
router.post('/:id/branches', requirePermission('branches.create'), validate(hospitalValidator.branch), (req, res, next) => {
  req.body.hospital = req.body.hospital || req.params.id;
  branch.create(req, res, next);
});

module.exports = router;
