const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validation.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const authValidator = require('../validators/auth.validator');

router.post('/login', authLimiter, validate(authValidator.login), authController.login);
router.post('/refresh', authLimiter, validate(authValidator.refresh), authController.refresh);
router.post('/logout', authenticate, validate(authValidator.logout), authController.logout);
router.get('/me', authenticate, authController.me);
router.post('/change-password', authenticate, validate(authValidator.changePassword), authController.changePassword);

module.exports = router;
