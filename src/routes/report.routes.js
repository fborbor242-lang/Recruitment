const router = require('express').Router();
const { createJobReport, getAdminReports, updateReportStatus } = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, authorize('JOB_SEEKER'), createJobReport);
router.get('/admin', authenticate, authorize('ADMIN'), getAdminReports);
router.patch('/:id/status', authenticate, authorize('ADMIN'), updateReportStatus);

module.exports = router;
