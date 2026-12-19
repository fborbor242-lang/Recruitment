const router = require('express').Router();
const {
  getEmployerReports,
  getEmployerSubscriptions,
  requestEmployerSubscription,
  getEmployerSettings,
  updateEmployerSettings,
} = require('../controllers/employer.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('EMPLOYER'));
router.get('/reports', getEmployerReports);
router.get('/subscriptions', getEmployerSubscriptions);
router.post('/subscriptions', requestEmployerSubscription);
router.get('/settings', getEmployerSettings);
router.patch('/settings', updateEmployerSettings);

module.exports = router;
