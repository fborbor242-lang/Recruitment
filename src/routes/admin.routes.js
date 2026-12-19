const router = require('express').Router();
const {
  getAuditLogs,
  updateAdminProfile,
  getSystemSettings,
  updateSystemSettings,
  listLocations,
  upsertLocation,
  listSubscriptionPlans,
  upsertSubscriptionPlan,
  listPayments,
  updatePaymentStatus,
  listAnnouncements,
  upsertAnnouncement,
  getPublicAnnouncements,
} = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/announcements/public', getPublicAnnouncements);
router.get('/audit-logs', authenticate, authorize('ADMIN'), getAuditLogs);
router.patch('/profile', authenticate, authorize('ADMIN'), updateAdminProfile);
router.get('/settings', authenticate, authorize('ADMIN'), getSystemSettings);
router.patch('/settings', authenticate, authorize('ADMIN'), updateSystemSettings);
router.get('/locations', authenticate, authorize('ADMIN'), listLocations);
router.post('/locations', authenticate, authorize('ADMIN'), upsertLocation);
router.patch('/locations/:id', authenticate, authorize('ADMIN'), upsertLocation);
router.get('/subscriptions', authenticate, authorize('ADMIN'), listSubscriptionPlans);
router.post('/subscriptions', authenticate, authorize('ADMIN'), upsertSubscriptionPlan);
router.patch('/subscriptions/:id', authenticate, authorize('ADMIN'), upsertSubscriptionPlan);
router.get('/payments', authenticate, authorize('ADMIN'), listPayments);
router.patch('/payments/:id/status', authenticate, authorize('ADMIN'), updatePaymentStatus);
router.get('/announcements', authenticate, authorize('ADMIN'), listAnnouncements);
router.post('/announcements', authenticate, authorize('ADMIN'), upsertAnnouncement);
router.patch('/announcements/:id', authenticate, authorize('ADMIN'), upsertAnnouncement);

module.exports = router;
