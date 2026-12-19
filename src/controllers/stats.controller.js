const prisma = require('../utils/prisma');

const activeVacancyWhere = () => ({
  status: 'APPROVED',
  OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
  company: { isVerified: true, status: 'VERIFIED' },
});

// GET /api/stats - Public stats for homepage
const getPublicStats = async (req, res) => {
  try {
    const [totalJobs, totalCompanies, totalSeekers, totalCategories] = await Promise.all([
      prisma.job.count({ where: activeVacancyWhere() }),
      prisma.company.count({ where: { isVerified: true, status: 'VERIFIED' } }),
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
      where: activeVacancyWhere(),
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

const getFeaturedJobs = async (req, res) => {
  try {
    const now = new Date();
    const jobs = await prisma.job.findMany({
      where: {
        ...activeVacancyWhere(),
        isFeatured: true,
        AND: [{ OR: [{ featuredUntil: null }, { featuredUntil: { gte: now } }] }],
      },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, location: true } },
        category: { select: { name: true, slug: true } },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
    return res.json({ success: true, data: { jobs } });
  } catch (error) {
    console.error('Get featured vacancies error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch featured vacancies.' });
  }
};

// GET /api/stats/popular-categories
const getPopularCategories = async (req, res) => {
  try {
    const categories = await prisma.jobCategory.findMany({
      where: { isActive: true },
      include: { _count: { select: { jobs: { where: activeVacancyWhere() } } } },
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
      where: { isVerified: true, status: 'VERIFIED' },
      include: { _count: { select: { jobs: { where: activeVacancyWhere() } } } },
      take: 6,
      orderBy: { jobs: { _count: 'desc' } },
    });
    return res.json({ success: true, data: { companies } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch companies.' });
  }
};

const getJobsByLocation = async (req, res) => {
  try {
    const locations = await prisma.job.groupBy({
      by: ['location'],
      where: activeVacancyWhere(),
      _count: { _all: true },
      orderBy: [{ _count: { location: 'desc' } }, { location: 'asc' }],
      take: 8,
    });

    return res.json({
      success: true,
      data: {
        locations: locations.map(({ location, _count }) => ({
          location,
          jobs: _count._all,
        })),
      },
    });
  } catch (error) {
    console.error('Get jobs by location error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch job locations.' });
  }
};

module.exports = { getPublicStats, getLatestJobs, getFeaturedJobs, getPopularCategories, getFeaturedCompanies, getJobsByLocation };
