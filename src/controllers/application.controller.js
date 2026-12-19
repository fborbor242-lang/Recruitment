const prisma = require('../utils/prisma');
const path = require('path');

// POST /api/applications (job seeker)
const applyForJob = async (req, res) => {
  try {
    const { jobId, coverLetter } = req.body;

    // Check job exists and is approved
    const job = await prisma.job.findUnique({ where: { id: jobId }, include: { company: true } });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (job.status !== 'APPROVED') {
      return res.status(400).json({ success: false, message: 'This job is not currently accepting applications.' });
    }
    if (!job.company.isVerified || job.company.status !== 'VERIFIED') {
      return res.status(400).json({ success: false, message: 'This institution is not currently approved to receive applications.' });
    }

    // Check deadline
    if (job.deadline && new Date() > job.deadline) {
      return res.status(400).json({ success: false, message: 'Application deadline has passed.' });
    }

    // Check duplicate
    const existing = await prisma.application.findUnique({
      where: { jobId_userId: { jobId, userId: req.user.id } },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already applied for this job.' });
    }

    const application = await prisma.application.create({
      data: { jobId, userId: req.user.id, coverLetter },
      include: {
        job: { include: { company: { select: { name: true } }, category: true } },
      },
    });

    return res.status(201).json({ success: true, message: 'Application submitted successfully!', data: { application } });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'You have already applied for this job.' });
    }
    console.error('Apply error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit application.' });
  }
};

// GET /api/applications/my (job seeker)
const getMyApplications = async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        jobId: true,
        coverLetter: true,
        status: true,
        withdrawnAt: true,
        createdAt: true,
        updatedAt: true,
        job: {
          select: {
            id: true,
            title: true,
            location: true,
            jobType: true,
            deadline: true,
            company: { select: { name: true, logoUrl: true, location: true } },
            category: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: { applications } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch applications.' });
  }
};

// PATCH /api/applications/:id/withdraw (job seeker)
const withdrawApplication = async (req, res) => {
  try {
    const result = await prisma.application.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
        status: { in: ['PENDING', 'REVIEWED'] },
      },
      data: { status: 'WITHDRAWN', withdrawnAt: new Date() },
    });

    if (!result.count) {
      const application = await prisma.application.findFirst({
        where: { id: req.params.id, userId: req.user.id },
        select: { id: true, status: true },
      });
      if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });
      return res.status(409).json({
        success: false,
        message: 'This application can no longer be withdrawn.',
      });
    }

    const application = await prisma.application.findUnique({
      where: { id: req.params.id },
      select: { id: true, status: true, withdrawnAt: true },
    });
    return res.json({
      success: true,
      message: 'Application withdrawn.',
      data: { application },
    });
  } catch (error) {
    console.error('Withdraw application error:', error);
    return res.status(500).json({ success: false, message: 'Failed to withdraw application.' });
  }
};

// GET /api/applications/job/:jobId (employer)
const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;

    // Verify this employer owns the job
    const job = await prisma.job.findUnique({ where: { id: jobId }, include: { company: true } });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (req.user.role !== 'ADMIN' && job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const userSelect = req.user.role === 'ADMIN'
      ? { id: true, firstName: true, lastName: true, email: true }
      : {
        id: true, firstName: true, lastName: true, email: true,
        jobSeekerProfile: {
          select: { headline: true, phone: true, location: true, skills: true, experience: true, cvUrl: true, cvFileName: true },
        },
      };

    const applications = await prisma.application.findMany({
      where: { jobId },
      select: { id: true, status: true, createdAt: true, user: { select: userSelect } },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: { applications } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch applications.' });
  }
};

// GET /api/applications/admin (read-only Super Admin monitoring)
const getAdminApplications = async (req, res) => {
  try {
    const { status, search, companyId, jobId } = req.query;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const validStatuses = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED'];
    const from = req.query.from ? new Date(req.query.from) : null;
    const to = req.query.to ? new Date(req.query.to) : null;
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to)) to.setUTCHours(23, 59, 59, 999);

    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 50.' });
    }
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid application status filter.' });
    }
    if ((from && !Number.isFinite(from.getTime())) || (to && !Number.isFinite(to.getTime()))) {
      return res.status(400).json({ success: false, message: 'Invalid application date range.' });
    }

    const where = {
      ...(status && { status }),
      ...(jobId && { jobId }),
      ...(companyId && { job: { companyId } }),
      ...((from || to) && {
        createdAt: {
          ...(from && { gte: from }),
          ...(to && { lte: to }),
        },
      }),
      ...(search && {
        OR: [
          { user: { firstName: { contains: search, mode: 'insensitive' } } },
          { user: { lastName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
          { job: { title: { contains: search, mode: 'insensitive' } } },
          { job: { company: { name: { contains: search, mode: 'insensitive' } } } },
        ],
      }),
    };
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        select: {
          id: true,
          status: true,
          createdAt: true,
          job: { select: { id: true, title: true, company: { select: { id: true, name: true } } } },
          user: { select: { firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.application.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        applications,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get administrative applications error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch application activity.' });
  }
};

// PATCH /api/applications/:id/status (employer or admin)
const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const allowed = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const application = await prisma.application.findUnique({
      where: { id },
      include: { job: { include: { company: true } } },
    });

    if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });

    if (application.job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const updated = await prisma.application.update({
      where: { id },
      data: { status, notes },
    });

    return res.json({ success: true, message: 'Application status updated.', data: { application: updated } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getJobApplications,
  getAdminApplications,
  updateApplicationStatus,
};
