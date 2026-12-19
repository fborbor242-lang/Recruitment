const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');

const activeVacancyWhere = () => ({
  status: 'APPROVED',
  OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
  company: { isVerified: true, status: 'VERIFIED' },
});

// GET /api/companies (public)
const getCompanies = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const isAdminRequest = req.user?.role === 'ADMIN';
    const status = req.query.status;
    const validStatuses = ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'SUSPENDED'];

    if (status && (!isAdminRequest || !validStatuses.includes(status))) {
      return res.status(400).json({ success: false, message: 'Invalid institution status filter.' });
    }

    const where = {
      ...(!isAdminRequest && { isVerified: true, status: 'VERIFIED' }),
      ...(isAdminRequest && status && { status }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { industry: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          website: true,
          location: true,
          industry: true,
          logoUrl: true,
          size: true,
          foundedYear: true,
          isVerified: true,
          status: true,
          createdAt: true,
          ...(isAdminRequest ? {
            userId: true,
            verificationReason: true,
            verificationNotes: true,
            verifiedAt: true,
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          } : {}),
          _count: { select: { jobs: { where: activeVacancyWhere() } } },
        },
        orderBy: { name: 'asc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.company.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        companies,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch companies.' });
  }
};

// GET /api/companies/:id (public)
const getCompanyById = async (req, res) => {
  try {
    const { id } = req.params;
    const company = await prisma.company.findFirst({
      where: { id, isVerified: true, status: 'VERIFIED' },
      select: {
        id: true,
        name: true,
        description: true,
        website: true,
        location: true,
        industry: true,
        logoUrl: true,
        size: true,
        foundedYear: true,
        isVerified: true,
        status: true,
        jobs: {
          where: activeVacancyWhere(),
          include: { category: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: { select: { jobs: { where: activeVacancyWhere() } } },
      },
    });

    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });
    return res.json({ success: true, data: { company } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch company.' });
  }
};

// PUT /api/companies/my (employer)
const updateMyCompany = async (req, res) => {
  try {
    const { name, description, website, location, industry, size, foundedYear } = req.body;

    if (!req.user.company) {
      // Create company if doesn't exist
      const company = await prisma.company.create({
        data: {
          userId: req.user.id, name, description, website, location,
          industry, size, foundedYear: foundedYear ? parseInt(foundedYear) : null,
        },
        select: {
          id: true, name: true, description: true, website: true, location: true,
          industry: true, logoUrl: true, size: true, foundedYear: true,
          isVerified: true, status: true, verificationReason: true, verifiedAt: true,
        },
      });
      return res.status(201).json({
        success: true,
        message: 'Company profile created. Submit your profile for verification before posting vacancies.',
        data: { company },
      });
    }

    const company = await prisma.company.update({
      where: { userId: req.user.id },
      data: {
        name, description, website, location, industry, size,
        foundedYear: foundedYear ? parseInt(foundedYear) : null,
        isVerified: false,
        status: 'PENDING_VERIFICATION',
        verificationReason: null,
        verifiedAt: null,
      },
      select: {
        id: true, name: true, description: true, website: true, location: true,
        industry: true, logoUrl: true, size: true, foundedYear: true,
        isVerified: true, status: true, verificationReason: true, verifiedAt: true,
      },
    });

    return res.json({
      success: true,
      message: 'Company profile updated and submitted for verification.',
      data: { company },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update company.' });
  }
};

const updateCompanyVerification = async (req, res) => {
  const { id } = req.params;
  const { status, isVerified, reason, internalNotes } = req.body;
  const nextStatus = status || (typeof isVerified === 'boolean'
    ? (isVerified ? 'VERIFIED' : 'PENDING_VERIFICATION')
    : null);
  const validStatuses = ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'SUSPENDED'];

  if (!validStatuses.includes(nextStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid institution verification status.' });
  }
  if (['REJECTED', 'SUSPENDED'].includes(nextStatus) && !String(reason || '').trim()) {
    return res.status(400).json({ success: false, message: 'A reason is required for rejection or suspension.' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.company.findUnique({ where: { id } });
      if (!current) return null;

      const updated = await tx.company.update({
        where: { id },
        data: {
          status: nextStatus,
          isVerified: nextStatus === 'VERIFIED',
          verificationReason: reason ? String(reason).trim() : null,
          ...(internalNotes !== undefined && { verificationNotes: String(internalNotes).trim() || null }),
          verifiedAt: nextStatus === 'VERIFIED' ? new Date() : null,
        },
        select: {
          id: true, name: true, isVerified: true, status: true,
          verificationReason: true, verificationNotes: true, verifiedAt: true,
        },
      });

      await writeAudit(tx, req, {
        action: `INSTITUTION_${nextStatus}`,
        entityType: 'COMPANY',
        entityId: id,
        reason: reason || null,
        previousData: { status: current.status, isVerified: current.isVerified },
        newData: { status: updated.status, isVerified: updated.isVerified },
      });
      return updated;
    });

    if (!result) return res.status(404).json({ success: false, message: 'Institution not found.' });
    return res.json({ success: true, message: `Institution status changed to ${nextStatus}.`, data: { company: result } });
  } catch (error) {
    console.error('Update institution verification error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update institution verification.' });
  }
};

module.exports = { getCompanies, getCompanyById, updateMyCompany, updateCompanyVerification };
