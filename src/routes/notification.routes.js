const router = require('express').Router();
const {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/seeker.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('EMPLOYER', 'JOB_SEEKER', 'ADMIN'));
router.get('/', getNotifications);
router.get('/unread-count', getUnreadNotificationCount);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationRead);

module.exports = router;
