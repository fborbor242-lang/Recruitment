const prisma = require('../utils/prisma');

// GET /api/stats - Public stats for homepage
const getPublicStats = async (req, res) => {
  try {
    const [totalJobs, totalCompanies, totalSeekers, totalCategories] = await Promise.all([
      prisma.job.count({ where: { status: 'APPROVED' } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: 'JOB_SEEKER' } }),
      prisma.jobCategory.count({ where: { isActive: true } }),
    ]);

    return res.json({
      success: true,
      data: { stats: { totalJobs, totalCompanies, totalSeekers, totalCategories } },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};

// GET /api/stats/latest-jobs - Latest approved jobs for homepage
const getLatestJobs = async (req, res) => {
  try {
    const jobs = await prisma.job.findMany({
      where: { status: 'APPROVED' },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, location: true } },
        category: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
    return res.json({ success: true, data: { jobs } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch latest jobs.' });
  }
};

// GET /api/stats/popular-categories
const getPopularCategories = async (req, res) => {
  try {
    const categories = await prisma.jobCategory.findMany({
      where: { isActive: true },
      include: { _count: { select: { jobs: { where: { status: 'APPROVED' } } } } },
      orderBy: { jobs: { _count: 'desc' } },
      take: 8,
    });
    return res.json({ success: true, data: { categories } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch categories.' });
  }
};

// GET /api/stats/featured-companies
const getFeaturedCompanies = async (req, res) => {
  try {
    const companies = await prisma.company.findMany({
      where: { isVerified: true },
      include: { _count: { select: { jobs: { where: { status: 'APPROVED' } } } } },
      take: 6,
      orderBy: { jobs: { _count: 'desc' } },
    });
    return res.json({ success: true, data: { companies } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch companies.' });
  }
};

module.exports = { getPublicStats, getLatestJobs, getPopularCategories, getFeaturedCompanies };
