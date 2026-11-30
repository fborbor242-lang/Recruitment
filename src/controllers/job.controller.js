const prisma = require('../utils/prisma');

// GET /api/jobs (public)
const getJobs = async (req, res) => {
  try {
    const {
      page = 1, limit = 10, search, category, location,
      jobType, status = 'APPROVED', companyId,
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      status,
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(category && { category: { slug: category } }),
      ...(location && { location: { contains: location, mode: 'insensitive' } }),
      ...(jobType && { jobType }),
      ...(companyId && { companyId }),
    };

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        include: {
          company: { select: { id: true, name: true, logoUrl: true, location: true, industry: true } },
          category: { select: { id: true, name: true, slug: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.job.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        jobs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch jobs.' });
  }
};

// GET /api/jobs/:id (public)
const getJobById = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, location: true, industry: true, website: true, description: true } },
        category: true,
        _count: { select: { applications: true } },
      },
    });

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Increment view count
    await prisma.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });

    return res.json({ success: true, data: { job } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch job.' });
  }
};

// POST /api/jobs (employer only)
const createJob = async (req, res) => {
  try {
    const { title, description, requirements, benefits, location, jobType, salaryMin, salaryMax, currency, deadline, categoryId, isRemote } = req.body;

    if (!req.user.company) {
      return res.status(400).json({ success: false, message: 'You must set up a company profile first.' });
    }

    const job = await prisma.job.create({
      data: {
        title,
        description,
        requirements,
        benefits,
        location,
        jobType: jobType || 'FULL_TIME',
        salaryMin: salaryMin ? parseFloat(salaryMin) : null,
        salaryMax: salaryMax ? parseFloat(salaryMax) : null,
        currency: currency || 'USD',
        deadline: deadline ? new Date(deadline) : null,
        categoryId,
        companyId: req.user.company.id,
        isRemote: isRemote || false,
        status: 'PENDING', // requires admin approval
      },
      include: { company: true, category: true },
    });

    return res.status(201).json({ success: true, message: 'Job posted successfully. Awaiting approval.', data: { job } });
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create job.' });
  }
};

// PUT /api/jobs/:id (employer)
const updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const job = await prisma.job.findUnique({ where: { id }, include: { company: true } });

    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this job.' });
    }

    const { title, description, requirements, benefits, location, jobType, salaryMin, salaryMax, currency, deadline, categoryId, isRemote } = req.body;

    const updated = await prisma.job.update({
      where: { id },
      data: {
        title, description, requirements, benefits, location, jobType,
        salaryMin: salaryMin ? parseFloat(salaryMin) : null,
        salaryMax: salaryMax ? parseFloat(salaryMax) : null,
        currency, isRemote,
        deadline: deadline ? new Date(deadline) : null,
        categoryId,
        status: 'PENDING', // re-submit for approval on edit
      },
      include: { company: true, category: true },
    });

    return res.json({ success: true, message: 'Job updated. Awaiting re-approval.', data: { job: updated } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update job.' });
  }
};

// DELETE /api/jobs/:id (employer or admin)
const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;
    const job = await prisma.job.findUnique({ where: { id }, include: { company: true } });

    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

    if (req.user.role !== 'ADMIN' && job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this job.' });
    }

    await prisma.job.delete({ where: { id } });

    return res.json({ success: true, message: 'Job deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete job.' });
  }
};

// PATCH /api/jobs/:id/status (admin only)
const updateJobStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowed = ['APPROVED', 'REJECTED', 'PENDING', 'CLOSED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const job = await prisma.job.update({
      where: { id },
      data: { status },
      include: { company: true },
    });

    return res.json({ success: true, message: `Job ${status.toLowerCase()} successfully.`, data: { job } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update job status.' });
  }
};

// GET /api/jobs/employer/my-jobs (employer)
const getMyJobs = async (req, res) => {
  try {
    if (!req.user.company) {
      return res.json({ success: true, data: { jobs: [] } });
    }

    const jobs = await prisma.job.findMany({
      where: { companyId: req.user.company.id },
      include: {
        category: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: { jobs } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch your jobs.' });
  }
};

module.exports = { getJobs, getJobById, createJob, updateJob, deleteJob, updateJobStatus, getMyJobs };
