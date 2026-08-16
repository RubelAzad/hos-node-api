const router = require('express').Router();
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { validate } = require('../middleware/validation.middleware');
const notificationValidator = require('../validators/notification.validator');
const { idParams } = require('../validators/common.validator');

router.use(authenticate);

router.get('/', notificationController.myNotifications);
router.get('/unread-count', notificationController.unreadCount);
router.patch('/:id/read', validate(idParams, 'params'), notificationController.markRead);
router.patch('/read-all', notificationController.markAllRead);
router.post('/send', requirePermission('notifications.send'), validate(notificationValidator.send), notificationController.send);

module.exports = router;
