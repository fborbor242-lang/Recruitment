const prisma = require('../utils/prisma');

// GET /api/jobs (public)
const getJobs = async (req, res) => {
  try {
    const { search, keyword, institution, category, location, jobType, companyId, sortBy } = req.query;
    const isAdminRequest = req.user?.role === 'ADMIN';
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);
    const minSalary = req.query.minSalary === undefined ? undefined : Number(req.query.minSalary);
    const maxSalary = req.query.maxSalary === undefined ? undefined : Number(req.query.maxSalary);
    const remote = req.query.remote;

    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 50.' });
    }

    if ((minSalary !== undefined && (!Number.isFinite(minSalary) || minSalary < 0))
      || (maxSalary !== undefined && (!Number.isFinite(maxSalary) || maxSalary < 0))) {
      return res.status(400).json({ success: false, message: 'Salary filters must be non-negative numbers.' });
    }

    if (remote !== undefined && remote !== 'true' && remote !== 'false') {
      return res.status(400).json({ success: false, message: 'Remote filter must be true or false.' });
    }

    const validJobTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'REMOTE', 'FREELANCE', 'TEMPORARY', 'APPRENTICESHIP', 'VOLUNTEER'];
    if (jobType && !validJobTypes.includes(jobType)) {
      return res.status(400).json({ success: false, message: 'Invalid employment type.' });
    }

    const status = isAdminRequest ? req.query.status : 'APPROVED';
    const filters = [];
    if (!isAdminRequest) {
      filters.push({ OR: [{ deadline: null }, { deadline: { gte: new Date() } }] });
      filters.push({ company: { isVerified: true } });
    }

    const query = search || keyword;
    if (query) {
      filters.push({
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { requirements: { contains: query, mode: 'insensitive' } },
          { location: { contains: query, mode: 'insensitive' } },
        ],
      });
    }

    const where = {
      ...(status && { status }),
      ...(category && { category: { slug: category } }),
      ...(location && { location: { contains: location, mode: 'insensitive' } }),
      ...(jobType && { jobType }),
      ...(companyId && { companyId }),
      ...(institution && { company: { name: { contains: institution, mode: 'insensitive' } } }),
      ...(remote !== undefined && { isRemote: remote === 'true' }),
      ...(minSalary !== undefined && { salaryMax: { gte: minSalary } }),
      ...(maxSalary !== undefined && { salaryMin: { lte: maxSalary } }),
      ...(filters.length > 0 && { AND: filters }),
    };

    const sortOrders = {
      newest: { createdAt: 'desc' },
      oldest: { createdAt: 'asc' },
      'salary-low': { salaryMin: 'asc' },
      'salary-high': { salaryMin: 'desc' },
    };
    if (sortBy && !sortOrders[sortBy]) {
      return res.status(400).json({ success: false, message: 'Invalid sort order.' });
    }
    const orderBy = sortOrders[sortBy] || sortOrders.newest;
    const skip = (page - 1) * limit;

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        include: {
          company: { select: { id: true, name: true, logoUrl: true, location: true, industry: true } },
          category: { select: { id: true, name: true, slug: true } },
          _count: { select: { applications: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.job.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        jobs,
        pagination: {
          page,
          limit,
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

    const job = await prisma.job.findFirst({
      where: {
        id,
        status: 'APPROVED',
        OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
        company: { isVerified: true },
      },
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
