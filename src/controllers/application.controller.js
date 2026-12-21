const prisma = require('../utils/prisma');
const { notifyApplicationStatus, createNotification } = require('../utils/seeker-notifications');
const { sendNoticeEmail } = require('../utils/email');
const fs = require('fs');
const path = require('path');

const APPLICATION_UPLOAD_DIR = path.join(__dirname, '../../uploads/private/applications');
const safeOriginalFileName = (fileName) => path.basename(fileName.replace(/\\/g, '/')).slice(0, 255);

const getApplicationFiles = (files = {}) => [
  ...(files.applicationLetter || []),
  ...(files.passportPhoto || []),
];

const cleanupApplicationFiles = (files) => {
  for (const file of getApplicationFiles(files)) {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  }
};

const hasValidApplicationDocumentSignature = (file, documentType) => {
  const header = Buffer.alloc(8);
  const descriptor = fs.openSync(file.path, 'r');
  let bytesRead;
  try {
    bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
  } finally {
    fs.closeSync(descriptor);
  }

  const extension = path.extname(file.originalname).toLowerCase();
  if (documentType === 'applicationLetter') {
    if (extension === '.pdf') return bytesRead >= 5 && header.subarray(0, 5).toString() === '%PDF-';
    if (extension === '.doc') return header.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
    if (extension === '.docx') return bytesRead >= 4 && header[0] === 0x50 && header[1] === 0x4b;
    return false;
  }
  if (extension === '.png') return bytesRead >= 8 && header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (extension === '.jpg' || extension === '.jpeg') return bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  return false;
};

// POST /api/applications (job seeker)
const applyForJob = async (req, res) => {
  let filesPersisted = false;
  try {
    const { jobId, coverLetter } = req.body;
    let { screeningAnswers } = req.body;
    const applicationLetter = req.files?.applicationLetter?.[0];
    const passportPhoto = req.files?.passportPhoto?.[0];

    if (typeof coverLetter !== 'undefined' && (typeof coverLetter !== 'string' || coverLetter.length > 10000)) {
      return res.status(400).json({ success: false, message: 'Cover letter must be 10,000 characters or fewer.' });
    }
    if (typeof screeningAnswers === 'string') {
      try {
        screeningAnswers = JSON.parse(screeningAnswers);
      } catch {
        return res.status(400).json({ success: false, message: 'Screening answers must be valid JSON.' });
      }
    }
    for (const [file, type] of [[applicationLetter, 'applicationLetter'], [passportPhoto, 'passportPhoto']]) {
      if (file && !hasValidApplicationDocumentSignature(file, type)) {
        return res.status(400).json({
          success: false,
          message: type === 'applicationLetter'
            ? 'The application letter file content does not match its format.'
            : 'The passport photograph content does not match its format.',
        });
      }
    }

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
    const questions = Array.isArray(job.screeningQuestions) ? job.screeningQuestions : [];
    let normalizedScreeningAnswers = undefined;
    if (questions.some((question) => question.required) && screeningAnswers === undefined) {
      return res.status(400).json({ success: false, message: 'Please answer all required screening questions.' });
    }
    if (screeningAnswers !== undefined) {
      if (!screeningAnswers || typeof screeningAnswers !== 'object' || Array.isArray(screeningAnswers)) {
        return res.status(400).json({ success: false, message: 'Screening answers must be provided as an answer object.' });
      }
      const questionIds = new Set(questions.map((question) => question.id));
      if (Object.keys(screeningAnswers).some((key) => !questionIds.has(key))
        || Object.values(screeningAnswers).some((answer) => typeof answer !== 'string' || answer.length > 2000)) {
        return res.status(400).json({ success: false, message: 'One or more screening answers are invalid.' });
      }
      if (questions.some((question) => question.required && !String(screeningAnswers[question.id] || '').trim())) {
        return res.status(400).json({ success: false, message: 'Please answer all required screening questions.' });
      }
      normalizedScreeningAnswers = Object.fromEntries(questions
        .filter((question) => screeningAnswers[question.id] !== undefined)
        .map((question) => [question.id, { question: question.text, answer: screeningAnswers[question.id] }]));
    }

    // Check duplicate
    const existing = await prisma.application.findUnique({
      where: { jobId_userId: { jobId, userId: req.user.id } },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already applied for this job.' });
    }

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          jobId,
          userId: req.user.id,
          coverLetter: coverLetter || null,
          screeningAnswers: normalizedScreeningAnswers,
          applicationLetterFileName: applicationLetter ? safeOriginalFileName(applicationLetter.originalname) : null,
          applicationLetterStoredName: applicationLetter?.filename || null,
          passportPhotoFileName: passportPhoto ? safeOriginalFileName(passportPhoto.originalname) : null,
          passportPhotoStoredName: passportPhoto?.filename || null,
        },
        include: {
          job: { include: { company: { select: { name: true } }, category: true } },
        },
      });
      await tx.applicationStatusEvent.create({
        data: { applicationId: created.id, changedById: req.user.id, status: 'PENDING' },
      });
      await createNotification(tx, {
        userId: req.user.id,
        type: 'APPLICATION_SUBMITTED',
        title: 'Application submitted',
        body: `Your application for ${created.job.title} was submitted successfully.`,
        link: '/seeker/applications',
      });
      await createNotification(tx, {
        userId: job.company.userId,
        type: 'APPLICATION_RECEIVED',
        title: 'New vacancy application',
        body: `${req.user.firstName} ${req.user.lastName} applied for ${job.title}.`,
        link: `/employer/jobs/${job.id}/applicants`,
      });
      return created;
    });
    filesPersisted = true;

    const employer = await prisma.user.findUnique({
      where: { id: job.company.userId },
      select: { email: true, firstName: true },
    });
    await Promise.all([
      sendNoticeEmail({
        to: req.user.email,
        subject: `Application submitted: ${job.title}`,
        heading: 'Your application was submitted',
        lines: [`Hello ${req.user.firstName},`, `Your application for ${job.title} at ${job.company.name} has been received.`],
        action: { label: 'View applications', url: `${process.env.FRONTEND_URL}/seeker/applications` },
      }),
      employer && sendNoticeEmail({
        to: employer.email,
        subject: `New application: ${job.title}`,
        heading: 'A new vacancy application was received',
        lines: [`Hello ${employer.firstName},`, `${req.user.firstName} ${req.user.lastName} applied for ${job.title}.`],
        action: { label: 'Review applicants', url: `${process.env.FRONTEND_URL}/employer/jobs/${job.id}/applicants` },
      }),
    ]);

    const safeApplication = { ...application };
    delete safeApplication.applicationLetterStoredName;
    delete safeApplication.passportPhotoStoredName;
    return res.status(201).json({ success: true, message: 'Application submitted successfully!', data: { application: safeApplication } });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'You have already applied for this job.' });
    }
    console.error('Apply error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit application.' });
  } finally {
    if (!filesPersisted) cleanupApplicationFiles(req.files);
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
        applicationLetterFileName: true,
        passportPhotoFileName: true,
        status: true,
        withdrawnAt: true,
        createdAt: true,
        updatedAt: true,
        statusHistory: {
          select: { id: true, status: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        },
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
    const result = await prisma.$transaction(async (tx) => {
      const application = await tx.application.findFirst({
        where: { id: req.params.id, userId: req.user.id, status: { in: ['PENDING', 'REVIEWED'] } },
        select: { id: true, jobId: true, userId: true, job: { select: { title: true } } },
      });
      if (!application) return null;
      const updated = await tx.application.updateMany({
        where: { id: application.id, userId: req.user.id, status: { in: ['PENDING', 'REVIEWED'] } },
        data: { status: 'WITHDRAWN', withdrawnAt: new Date() },
      });
      if (!updated.count) return null;
      await tx.applicationStatusEvent.create({
        data: { applicationId: application.id, changedById: req.user.id, status: 'WITHDRAWN' },
      });
      await notifyApplicationStatus(tx, application, 'WITHDRAWN');
      return application;
    });

    if (!result) {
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
const applicationApplicantSelect = (userId, role) => {
  const userSelect = role === 'ADMIN'
      ? { id: true, firstName: true, lastName: true, email: true }
      : {
        id: true, firstName: true, lastName: true, email: true,
        jobSeekerProfile: {
          select: { headline: true, phone: true, location: true, skills: true, experience: true, cvUrl: true, cvFileName: true },
        },
        seekerSkills: { select: { id: true, name: true } },
        educationRecords: {
          select: { id: true, institution: true, qualification: true, fieldOfStudy: true, completionDate: true, isCurrent: true },
        },
        workExperiences: {
          select: { id: true, organization: true, jobTitle: true, startDate: true, endDate: true, isCurrent: true },
        },
        certifications: {
          select: { id: true, name: true, issuingOrganization: true, issuedAt: true, expiresAt: true },
        },
      };
  return {
    id: true,
    jobId: true,
    status: true,
    notes: true,
    screeningAnswers: true,
    createdAt: true,
    coverLetter: true,
    applicationLetterFileName: true,
    passportPhotoFileName: true,
    statusHistory: {
      select: { id: true, status: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    },
    interviews: {
      select: { id: true, scheduledAt: true, location: true, meetingUrl: true, status: true, seekerResponse: true, outcome: true },
      orderBy: { scheduledAt: 'asc' },
    },
    _count: { select: { messages: { where: { recipientId: userId, readAt: null } } } },
    user: { select: userSelect },
    job: { select: { id: true, title: true, screeningQuestions: true, category: { select: { name: true } } } },
  };
};

const downloadApplicationDocument = async (req, res) => {
  try {
    const { id, documentType } = req.params;
    const documentFields = {
      applicationLetter: { fileName: 'applicationLetterFileName', storedName: 'applicationLetterStoredName' },
      passportPhoto: { fileName: 'passportPhotoFileName', storedName: 'passportPhotoStoredName' },
    };
    const fields = documentFields[documentType];
    if (!fields) return res.status(400).json({ success: false, message: 'Choose a valid application document.' });

    const application = await prisma.application.findUnique({
      where: { id },
      select: {
        userId: true,
        [fields.fileName]: true,
        [fields.storedName]: true,
        job: { select: { company: { select: { userId: true } } } },
      },
    });
    if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });
    if (req.user.role === 'JOB_SEEKER' && application.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this document.' });
    }
    if (req.user.role === 'EMPLOYER' && application.job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this document.' });
    }

    const storedName = application[fields.storedName];
    if (!storedName) return res.status(404).json({ success: false, message: 'This application has no such document.' });
    const filePath = path.resolve(APPLICATION_UPLOAD_DIR, path.basename(storedName));
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'The application document is no longer available.' });
    return res.download(filePath, safeOriginalFileName(application[fields.fileName] || documentType));
  } catch (error) {
    console.error('Application document download error:', error);
    return res.status(500).json({ success: false, message: 'Failed to download application document.' });
  }
};

const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, search } = req.query;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 25);
    const validStatuses = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED', 'WITHDRAWN'];
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 100.' });
    }
    if (status && !validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid application status filter.' });
    const job = await prisma.job.findUnique({ where: { id: jobId }, include: { company: true } });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (req.user.role !== 'ADMIN' && job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    const where = {
      jobId,
      ...(status && { status }),
      ...(search && {
        OR: [
          { user: { firstName: { contains: search, mode: 'insensitive' } } },
          { user: { lastName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        select: applicationApplicantSelect(req.user.id, req.user.role),
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.application.count({ where }),
    ]);
    return res.json({ success: true, data: { applications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    console.error('Get job applicants error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch applications.' });
  }
};

const getEmployerApplications = async (req, res) => {
  try {
    if (!req.user.company) return res.json({ success: true, data: { applications: [], pagination: { total: 0 } } });
    const { status, search } = req.query;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 50);
    const validStatuses = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED', 'WITHDRAWN'];
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 100.' });
    }
    if (status && !validStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid application status filter.' });
    const where = {
      job: { companyId: req.user.company.id },
      ...(status && { status }),
      ...(search && {
        OR: [
          { user: { firstName: { contains: search, mode: 'insensitive' } } },
          { user: { lastName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
          { job: { title: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        select: applicationApplicantSelect(req.user.id, req.user.role),
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.application.count({ where }),
    ]);
    return res.json({ success: true, data: { applications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    console.error('Get employer applicants error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch applications.' });
  }
};

// GET /api/applications/admin (read-only Super Admin monitoring)
const getAdminApplications = async (req, res) => {
  try {
    const { status, search, companyId, jobId } = req.query;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const validStatuses = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED', 'WITHDRAWN'];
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
    if (notes !== undefined && (typeof notes !== 'string' || notes.length > 5000)) {
      return res.status(400).json({ success: false, message: 'Private notes must be 5,000 characters or fewer.' });
    }

    const allowed = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, firstName: true } },
        job: { include: { company: true } },
      },
    });

    if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });

    if (application.job.company.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (application.status === 'WITHDRAWN') {
      return res.status(409).json({ success: false, message: 'Withdrawn applications cannot be changed.' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.application.update({
        where: { id },
        data: { status, notes },
      });
      if (application.status !== status) {
        await tx.applicationStatusEvent.create({
          data: { applicationId: id, changedById: req.user.id, status },
        });
        await notifyApplicationStatus(tx, {
          userId: application.userId,
          job: { title: application.job.title },
        }, status);
      }
      return result;
    });

    if (application.status !== status) {
      await sendNoticeEmail({
        to: application.user.email,
        subject: `Application update: ${application.job.title}`,
        heading: 'Your application status changed',
        lines: [`Hello ${application.user.firstName},`, `Your application for ${application.job.title} is now ${status.toLowerCase().replace('_', ' ')}.`],
        action: { label: 'Track application', url: `${process.env.FRONTEND_URL}/seeker/application-tracking` },
      });
    }

    return res.json({ success: true, message: 'Application status updated.', data: { application: updated } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  downloadApplicationDocument,
  getJobApplications,
  getEmployerApplications,
  getAdminApplications,
  updateApplicationStatus,
};
