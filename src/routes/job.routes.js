const router = require('express').Router();
const { getJobs, getJobById, createJob, updateJob, deleteJob, updateJobStatus, updateJobFeatured, getMyJobs } = require('../controllers/job.controller');
const { authenticate, authorize, optionalAuthenticate } = require('../middleware/auth');

// Public routes
router.get('/admin', authenticate, authorize('ADMIN'), getJobs);
router.patch('/admin/:id/featured', authenticate, authorize('ADMIN'), updateJobFeatured);
router.get('/', getJobs);
router.get('/employer/my-jobs', authenticate, authorize('EMPLOYER'), getMyJobs);
router.get('/:id', optionalAuthenticate, getJobById);

// Employer routes
router.post('/', authenticate, authorize('EMPLOYER'), createJob);
router.put('/:id', authenticate, authorize('EMPLOYER'), updateJob);
router.delete('/:id', authenticate, authorize('EMPLOYER', 'ADMIN'), deleteJob);

// Admin routes
router.patch('/:id/status', authenticate, authorize('ADMIN'), updateJobStatus);

module.exports = router;
