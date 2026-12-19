const router = require('express').Router();
const { applyForJob, getMyApplications, withdrawApplication, getJobApplications, getAdminApplications, updateApplicationStatus } = require('../controllers/application.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Job seeker routes
router.post('/', authenticate, authorize('JOB_SEEKER'), applyForJob);
router.get('/my', authenticate, authorize('JOB_SEEKER'), getMyApplications);
router.patch('/:id/withdraw', authenticate, authorize('JOB_SEEKER'), withdrawApplication);
router.get('/admin', authenticate, authorize('ADMIN'), getAdminApplications);

// Employer routes
router.get('/job/:jobId', authenticate, authorize('EMPLOYER', 'ADMIN'), getJobApplications);
router.patch('/:id/status', authenticate, authorize('EMPLOYER'), updateApplicationStatus);

module.exports = router;
