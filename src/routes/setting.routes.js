const router = require('express').Router();
const settingController = require('../controllers/setting.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const Joi = require('joi');

const updateMany = Joi.object({
  settings: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().trim().required(),
        value: Joi.any().required(),
      })
    )
    .min(1)
    .required(),
});

router.use(authenticate);

router.get('/', requirePermission('settings.view'), settingController.list);
router.get('/:key', requirePermission('settings.view'), settingController.getByKey);
router.patch('/', requirePermission('settings.update'), validate(updateMany), settingController.updateMany);

module.exports = router;
