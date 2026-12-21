const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');
const {
  notifyMatchingJobAlerts,
  notifyAdminsOfNewJob,
  notifyJobSeekersOfNewJob,
} = require('../utils/seeker-notifications');

const validScreeningQuestions = (questions) => {
  if (!Array.isArray(questions) || questions.length > 10) return false;
  const ids = new Set();
  return questions.every((question) => {
    if (!question || typeof question.id !== 'string' || !question.id.trim()
      || typeof question.text !== 'string' || !question.text.trim() || question.text.length > 500
      || typeof question.required !== 'boolean' || ids.has(question.id)) return false;
    ids.add(question.id);
    return true;
  });
};

const validateJobFields = (body, allowExpiredDeadline) => {
  const requiredText = ['title', 'description', 'location', 'categoryId'];
  if (requiredText.some((key) => typeof body[key] !== 'string' || !body[key].trim())) {
    return 'Title, description, location, and category are required.';
  }
  const optionalText = ['requirements', 'benefits', 'responsibilities', 'educationRequirements', 'experienceRequirements', 'skills', 'requiredDocuments', 'applicationInstructions'];
  if (optionalText.some((key) => body[key] !== undefined && body[key] !== null && typeof body[key] !== 'string')) {
    return 'Vacancy details must be text.';
  }
  if (optionalText.some((key) => typeof body[key] === 'string' && body[key].length > 10000)) {
    return 'Vacancy details must be 10,000 characters or fewer.';
  }
  if (body.title.length > 200 || body.description.length > 10000 || body.location.length > 200) {
    return 'Title, description, or location exceeds the maximum length.';
  }
  const positionCount = Number(body.positionCount ?? 1);
  if (!Number.isInteger(positionCount) || positionCount < 1 || positionCount > 10000) {
    return 'Number of positions must be a whole number between 1 and 10,000.';
  }
  const salaryMin = body.salaryMin === undefined || body.salaryMin === '' || body.salaryMin === null ? null : Number(body.salaryMin);
  const salaryMax = body.salaryMax === undefined || body.salaryMax === '' || body.salaryMax === null ? null : Number(body.salaryMax);
  if ((salaryMin !== null && (!Number.isFinite(salaryMin) || salaryMin < 0))
    || (salaryMax !== null && (!Number.isFinite(salaryMax) || salaryMax < 0))
    || (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin)) {
    return 'Enter valid non-negative salary ranges with the maximum at least the minimum.';
  }
  const validTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE'];
  if (body.jobType !== undefined && !validTypes.includes(body.jobType)) return 'Choose a valid employment type.';
  if (body.deadline) {
    const deadline = new Date(body.deadline);
    if (!Number.isFinite(deadline.getTime()) || (!allowExpiredDeadline && deadline <= new Date())) {
      return 'Choose a valid future application deadline.';
    }
  }
  if (body.currency !== undefined && (typeof body.currency !== 'string' || !/^[A-Z]{3}$/.test(body.currency))) {
    return 'Currency must be a three-letter currency code.';
  }
  if (body.isRemote !== undefined && typeof body.isRemote !== 'boolean') return 'Remote status must be true or false.';
  return null;
};

const checkVacancyCapacity = async (companyId) => {
  const subscriptionCount = await prisma.institutionSubscription.count({ where: { companyId } });
  if (!subscriptionCount) return null;
  const now = new Date();
  const subscription = await prisma.institutionSubscription.findFirst({
    where: { companyId, status: 'ACTIVE', expiresAt: { gte: now } },
    include: { plan: { select: { jobPostingLimit: true } } },
    orderBy: { expiresAt: 'desc' },
  });
  if (!subscription) return { status: 403, message: 'Your subscription is not active. Request a renewal before publishing more vacancies.' };
  if (subscription.plan.jobPostingLimit > 0) {
    const postedCount = await prisma.job.count({
      where: {
        companyId,
        createdAt: { gte: subscription.startsAt },
        status: { notIn: ['DRAFT', 'ARCHIVED'] },
      },
    });
    if (postedCount >= subscription.plan.jobPostingLimit) {
      return { status: 409, message: `Your current plan allows ${subscription.plan.jobPostingLimit} vacancies. Upgrade or renew your plan to publish more.` };
    }
  }
  return null;
};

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
    const validStatuses = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CLOSED', 'ARCHIVED'];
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
    const {
      title, description, requirements, benefits, responsibilities, educationRequirements,
      experienceRequirements, skills, positionCount = 1, requiredDocuments,
      applicationInstructions, screeningQuestions, location, jobType, salaryMin, salaryMax,
      currency, deadline, categoryId, isRemote, status,
    } = req.body;

    if (!req.user.company) {
      return res.status(400).json({ success: false, message: 'You must set up a company profile first.' });
    }
    const isDraft = status === 'DRAFT';
    if (status !== undefined && status !== 'DRAFT' && status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'New vacancies can only be saved as a draft or submitted for review.' });
    }
    if (!isDraft && (!req.user.company.isVerified || req.user.company.status !== 'VERIFIED')) {
      return res.status(403).json({ success: false, message: 'Your institution must be verified before posting vacancies.' });
    }
    const moderationSetting = await prisma.systemSetting.findUnique({ where: { key: 'VACANCY_MODERATION_ENABLED' } });
    const jobStatus = isDraft ? 'DRAFT' : (moderationSetting?.value === 'false' ? 'APPROVED' : 'PENDING');
    const fieldError = validateJobFields(req.body, isDraft);
    if (fieldError) return res.status(400).json({ success: false, message: fieldError });
    const category = await prisma.jobCategory.findFirst({ where: { id: categoryId, isActive: true } });
    if (!category) return res.status(400).json({ success: false, message: 'Select an active vacancy category.' });
    const numericPositionCount = Number(positionCount);
    if (screeningQuestions !== undefined && !validScreeningQuestions(screeningQuestions)) {
      return res.status(400).json({ success: false, message: 'Screening questions must contain up to 10 valid questions.' });
    }
    if (jobStatus !== 'DRAFT') {
      const capacityError = await checkVacancyCapacity(req.user.company.id);
      if (capacityError) return res.status(capacityError.status).json({ success: false, message: capacityError.message });
    }

    const job = await prisma.$transaction(async (tx) => {
      const created = await tx.job.create({
        data: {
          title: title.trim(),
          description: description.trim(),
          requirements: requirements?.trim() || null,
          benefits: benefits?.trim() || null,
          responsibilities: responsibilities?.trim() || null,
          educationRequirements: educationRequirements?.trim() || null,
          experienceRequirements: experienceRequirements?.trim() || null,
          skills: skills?.trim() || null,
          positionCount: numericPositionCount,
          requiredDocuments: requiredDocuments?.trim() || null,
          applicationInstructions: applicationInstructions?.trim() || null,
          screeningQuestions: screeningQuestions || [],
          location: location.trim(),
          jobType: jobType || 'FULL_TIME',
          salaryMin: salaryMin !== undefined && salaryMin !== '' ? Number(salaryMin) : null,
          salaryMax: salaryMax !== undefined && salaryMax !== '' ? Number(salaryMax) : null,
          currency: currency || 'USD',
          deadline: deadline ? new Date(deadline) : null,
          categoryId,
          companyId: req.user.company.id,
          isRemote: isRemote || false,
          status: jobStatus,
        },
        include: { company: true, category: true },
      });
      if (jobStatus !== 'DRAFT') await notifyAdminsOfNewJob(tx, created);
      if (jobStatus === 'APPROVED') {
        await notifyMatchingJobAlerts(tx, created.id);
        await notifyJobSeekersOfNewJob(tx, created.id);
      }
      return created;
    });

    return res.status(201).json({
      success: true,
      message: jobStatus === 'DRAFT' ? 'Vacancy draft saved.' : (jobStatus === 'PENDING' ? 'Vacancy submitted for administrative approval.' : 'Vacancy published successfully.'),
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
    const {
      title, description, requirements, benefits, responsibilities, educationRequirements,
      experienceRequirements, skills, positionCount = 1, requiredDocuments,
      applicationInstructions, screeningQuestions, location, jobType, salaryMin, salaryMax,
      currency, deadline, categoryId, isRemote, status,
    } = req.body;
    const isDraft = status === 'DRAFT';
    if (status !== undefined && status !== 'DRAFT' && status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'A vacancy can only be saved as a draft or submitted for review.' });
    }
    if (!isDraft && (!job.company.isVerified || job.company.status !== 'VERIFIED')) {
      return res.status(403).json({ success: false, message: 'Your institution must be verified before submitting or publishing vacancies.' });
    }
    const fieldError = validateJobFields(req.body, isDraft);
    if (fieldError) return res.status(400).json({ success: false, message: fieldError });
    const category = await prisma.jobCategory.findFirst({ where: { id: categoryId, isActive: true } });
    if (!category) return res.status(400).json({ success: false, message: 'Select an active vacancy category.' });
    const numericPositionCount = Number(positionCount);
    if (screeningQuestions !== undefined && !validScreeningQuestions(screeningQuestions)) {
      return res.status(400).json({ success: false, message: 'Screening questions must contain up to 10 valid questions.' });
    }
    const moderationSetting = await prisma.systemSetting.findUnique({ where: { key: 'VACANCY_MODERATION_ENABLED' } });
    const jobStatus = isDraft ? 'DRAFT' : (moderationSetting?.value === 'false' ? 'APPROVED' : 'PENDING');
    if (['DRAFT', 'ARCHIVED'].includes(job.status) && jobStatus !== 'DRAFT') {
      const capacityError = await checkVacancyCapacity(job.companyId);
      if (capacityError) return res.status(capacityError.status).json({ success: false, message: capacityError.message });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.job.update({
        where: { id },
        data: {
          title: title.trim(),
          description: description.trim(),
          requirements: requirements?.trim() || null,
          benefits: benefits?.trim() || null,
          responsibilities: responsibilities?.trim() || null,
          educationRequirements: educationRequirements?.trim() || null,
          experienceRequirements: experienceRequirements?.trim() || null,
          skills: skills?.trim() || null,
          positionCount: numericPositionCount,
          requiredDocuments: requiredDocuments?.trim() || null,
          applicationInstructions: applicationInstructions?.trim() || null,
          screeningQuestions: screeningQuestions || [],
          location: location.trim(),
          jobType,
          salaryMin: salaryMin !== undefined && salaryMin !== '' ? Number(salaryMin) : null,
          salaryMax: salaryMax !== undefined && salaryMax !== '' ? Number(salaryMax) : null,
          currency, isRemote,
          deadline: deadline ? new Date(deadline) : null,
          categoryId,
          status: jobStatus,
        },
        include: { company: true, category: true },
      });
      if (jobStatus !== job.status && jobStatus !== 'DRAFT') await notifyAdminsOfNewJob(tx, saved);
      if (jobStatus === 'APPROVED') {
        await notifyMatchingJobAlerts(tx, id);
        await notifyJobSeekersOfNewJob(tx, id);
      }
      return saved;
    });

    return res.json({ success: true, message: jobStatus === 'DRAFT' ? 'Vacancy draft saved.' : 'Job updated and submitted for review.', data: { job: updated } });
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

    const archived = await prisma.job.update({
      where: { id },
      data: { status: 'ARCHIVED', isFeatured: false, featuredUntil: null },
    });
    return res.json({ success: true, message: 'Vacancy archived; applications and recruitment history were preserved.', data: { job: archived } });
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
      if (status === 'APPROVED') {
        await notifyMatchingJobAlerts(tx, id);
        await notifyJobSeekersOfNewJob(tx, id);
      }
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

const getEmployerJob = async (req, res) => {
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id } },
      include: { category: true },
    });
    if (!job) return res.status(404).json({ success: false, message: 'Vacancy not found.' });
    return res.json({ success: true, data: { job } });
  } catch (error) {
    console.error('Get employer vacancy error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load vacancy.' });
  }
};

const updateEmployerJobStatus = async (req, res) => {
  const { status } = req.body;
  if (!['CLOSED', 'ARCHIVED', 'PENDING'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Choose a valid vacancy action.' });
  }
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id } },
      include: { company: { select: { name: true, isVerified: true, status: true } } },
    });
    if (!job) return res.status(404).json({ success: false, message: 'Vacancy not found.' });
    if (status === 'PENDING' && (!job.company.isVerified || job.company.status !== 'VERIFIED')) {
      return res.status(403).json({ success: false, message: 'Your institution must be verified before submitting a vacancy.' });
    }
    if (status === 'PENDING' && ['DRAFT', 'ARCHIVED'].includes(job.status)) {
      const capacityError = await checkVacancyCapacity(job.companyId);
      if (capacityError) return res.status(capacityError.status).json({ success: false, message: capacityError.message });
    }
    let nextStatus = status;
    if (status === 'PENDING') {
      const setting = await prisma.systemSetting.findUnique({ where: { key: 'VACANCY_MODERATION_ENABLED' } });
      nextStatus = setting?.value === 'false' ? 'APPROVED' : 'PENDING';
    }
    const updated = await prisma.job.update({
      where: { id: job.id },
      data: {
        status: nextStatus,
        ...(nextStatus !== 'APPROVED' && { isFeatured: false, featuredUntil: null }),
      },
    });
    if (nextStatus !== job.status && ['PENDING', 'APPROVED'].includes(nextStatus)) {
      await notifyAdminsOfNewJob(prisma, { ...job, status: nextStatus, updatedAt: updated.updatedAt });
    }
    if (nextStatus === 'APPROVED') {
      await notifyMatchingJobAlerts(prisma, updated.id);
      await notifyJobSeekersOfNewJob(prisma, updated.id);
    }
    return res.json({
      success: true,
      message: nextStatus === 'PENDING' ? 'Vacancy submitted for administrative review.' : `Vacancy ${nextStatus.toLowerCase()}.`,
      data: { job: updated },
    });
  } catch (error) {
    console.error('Update employer vacancy status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update vacancy status.' });
  }
};

const duplicateEmployerJob = async (req, res) => {
  try {
    const current = await prisma.job.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id } },
    });
    if (!current) return res.status(404).json({ success: false, message: 'Vacancy not found.' });
    const { id, createdAt, updatedAt, viewCount, isFeatured, featuredUntil, moderationReason, status, ...copy } = current;
    const job = await prisma.job.create({
      data: { ...copy, title: `${current.title} (Copy)`, status: 'DRAFT', viewCount: 0, isFeatured: false, featuredUntil: null, moderationReason: null },
      include: { category: true },
    });
    return res.status(201).json({ success: true, message: 'Draft copy created.', data: { job } });
  } catch (error) {
    console.error('Duplicate employer vacancy error:', error);
    return res.status(500).json({ success: false, message: 'Failed to duplicate vacancy.' });
  }
};

const extendEmployerJobDeadline = async (req, res) => {
  const deadline = new Date(req.body.deadline);
  if (!Number.isFinite(deadline.getTime()) || deadline <= new Date()) {
    return res.status(400).json({ success: false, message: 'Choose a future application deadline.' });
  }
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id } },
      select: { id: true, status: true },
    });
    if (!job) return res.status(404).json({ success: false, message: 'Vacancy not found.' });
    if (!['APPROVED', 'CLOSED'].includes(job.status)) {
      return res.status(409).json({ success: false, message: 'Only published or closed vacancies can have their deadline extended.' });
    }
    const updated = await prisma.job.update({
      where: { id: job.id },
      data: { deadline, ...(job.status === 'CLOSED' && { status: 'PENDING' }) },
    });
    return res.json({ success: true, message: job.status === 'CLOSED' ? 'Deadline extended; the reopened vacancy was submitted for review.' : 'Vacancy deadline extended.', data: { job: updated } });
  } catch (error) {
    console.error('Extend employer vacancy deadline error:', error);
    return res.status(500).json({ success: false, message: 'Failed to extend vacancy deadline.' });
  }
};

const getEmployerJobPerformance = async (req, res) => {
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id } },
      select: { id: true, title: true, status: true, viewCount: true, createdAt: true, deadline: true },
    });
    if (!job) return res.status(404).json({ success: false, message: 'Vacancy not found.' });
    const applicationStatuses = await prisma.application.groupBy({
      by: ['status'],
      where: { jobId: job.id },
      _count: { _all: true },
    });
    const totalApplications = applicationStatuses.reduce((total, item) => total + item._count._all, 0);
    return res.json({
      success: true,
      data: {
        performance: {
          job,
          views: job.viewCount,
          totalApplications,
          applicationStatuses: Object.fromEntries(applicationStatuses.map((item) => [item.status, item._count._all])),
          applicationRate: job.viewCount ? Number(((totalApplications / job.viewCount) * 100).toFixed(2)) : 0,
        },
      },
    });
  } catch (error) {
    console.error('Get employer vacancy performance error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load vacancy performance.' });
  }
};

module.exports = {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  updateJobStatus,
  updateJobFeatured,
  getMyJobs,
  getEmployerJob,
  updateEmployerJobStatus,
  duplicateEmployerJob,
  extendEmployerJobDeadline,
  getEmployerJobPerformance,
};
