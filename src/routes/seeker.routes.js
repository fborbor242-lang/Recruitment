const router = require('express').Router();
const {
  getRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  getJobAlerts,
  createJobAlert,
  updateJobAlert,
  deleteJobAlert,
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/seeker.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('JOB_SEEKER'));

router.get('/records/:type', getRecords);
router.post('/records/:type', createRecord);
router.put('/records/:type/:id', updateRecord);
router.delete('/records/:type/:id', deleteRecord);

router.get('/job-alerts', getJobAlerts);
router.post('/job-alerts', createJobAlert);
router.put('/job-alerts/:id', updateJobAlert);
router.delete('/job-alerts/:id', deleteJobAlert);

router.get('/notifications', getNotifications);
router.get('/notifications/unread-count', getUnreadNotificationCount);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
