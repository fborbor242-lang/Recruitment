const router = require('express').Router();
const { getProfile, updateProfile, uploadCV, getAllUsers, toggleUserStatus, deleteUser } = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { handleCVUpload } = require('../middleware/upload');

// Job seeker profile routes
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, authorize('JOB_SEEKER'), updateProfile);
router.post('/cv', authenticate, authorize('JOB_SEEKER'), handleCVUpload, uploadCV);

// Admin user management
router.get('/', authenticate, authorize('ADMIN'), getAllUsers);
router.patch('/:id/status', authenticate, authorize('ADMIN'), toggleUserStatus);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteUser);

module.exports = router;
