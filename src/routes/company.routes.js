const router = require('express').Router();
const { getCompanies, getCompanyById, updateMyCompany, updateCompanyVerification } = require('../controllers/company.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/admin', authenticate, authorize('ADMIN'), getCompanies);
router.patch('/admin/:id/verification', authenticate, authorize('ADMIN'), updateCompanyVerification);
router.get('/', getCompanies);
router.get('/:id', getCompanyById);
router.put('/my', authenticate, authorize('EMPLOYER'), updateMyCompany);

module.exports = router;
