const router = require('express').Router();
const {
  getCompanies,
  getCompanyById,
  updateMyCompany,
  updateCompanyVerification,
  getMyVerificationDocuments,
  uploadVerificationDocument,
  deleteVerificationDocument,
  submitVerification,
  downloadVerificationDocument,
  uploadCompanyLogo,
  getCompanyLogo,
} = require('../controllers/company.controller');
const { authenticate, authorize, optionalAuthenticate } = require('../middleware/auth');
const { handleVerificationUpload, handleLogoUpload } = require('../middleware/upload');

router.get('/admin', authenticate, authorize('ADMIN'), getCompanies);
router.patch('/admin/:id/verification', authenticate, authorize('ADMIN'), updateCompanyVerification);
router.get('/admin/verification-documents/:id/download', authenticate, authorize('ADMIN'), downloadVerificationDocument);
router.get('/my/verification-documents', authenticate, authorize('EMPLOYER'), getMyVerificationDocuments);
router.post('/my/verification-documents', authenticate, authorize('EMPLOYER'), handleVerificationUpload, uploadVerificationDocument);
router.get('/my/verification-documents/:id/download', authenticate, authorize('EMPLOYER'), downloadVerificationDocument);
router.delete('/my/verification-documents/:id', authenticate, authorize('EMPLOYER'), deleteVerificationDocument);
router.post('/my/verification-submit', authenticate, authorize('EMPLOYER'), submitVerification);
router.post('/my/logo', authenticate, authorize('EMPLOYER'), handleLogoUpload, uploadCompanyLogo);
router.get('/:id/logo', optionalAuthenticate, getCompanyLogo);
router.get('/', getCompanies);
router.get('/:id', getCompanyById);
router.put('/my', authenticate, authorize('EMPLOYER'), updateMyCompany);

module.exports = router;
