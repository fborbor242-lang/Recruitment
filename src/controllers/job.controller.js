const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');
const { notifyMatchingJobAlerts } = require('../utils/seeker-notifications');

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
    const featured = req.query.featured;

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
    if (featured !== undefined && (!isAdminRequest || !['true', 'false'].includes(featured))) {
      return res.status(400).json({ success: false, message: 'Invalid featured vacancy filter.' });
    }

    const validJobTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'REMOTE', 'FREELANCE', 'TEMPORARY', 'APPRENTICESHIP', 'VOLUNTEER'];
    if (jobType && !validJobTypes.includes(jobType)) {
      return res.status(400).json({ success: false, message: 'Invalid employment type.' });
    }

    const status = isAdminRequest ? req.query.status : 'APPROVED';
    const validStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED', 'ARCHIVED'];
    if (isAdminRequest && status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid job status filter.' });
    }
    const filters = [];
    if (!isAdminRequest) {
      filters.push({ OR: [{ deadline: null }, { deadline: { gte: new Date() } }] });
      filters.push({ company: { isVerified: true, status: 'VERIFIED' } });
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
      ...(featured !== undefined && { isFeatured: featured === 'true' }),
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
        company: { isVerified: true, status: 'VERIFIED' },
      },
      include: {
        company: { select: { id: true, name: true, logoUrl: true, location: true, industry: true, website: true, description: true, isVerified: true } },
        category: true,
        _count: { select: { applications: true } },
      },
    });

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Increment view count
    await prisma.$transaction(async (tx) => {
      await tx.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });
      if (req.user?.role === 'JOB_SEEKER') {
        await tx.jobView.upsert({
          where: { userId_jobId: { userId: req.user.id, jobId: id } },
          update: { viewCount: { increment: 1 }, lastViewedAt: new Date() },
          create: { userId: req.user.id, jobId: id },
        });
      }
    });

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
    if (!req.user.company.isVerified || req.user.company.status !== 'VERIFIED') {
      return res.status(403).json({ success: false, message: 'Your institution must be verified before posting vacancies.' });
    }
    const moderationSetting = await prisma.systemSetting.findUnique({ where: { key: 'VACANCY_MODERATION_ENABLED' } });
    const jobStatus = moderationSetting?.value === 'false' ? 'APPROVED' : 'PENDING';

    const job = await prisma.$transaction(async (tx) => {
      const created = await tx.job.create({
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
          status: jobStatus,
        },
        include: { company: true, category: true },
      });
      if (jobStatus === 'APPROVED') await notifyMatchingJobAlerts(tx, created.id);
      return created;
    });

    return res.status(201).json({
      success: true,
      message: jobStatus === 'PENDING' ? 'Vacancy submitted for administrative approval.' : 'Vacancy published successfully.',
      data: { job },
    });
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
    if (!job.company.isVerified || job.company.status !== 'VERIFIED') {
      return res.status(403).json({ success: false, message: 'Your institution must be verified before editing or publishing vacancies.' });
    }

    const { title, description, requirements, benefits, location, jobType, salaryMin, salaryMax, currency, deadline, categoryId, isRemote } = req.body;
    const moderationSetting = await prisma.systemSetting.findUnique({ where: { key: 'VACANCY_MODERATION_ENABLED' } });
    const jobStatus = moderationSetting?.value === 'false' ? 'APPROVED' : 'PENDING';

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.job.update({
        where: { id },
        data: {
          title, description, requirements, benefits, location, jobType,
          salaryMin: salaryMin ? parseFloat(salaryMin) : null,
          salaryMax: salaryMax ? parseFloat(salaryMax) : null,
          currency, isRemote,
          deadline: deadline ? new Date(deadline) : null,
          categoryId,
          status: jobStatus,
        },
        include: { company: true, category: true },
      });
      if (jobStatus === 'APPROVED') await notifyMatchingJobAlerts(tx, id);
      return saved;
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

    if (req.user.role === 'ADMIN') {
      const archived = await prisma.$transaction(async (tx) => {
        const updated = await tx.job.update({
          where: { id },
          data: { status: 'ARCHIVED', isFeatured: false, featuredUntil: null },
        });
        await writeAudit(tx, req, {
          action: 'JOB_ARCHIVED',
          entityType: 'JOB',
          entityId: id,
          reason: 'Archived through the administrative remove action.',
          previousData: { status: job.status },
          newData: { status: updated.status },
        });
        return updated;
      });
      return res.json({ success: true, message: 'Vacancy archived; applications and history were preserved.', data: { job: archived } });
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
    const { status, reason } = req.body;

    const allowed = ['APPROVED', 'REJECTED', 'PENDING', 'CLOSED', 'ARCHIVED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }
    if (status === 'REJECTED' && !String(reason || '').trim()) {
      return res.status(400).json({ success: false, message: 'A reason is required to reject a vacancy.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.job.findUnique({
        where: { id },
        include: { company: { select: { id: true, isVerified: true, status: true } } },
      });
      if (!current) return { error: 'NOT_FOUND' };
      if (status === 'APPROVED' && (!current.company.isVerified
        || current.company.status !== 'VERIFIED'
        || (current.deadline && current.deadline < new Date()))) {
        return { error: 'INELIGIBLE' };
      }

      const job = await tx.job.update({
        where: { id },
        data: {
          status,
          moderationReason: status === 'REJECTED' ? String(reason).trim() : null,
          ...(status !== 'APPROVED' && { isFeatured: false, featuredUntil: null }),
        },
        include: { company: true },
      });
      if (status === 'APPROVED') await notifyMatchingJobAlerts(tx, id);
      await writeAudit(tx, req, {
        action: `JOB_${status}`,
        entityType: 'JOB',
        entityId: id,
        reason: reason || null,
        previousData: { status: current.status, isFeatured: current.isFeatured },
        newData: { status: job.status, isFeatured: job.isFeatured },
      });
      return { job };
    });

    if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Job not found.' });
    if (result.error === 'INELIGIBLE') {
      return res.status(400).json({ success: false, message: 'Only unexpired vacancies from verified institutions can be approved.' });
    }
    return res.json({ success: true, message: `Job ${status.toLowerCase()} successfully.`, data: { job: result.job } });
  } catch (error) {
    console.error('Update job status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update job status.' });
  }
};

const updateJobFeatured = async (req, res) => {
  const { id } = req.params;
  const { isFeatured, featuredUntil } = req.body;

  if (typeof isFeatured !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Featured status must be true or false.' });
  }

  let expiration = null;
  if (isFeatured) {
    expiration = featuredUntil ? new Date(featuredUntil) : null;
    if (expiration && (!Number.isFinite(expiration.getTime()) || expiration <= new Date())) {
      return res.status(400).json({ success: false, message: 'Featured expiration must be a future date.' });
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.job.findUnique({
        where: { id },
        include: { company: { select: { isVerified: true, status: true } } },
      });
      if (!current) return { error: 'NOT_FOUND' };
      if (isFeatured && (current.status !== 'APPROVED'
        || (current.deadline && current.deadline < new Date())
        || !current.company.isVerified
        || current.company.status !== 'VERIFIED')) {
        return { error: 'INELIGIBLE' };
      }

      const job = await tx.job.update({
        where: { id },
        data: { isFeatured, featuredUntil: expiration },
        select: { id: true, title: true, isFeatured: true, featuredUntil: true },
      });
      await writeAudit(tx, req, {
        action: isFeatured ? 'JOB_FEATURED' : 'JOB_UNFEATURED',
        entityType: 'JOB',
        entityId: id,
        previousData: { isFeatured: current.isFeatured, featuredUntil: current.featuredUntil },
        newData: { isFeatured: job.isFeatured, featuredUntil: job.featuredUntil },
      });
      return { job };
    });

    if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Job not found.' });
    if (result.error === 'INELIGIBLE') {
      return res.status(400).json({ success: false, message: 'Only active, approved vacancies from verified institutions can be featured.' });
    }
    return res.json({ success: true, data: { job: result.job } });
  } catch (error) {
    console.error('Update featured vacancy error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update featured vacancy.' });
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

module.exports = { getJobs, getJobById, createJob, updateJob, deleteJob, updateJobStatus, updateJobFeatured, getMyJobs };
