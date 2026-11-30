const router = require('express').Router();
const { getSeekerDashboard, getEmployerDashboard, getAdminDashboard } = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/seeker', authenticate, authorize('JOB_SEEKER'), getSeekerDashboard);
router.get('/employer', authenticate, authorize('EMPLOYER'), getEmployerDashboard);
router.get('/admin', authenticate, authorize('ADMIN'), getAdminDashboard);

module.exports = router;
