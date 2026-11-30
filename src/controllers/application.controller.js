const prisma = require('../utils/prisma');
const path = require('path');

// POST /api/applications (job seeker)
const applyForJob = async (req, res) => {
  try {
    const { jobId, coverLetter } = req.body;

    // Check job exists and is approved
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (job.status !== 'APPROVED') {
      return res.status(400).json({ success: false, message: 'This job is not currently accepting applications.' });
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
      include: {
        job: {
          include: {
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

    const applications = await prisma.application.findMany({
      where: { jobId },
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true, email: true,
            jobSeekerProfile: {
              select: { headline: true, phone: true, location: true, skills: true, experience: true, cvUrl: true, cvFileName: true },
            },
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

    if (req.user.role !== 'ADMIN' && application.job.company.userId !== req.user.id) {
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

module.exports = { applyForJob, getMyApplications, getJobApplications, updateApplicationStatus };
