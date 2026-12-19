const router = require('express').Router();
const { getPublicStats, getLatestJobs, getPopularCategories, getFeaturedCompanies, getJobsByLocation } = require('../controllers/stats.controller');

router.get('/', getPublicStats);
router.get('/latest-jobs', getLatestJobs);
router.get('/popular-categories', getPopularCategories);
router.get('/featured-companies', getFeaturedCompanies);
router.get('/jobs-by-location', getJobsByLocation);

module.exports = router;
