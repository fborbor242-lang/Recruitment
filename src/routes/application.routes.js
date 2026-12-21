const router = require('express').Router();
const {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  downloadApplicationDocument,
  getJobApplications,
  getEmployerApplications,
  getAdminApplications,
  updateApplicationStatus,
} = require('../controllers/application.controller');
const {
  getApplicationMessages,
  sendApplicationMessage,
  getMyInterviews,
  getEmployerInterviews,
  scheduleInterview,
  updateEmployerInterview,
  respondToInterview,
} = require('../controllers/communication.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { handleApplicationUpload } = require('../middleware/upload');

// Job seeker routes
router.post('/', authenticate, authorize('JOB_SEEKER'), handleApplicationUpload, applyForJob);
router.get('/my', authenticate, authorize('JOB_SEEKER'), getMyApplications);
router.patch('/:id/withdraw', authenticate, authorize('JOB_SEEKER'), withdrawApplication);
router.get('/:id/documents/:documentType', authenticate, authorize('JOB_SEEKER', 'EMPLOYER', 'ADMIN'), downloadApplicationDocument);
router.get('/interviews/my', authenticate, authorize('JOB_SEEKER'), getMyInterviews);
router.patch('/interviews/:id/response', authenticate, authorize('JOB_SEEKER'), respondToInterview);
router.get('/employer/interviews', authenticate, authorize('EMPLOYER'), getEmployerInterviews);
router.patch('/employer/interviews/:id', authenticate, authorize('EMPLOYER'), updateEmployerInterview);
router.get('/:id/messages', authenticate, authorize('EMPLOYER', 'JOB_SEEKER'), getApplicationMessages);
router.post('/:id/messages', authenticate, authorize('EMPLOYER', 'JOB_SEEKER'), sendApplicationMessage);
router.get('/admin', authenticate, authorize('ADMIN'), getAdminApplications);

// Employer routes
router.get('/employer/my', authenticate, authorize('EMPLOYER'), getEmployerApplications);
router.get('/job/:jobId', authenticate, authorize('EMPLOYER', 'ADMIN'), getJobApplications);
router.patch('/:id/status', authenticate, authorize('EMPLOYER'), updateApplicationStatus);
router.post('/:id/interviews', authenticate, authorize('EMPLOYER'), scheduleInterview);

module.exports = router;
