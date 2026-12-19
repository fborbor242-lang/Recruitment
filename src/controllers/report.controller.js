const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');

const REPORT_REASONS = ['FRAUD', 'MISLEADING', 'DISCRIMINATORY', 'DUPLICATE', 'OTHER'];
const REPORT_STATUSES = ['PENDING', 'UNDER_INVESTIGATION', 'RESOLVED', 'DISMISSED'];

const createJobReport = async (req, res) => {
  const { jobId, reason, details } = req.body;
  if (!jobId || !REPORT_REASONS.includes(reason)) {
    return res.status(400).json({ success: false, message: 'Select a valid reason for reporting this vacancy.' });
  }
  if (details !== undefined && (typeof details !== 'string' || details.length > 2000)) {
    return res.status(400).json({ success: false, message: 'Additional details must be 2,000 characters or fewer.' });
  }

  try {
    const job = await prisma.job.findFirst({
      where: {
        id: jobId,
        status: 'APPROVED',
        OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
        company: { isVerified: true, status: 'VERIFIED' },
      },
      select: { id: true },
    });
    if (!job) return res.status(404).json({ success: false, message: 'Vacancy not found or no longer active.' });

    const existing = await prisma.jobReport.findFirst({
      where: { jobId, reporterId: req.user.id, status: { in: ['PENDING', 'UNDER_INVESTIGATION'] } },
      select: { id: true },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You already have an open report for this vacancy.' });
    }

    const report = await prisma.jobReport.create({
      data: { jobId, reporterId: req.user.id, reason, details: details?.trim() || null },
      select: { id: true, status: true, createdAt: true },
    });
    return res.status(201).json({ success: true, message: 'Your report was submitted for review.', data: { report } });
  } catch (error) {
    console.error('Create vacancy report error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit vacancy report.' });
  }
};

const getAdminReports = async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const { status, search } = req.query;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 50.' });
    }
    if (status && !REPORT_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid report status filter.' });
    }

    const where = {
      ...(status && { status }),
      ...(search && {
        OR: [
          { job: { title: { contains: search, mode: 'insensitive' } } },
          { job: { company: { name: { contains: search, mode: 'insensitive' } } } },
          { reporter: { email: { contains: search, mode: 'insensitive' } } },
          { reason: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };
    const [reports, total] = await Promise.all([
      prisma.jobReport.findMany({
        where,
        select: {
          id: true, reason: true, details: true, status: true, adminDecision: true, createdAt: true, updatedAt: true,
          job: { select: { id: true, title: true, status: true, company: { select: { id: true, name: true } } } },
          reporter: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewer: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.jobReport.count({ where }),
    ]);

    return res.json({
      success: true,
      data: { reports, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
    });
  } catch (error) {
    console.error('Get vacancy reports error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch vacancy reports.' });
  }
};

const updateReportStatus = async (req, res) => {
  const { status, decision } = req.body;
  if (!REPORT_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid report status.' });
  }
  if (['RESOLVED', 'DISMISSED'].includes(status) && !String(decision || '').trim()) {
    return res.status(400).json({ success: false, message: 'Add a decision note before closing a report.' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.jobReport.findUnique({ where: { id: req.params.id } });
      if (!current) return null;
      const report = await tx.jobReport.update({
        where: { id: req.params.id },
        data: { status, adminDecision: decision ? String(decision).trim() : current.adminDecision, reviewedById: req.user.id },
        select: { id: true, status: true, adminDecision: true, jobId: true },
      });
      await writeAudit(tx, req, {
        action: `JOB_REPORT_${status}`,
        entityType: 'JOB_REPORT',
        entityId: report.id,
        reason: decision || null,
        previousData: { status: current.status },
        newData: { status: report.status },
      });
      return report;
    });
    if (!result) return res.status(404).json({ success: false, message: 'Vacancy report not found.' });
    return res.json({ success: true, data: { report: result } });
  } catch (error) {
    console.error('Update vacancy report error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update vacancy report.' });
  }
};

module.exports = { createJobReport, getAdminReports, updateReportStatus };
