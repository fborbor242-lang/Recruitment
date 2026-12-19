const router = require('express').Router();
const { body } = require('express-validator');
const {
  register,
  login,
  getMe,
  changePassword,
  updateAccountProfile,
  requestEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  verifyLoginOtp,
} = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match'),
    body('firstName').trim().notEmpty().withMessage('First name required'),
    body('lastName').trim().notEmpty().withMessage('Last name required'),
    body('role').optional().isIn(['EMPLOYER', 'JOB_SEEKER']).withMessage('Invalid role'),
  ],
  validate,
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  validate,
  login
);

router.post(
  '/login/verify-otp',
  [
    body('challengeId').isUUID().withMessage('Login challenge required'),
    body('code').isLength({ min: 8, max: 8 }).isNumeric().withMessage('Enter the 8-digit sign-in code'),
  ],
  validate,
  verifyLoginOtp
);

router.post(
  '/verify-email/request',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email required')],
  validate,
  requestEmailVerification
);
router.post(
  '/verify-email',
  [body('token').isString().notEmpty().withMessage('Verification token required')],
  validate,
  verifyEmail
);
router.post(
  '/password-reset/request',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email required')],
  validate,
  requestPasswordReset
);
router.post(
  '/password-reset',
  [
    body('token').isString().notEmpty().withMessage('Reset token required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  validate,
  resetPassword
);

// GET /api/auth/me
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, authorize('EMPLOYER'), updateAccountProfile);

// PATCH /api/auth/change-password
router.patch(
  '/change-password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  changePassword
);

module.exports = router;
