const prisma = require('../utils/prisma');

// GET /api/dashboard/seeker - Job seeker dashboard stats
const getSeekerDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalApplications,
      pendingApplications,
      shortlistedApplications,
      rejectedApplications,
      hiredApplications,
      recentApplications,
      profile,
    ] = await Promise.all([
      prisma.application.count({ where: { userId } }),
      prisma.application.count({ where: { userId, status: 'PENDING' } }),
      prisma.application.count({ where: { userId, status: 'SHORTLISTED' } }),
      prisma.application.count({ where: { userId, status: 'REJECTED' } }),
      prisma.application.count({ where: { userId, status: 'HIRED' } }),
      prisma.application.findMany({
        where: { userId },
        include: {
          job: { include: { company: { select: { name: true, logoUrl: true } }, category: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.jobSeekerProfile.findUnique({ where: { userId } }),
    ]);

    return res.json({
      success: true,
      data: {
        stats: {
          totalApplications,
          pendingApplications,
          shortlistedApplications,
          rejectedApplications,
          hiredApplications,
          profileComplete: !!(profile?.headline && profile?.skills && profile?.cvUrl),
        },
        recentApplications,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

// GET /api/dashboard/employer - Employer dashboard stats
const getEmployerDashboard = async (req, res) => {
  try {
    if (!req.user.company) {
      return res.json({
        success: true,
        data: {
          stats: { totalJobs: 0, activeJobs: 0, totalApplications: 0, pendingReview: 0, hiredCount: 0 },
          recentJobs: [],
          recentApplications: [],
        },
      });
    }

    const companyId = req.user.company.id;

    const [
      totalJobs,
      activeJobs,
      pendingJobs,
      totalApplications,
      pendingReview,
      hiredCount,
      recentJobs,
      recentApplications,
    ] = await Promise.all([
      prisma.job.count({ where: { companyId } }),
      prisma.job.count({ where: { companyId, status: 'APPROVED' } }),
      prisma.job.count({ where: { companyId, status: 'PENDING' } }),
      prisma.application.count({ where: { job: { companyId } } }),
      prisma.application.count({ where: { job: { companyId }, status: 'PENDING' } }),
      prisma.application.count({ where: { job: { companyId }, status: 'HIRED' } }),
      prisma.job.findMany({
        where: { companyId },
        include: { category: true, _count: { select: { applications: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.application.findMany({
        where: { job: { companyId } },
        include: {
          user: { select: { firstName: true, lastName: true, email: true, jobSeekerProfile: { select: { headline: true } } } },
          job: { select: { title: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    return res.json({
      success: true,
      data: {
        stats: { totalJobs, activeJobs, pendingJobs, totalApplications, pendingReview, hiredCount },
        recentJobs,
        recentApplications,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

// GET /api/dashboard/admin - Admin dashboard stats
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalEmployers,
      totalSeekers,
      totalJobs,
      pendingJobs,
      approvedJobs,
      totalApplications,
      totalCompanies,
      recentJobs,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'EMPLOYER' } }),
      prisma.user.count({ where: { role: 'JOB_SEEKER' } }),
      prisma.job.count(),
      prisma.job.count({ where: { status: 'PENDING' } }),
      prisma.job.count({ where: { status: 'APPROVED' } }),
      prisma.application.count(),
      prisma.company.count(),
      prisma.job.findMany({
        include: {
          company: { select: { name: true } },
          category: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.user.findMany({
        select: { id: true, firstName: true, lastName: true, email: true, role: true, createdAt: true, isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    return res.json({
      success: true,
      data: {
        stats: { totalUsers, totalEmployers, totalSeekers, totalJobs, pendingJobs, approvedJobs, totalApplications, totalCompanies },
        recentJobs,
        recentUsers,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

module.exports = { getSeekerDashboard, getEmployerDashboard, getAdminDashboard };
