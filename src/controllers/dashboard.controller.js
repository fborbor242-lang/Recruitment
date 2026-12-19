const prisma = require('../utils/prisma');

// GET /api/dashboard/seeker - Job seeker dashboard stats
const getSeekerDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = req.user.jobSeekerProfile;
    const now = new Date();
    const storedSkills = await prisma.seekerSkill.findMany({ where: { userId }, select: { name: true } });
    const skillTerms = [...new Set([
      ...(profile?.skills || '').split(',').map((skill) => skill.trim()),
      ...storedSkills.map((skill) => skill.name.trim()),
    ].filter(Boolean))].slice(0, 8);
    const recommendationMatches = [
      ...(profile?.location ? [{ location: { contains: profile.location, mode: 'insensitive' } }] : []),
      ...skillTerms.map((skill) => ({
        OR: [
          { title: { contains: skill, mode: 'insensitive' } },
          { description: { contains: skill, mode: 'insensitive' } },
          { requirements: { contains: skill, mode: 'insensitive' } },
        ],
      })),
    ];
    const profileCompletionItems = [
      Boolean(profile?.headline?.trim()),
      Boolean(profile?.bio?.trim()),
      Boolean(profile?.phone?.trim()),
      Boolean(profile?.location?.trim()),
      Boolean(profile?.skills?.trim()),
      Boolean(profile?.cvUrl),
    ];

    const [
      totalApplications,
      pendingApplications,
      shortlistedApplications,
      rejectedApplications,
      hiredApplications,
      savedJobs,
      totalJobsViewed,
      upcomingInterviewCount,
      unreadNotifications,
      educationCount,
      experienceCount,
      certificationCount,
      skillCount,
      recentApplications,
      recommendedJobs,
      recentJobs,
      upcomingInterviews,
      recentNotifications,
    ] = await Promise.all([
      prisma.application.count({ where: { userId } }),
      prisma.application.count({ where: { userId, status: { in: ['PENDING', 'REVIEWED'] } } }),
      prisma.application.count({ where: { userId, status: 'SHORTLISTED' } }),
      prisma.application.count({ where: { userId, status: 'REJECTED' } }),
      prisma.application.count({ where: { userId, status: 'HIRED' } }),
      prisma.savedJob.count({ where: { userId } }),
      prisma.jobView.aggregate({ where: { userId }, _sum: { viewCount: true } }),
      prisma.interview.count({ where: { application: { userId }, status: 'SCHEDULED', scheduledAt: { gte: now } } }),
      prisma.notification.count({ where: { userId, readAt: null } }),
      prisma.educationRecord.count({ where: { userId } }),
      prisma.workExperience.count({ where: { userId } }),
      prisma.certification.count({ where: { userId } }),
      prisma.seekerSkill.count({ where: { userId } }),
      prisma.application.findMany({
        where: { userId },
        select: {
          id: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          job: {
            select: {
              id: true,
              title: true,
              company: { select: { name: true, logoUrl: true } },
              category: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.job.findMany({
        where: {
          status: 'APPROVED',
          OR: [{ deadline: null }, { deadline: { gte: now } }],
          company: { isVerified: true, status: 'VERIFIED' },
          ...(recommendationMatches.length > 0 && { AND: [{ OR: recommendationMatches }] }),
        },
        include: {
          company: { select: { id: true, name: true, logoUrl: true, location: true } },
          category: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      prisma.job.findMany({
        where: {
          status: 'APPROVED',
          OR: [{ deadline: null }, { deadline: { gte: now } }],
          company: { isVerified: true, status: 'VERIFIED' },
        },
        include: {
          company: { select: { id: true, name: true, logoUrl: true, location: true } },
          category: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      prisma.interview.findMany({
        where: { application: { userId }, status: 'SCHEDULED', scheduledAt: { gte: now } },
        select: {
          id: true,
          scheduledAt: true,
          location: true,
          meetingUrl: true,
          application: {
            select: { job: { select: { title: true, company: { select: { name: true } } } } },
          },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 3,
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);
    profileCompletionItems.push(
      educationCount > 0,
      experienceCount > 0,
      certificationCount > 0,
      skillCount > 0,
    );
    const profileCompletion = Math.round(
      (profileCompletionItems.filter(Boolean).length / profileCompletionItems.length) * 100
    );

    return res.json({
      success: true,
      data: {
        stats: {
          totalApplications,
          pendingApplications,
          shortlistedApplications,
          rejectedApplications,
          hiredApplications,
          savedJobs,
          totalJobsViewed: totalJobsViewed._sum.viewCount || 0,
          upcomingInterviews: upcomingInterviewCount,
          unreadNotifications,
          profileCompletion,
          profileComplete: profileCompletion === 100,
        },
        recentApplications,
        recommendedJobs,
        recentJobs,
        upcomingInterviews,
        recentNotifications,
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
          stats: { totalJobs: 0, activeJobs: 0, draftJobs: 0, pendingJobs: 0, closedJobs: 0, expiredJobs: 0, totalApplications: 0, pendingReview: 0, shortlistedCount: 0, scheduledInterviews: 0, hiredCount: 0, totalViews: 0, unreadNotifications: 0 },
          recentJobs: [],
          recentApplications: [],
        },
      });
    }

    const companyId = req.user.company.id;
    const now = new Date();

    const [
      totalJobs,
      activeJobs,
      draftJobs,
      pendingJobs,
      closedJobs,
      expiredJobs,
      totalApplications,
      pendingReview,
      shortlistedCount,
      scheduledInterviews,
      hiredCount,
      totalViews,
      unreadNotifications,
      recentJobs,
      recentApplications,
    ] = await Promise.all([
      prisma.job.count({ where: { companyId } }),
      prisma.job.count({ where: { companyId, status: 'APPROVED', OR: [{ deadline: null }, { deadline: { gte: now } }] } }),
      prisma.job.count({ where: { companyId, status: 'DRAFT' } }),
      prisma.job.count({ where: { companyId, status: 'PENDING' } }),
      prisma.job.count({ where: { companyId, status: 'CLOSED' } }),
      prisma.job.count({ where: { companyId, status: 'APPROVED', deadline: { lt: now } } }),
      prisma.application.count({ where: { job: { companyId } } }),
      prisma.application.count({ where: { job: { companyId }, status: { in: ['PENDING', 'REVIEWED'] } } }),
      prisma.application.count({ where: { job: { companyId }, status: 'SHORTLISTED' } }),
      prisma.interview.count({ where: { application: { job: { companyId } }, status: 'SCHEDULED', scheduledAt: { gte: now } } }),
      prisma.application.count({ where: { job: { companyId }, status: 'HIRED' } }),
      prisma.job.aggregate({ where: { companyId }, _sum: { viewCount: true } }),
      prisma.notification.count({ where: { userId: req.user.id, readAt: null } }),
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
        stats: {
          totalJobs, activeJobs, draftJobs, pendingJobs, closedJobs, expiredJobs,
          totalApplications, pendingReview, shortlistedCount, scheduledInterviews,
          hiredCount, totalViews: totalViews._sum.viewCount || 0, unreadNotifications,
        },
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
    const now = new Date();
    const monthCount = Number(req.query.months || 6);
    if (!Number.isInteger(monthCount) || monthCount < 1 || monthCount > 24) {
      return res.status(400).json({ success: false, message: 'Trend period must be between 1 and 24 months.' });
    }
    const activeJobWhere = {
      status: 'APPROVED',
      AND: [
        { OR: [{ deadline: null }, { deadline: { gte: now } }] },
        { company: { isVerified: true, status: 'VERIFIED' } },
      ],
    };
    const [
      totalUsers,
      totalSeekers,
      activeSeekers,
      inactiveSeekers,
      totalJobs,
      pendingJobs,
      approvedJobs,
      activeJobs,
      expiredJobs,
      closedJobs,
      archivedJobs,
      totalApplications,
      totalCompanies,
      verifiedCompanies,
      pendingCompanies,
      rejectedCompanies,
      suspendedCompanies,
      totalCategories,
      recentJobs,
      recentUsers,
      recentCompanies,
      recentApplications,
      popularCategories,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'JOB_SEEKER' } }),
      prisma.user.count({ where: { role: 'JOB_SEEKER', isActive: true } }),
      prisma.user.count({ where: { role: 'JOB_SEEKER', isActive: false } }),
      prisma.job.count(),
      prisma.job.count({ where: { status: 'PENDING' } }),
      prisma.job.count({ where: { status: 'APPROVED' } }),
      prisma.job.count({ where: activeJobWhere }),
      prisma.job.count({ where: { status: 'APPROVED', deadline: { lt: now } } }),
      prisma.job.count({ where: { status: 'CLOSED' } }),
      prisma.job.count({ where: { status: 'ARCHIVED' } }),
      prisma.application.count(),
      prisma.company.count(),
      prisma.company.count({ where: { status: 'VERIFIED' } }),
      prisma.company.count({ where: { status: { in: ['PENDING_VERIFICATION', 'UNDER_REVIEW'] } } }),
      prisma.company.count({ where: { status: 'REJECTED' } }),
      prisma.company.count({ where: { status: 'SUSPENDED' } }),
      prisma.jobCategory.count(),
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
      prisma.company.findMany({
        select: {
          id: true, name: true, location: true, status: true, createdAt: true,
          user: { select: { email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.application.findMany({
        select: {
          id: true, status: true, createdAt: true,
          user: { select: { firstName: true, lastName: true, email: true } },
          job: { select: { title: true, company: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.jobCategory.findMany({
        where: { isActive: true },
        select: {
          id: true, name: true, slug: true,
          _count: { select: { jobs: { where: activeJobWhere } } },
        },
      }),
      prisma.auditLog.findMany({
        select: {
          id: true, action: true, entityType: true, entityId: true, reason: true, createdAt: true,
          admin: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    const trends = await Promise.all(Array.from({ length: monthCount }, async (_, index) => {
      const start = new Date(now.getFullYear(), now.getMonth() - monthCount + 1 + index, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - monthCount + 2 + index, 1);
      const createdAt = { gte: start, lt: end };
      const [institutions, jobSeekers, vacancies, applications] = await Promise.all([
        prisma.company.count({ where: { createdAt } }),
        prisma.user.count({ where: { role: 'JOB_SEEKER', createdAt } }),
        prisma.job.count({ where: { createdAt } }),
        prisma.application.count({ where: { createdAt } }),
      ]);
      return {
        month: start.toLocaleString('en', { month: 'short', year: '2-digit' }),
        institutions,
        jobSeekers,
        vacancies,
        applications,
      };
    }));

    return res.json({
      success: true,
      data: {
        stats: {
          totalUsers, totalSeekers, activeSeekers, inactiveSeekers,
          totalJobs, pendingJobs, approvedJobs, activeJobs, expiredJobs, closedJobs, archivedJobs,
          totalApplications, totalCompanies, verifiedCompanies, pendingCompanies,
          rejectedCompanies, suspendedCompanies, totalCategories,
        },
        recentJobs,
        recentUsers,
        recentCompanies,
        recentApplications,
        popularCategories: popularCategories
          .sort((a, b) => b._count.jobs - a._count.jobs)
          .slice(0, 6),
        recentAuditLogs,
        trends,
      },
    });
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

module.exports = { getSeekerDashboard, getEmployerDashboard, getAdminDashboard };
