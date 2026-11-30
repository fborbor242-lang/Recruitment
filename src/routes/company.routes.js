const router = require('express').Router();
const { getCompanies, getCompanyById, updateMyCompany } = require('../controllers/company.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', getCompanies);
router.get('/:id', getCompanyById);
router.put('/my', authenticate, authorize('EMPLOYER'), updateMyCompany);

module.exports = router;
