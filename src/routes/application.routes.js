const router = require('express').Router();
const { applyForJob, getMyApplications, getJobApplications, updateApplicationStatus } = require('../controllers/application.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Job seeker routes
router.post('/', authenticate, authorize('JOB_SEEKER'), applyForJob);
router.get('/my', authenticate, authorize('JOB_SEEKER'), getMyApplications);

// Employer routes
router.get('/job/:jobId', authenticate, authorize('EMPLOYER', 'ADMIN'), getJobApplications);
router.patch('/:id/status', authenticate, authorize('EMPLOYER', 'ADMIN'), updateApplicationStatus);

module.exports = router;
