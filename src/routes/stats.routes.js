const router = require('express').Router();
const { getPublicStats, getLatestJobs, getPopularCategories, getFeaturedCompanies } = require('../controllers/stats.controller');

router.get('/', getPublicStats);
router.get('/latest-jobs', getLatestJobs);
router.get('/popular-categories', getPopularCategories);
router.get('/featured-companies', getFeaturedCompanies);

module.exports = router;
