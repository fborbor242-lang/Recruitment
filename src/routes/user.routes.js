const router = require('express').Router();
const {
  getProfile,
  updateProfile,
  uploadCV,
  downloadCV,
  deleteCV,
  getSavedJobs,
  saveJob,
  removeSavedJob,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { handleCVUpload } = require('../middleware/upload');

// Job seeker profile routes
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, authorize('JOB_SEEKER'), updateProfile);
router.post('/cv', authenticate, authorize('JOB_SEEKER'), handleCVUpload, uploadCV);
router.get('/me/cv', authenticate, authorize('JOB_SEEKER'), downloadCV);
router.delete('/me/cv', authenticate, authorize('JOB_SEEKER'), deleteCV);
router.get('/:userId/cv', authenticate, authorize('EMPLOYER', 'ADMIN'), downloadCV);
router.get('/saved-jobs', authenticate, authorize('JOB_SEEKER'), getSavedJobs);
router.post('/saved-jobs/:jobId', authenticate, authorize('JOB_SEEKER'), saveJob);
router.delete('/saved-jobs/:jobId', authenticate, authorize('JOB_SEEKER'), removeSavedJob);

// Admin user management
router.get('/', authenticate, authorize('ADMIN'), getAllUsers);
router.patch('/:id/status', authenticate, authorize('ADMIN'), toggleUserStatus);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteUser);

module.exports = router;
