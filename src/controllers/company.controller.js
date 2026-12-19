const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');
const { createNotification } = require('../utils/seeker-notifications');
const { sendNoticeEmail } = require('../utils/email');
const fs = require('fs');
const path = require('path');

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
    const validStatuses = ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED'];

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
            verificationDocuments: {
              select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
              orderBy: { createdAt: 'desc' },
            },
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
        organizationType: true,
        address: true,
        contactEmail: true,
        contactPhone: true,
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
    const { name, description, website, location, industry, size, foundedYear, organizationType, address, contactEmail, contactPhone } = req.body;
    const textInputs = { description, website, location, industry, size, organizationType, address, contactEmail, contactPhone };
    if (Object.entries(textInputs).some(([key, value]) => value !== undefined && value !== null && typeof value !== 'string')) {
      return res.status(400).json({ success: false, message: 'Institution profile fields must be text.' });
    }
    if (Object.values(textInputs).some((value) => typeof value === 'string' && value.length > 5000)) {
      return res.status(400).json({ success: false, message: 'Institution profile text must be 5,000 characters or fewer.' });
    }
    const companyName = typeof name === 'string' ? name.trim() : '';
    if (!companyName || companyName.length > 200) {
      return res.status(400).json({ success: false, message: 'Institution name is required and must be 200 characters or fewer.' });
    }
    if (website) {
      try {
        const url = new URL(website);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid protocol');
      } catch {
        return res.status(400).json({ success: false, message: 'Website must be a valid HTTP or HTTPS URL.' });
      }
    }
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return res.status(400).json({ success: false, message: 'Enter a valid contact email address.' });
    }
    const parsedFoundedYear = foundedYear ? Number(foundedYear) : null;
    if (parsedFoundedYear !== null && (!Number.isInteger(parsedFoundedYear) || parsedFoundedYear < 1800 || parsedFoundedYear > new Date().getFullYear())) {
      return res.status(400).json({ success: false, message: 'Enter a valid founding year.' });
    }
    const companyData = {
      name: companyName,
      description: typeof description === 'string' ? description.trim() || null : null,
      website: website?.trim() || null,
      location: location?.trim() || null,
      industry: industry?.trim() || null,
      size: size?.trim() || null,
      foundedYear: parsedFoundedYear,
      organizationType: organizationType?.trim() || null,
      address: address?.trim() || null,
      contactEmail: contactEmail?.trim() || null,
      contactPhone: contactPhone?.trim() || null,
    };

    if (!req.user.company) {
      // Create company if doesn't exist
      const company = await prisma.company.create({
        data: { userId: req.user.id, ...companyData },
        select: {
          id: true, name: true, description: true, website: true, location: true,
          industry: true, logoUrl: true, logoFileName: true, size: true, foundedYear: true,
          organizationType: true, address: true, contactEmail: true, contactPhone: true,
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
      data: companyData,
      select: {
        id: true, name: true, description: true, website: true, location: true,
        industry: true, logoUrl: true, logoFileName: true, size: true, foundedYear: true,
        organizationType: true, address: true, contactEmail: true, contactPhone: true,
        isVerified: true, status: true, verificationReason: true, verifiedAt: true,
      },
    });

    return res.json({
      success: true,
      message: 'Institution profile updated.',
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
  const validStatuses = ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED'];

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
      await createNotification(tx, {
        userId: current.userId,
        type: 'INSTITUTION_VERIFICATION',
        title: `Institution ${nextStatus === 'VERIFIED' ? 'verified' : 'verification updated'}`,
        body: reason ? `Verification status: ${nextStatus.replace('_', ' ').toLowerCase()}. ${String(reason).trim()}` : `Your institution verification status is now ${nextStatus.replace('_', ' ').toLowerCase()}.`,
        link: '/employer/verification',
      });
      const owner = await tx.user.findUnique({
        where: { id: current.userId },
        select: { email: true, firstName: true },
      });
      return { company: updated, owner };
    });

    if (!result) return res.status(404).json({ success: false, message: 'Institution not found.' });
    if (result.owner) {
      await sendNoticeEmail({
        to: result.owner.email,
        subject: `Institution verification ${nextStatus.replace('_', ' ').toLowerCase()}`,
        heading: `Institution verification ${nextStatus.replace('_', ' ').toLowerCase()}`,
        lines: [
          `Hello ${result.owner.firstName},`,
          reason
            ? `Your institution verification status changed to ${nextStatus.replace('_', ' ').toLowerCase()}. ${String(reason).trim()}`
            : `Your institution verification status is now ${nextStatus.replace('_', ' ').toLowerCase()}.`,
        ],
        action: { label: 'View verification status', url: `${process.env.FRONTEND_URL}/employer/verification` },
      });
    }
    return res.json({ success: true, message: `Institution status changed to ${nextStatus}.`, data: { company: result.company } });
  } catch (error) {
    console.error('Update institution verification error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update institution verification.' });
  }
};

const getMyVerificationDocuments = async (req, res) => {
  if (!req.user.company) return res.json({ success: true, data: { documents: [] } });
  try {
    const documents = await prisma.companyVerificationDocument.findMany({
      where: { companyId: req.user.company.id },
      select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { documents } });
  } catch (error) {
    console.error('Get institution verification documents error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load verification documents.' });
  }
};

const isValidUploadedFile = async (file) => {
  const handle = await fs.promises.open(file.path, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const signature = buffer.subarray(0, bytesRead);
    if (file.mimetype === 'application/pdf') return signature.subarray(0, 5).toString() === '%PDF-';
    if (file.mimetype === 'image/png') return signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (file.mimetype === 'image/jpeg') return signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
    if (file.mimetype === 'image/webp') return signature.subarray(0, 4).toString() === 'RIFF' && signature.subarray(8, 12).toString() === 'WEBP';
    return false;
  } finally {
    await handle.close();
  }
};

const uploadVerificationDocument = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose a verification document to upload.' });
  try {
    if (!(await isValidUploadedFile(req.file))) {
      await fs.promises.unlink(req.file.path);
      return res.status(400).json({ success: false, message: 'The uploaded file content does not match its file type.' });
    }
    if (!req.user.company) {
      await fs.promises.unlink(req.file.path);
      return res.status(400).json({ success: false, message: 'Save your institution profile before uploading documents.' });
    }
    if (!['PENDING_VERIFICATION', 'REJECTED'].includes(req.user.company.status)) {
      await fs.promises.unlink(req.file.path);
      return res.status(409).json({ success: false, message: 'Documents can only be uploaded while verification is pending or rejected.' });
    }
    const document = await prisma.companyVerificationDocument.create({
      data: {
        companyId: req.user.company.id,
        uploadedById: req.user.id,
        originalName: path.basename(req.file.originalname).slice(0, 255),
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
      select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
    });
    return res.status(201).json({ success: true, message: 'Verification document uploaded.', data: { document } });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) await fs.promises.unlink(req.file.path);
    console.error('Upload institution verification document error:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload verification document.' });
  }
};

const deleteVerificationDocument = async (req, res) => {
  try {
    const document = await prisma.companyVerificationDocument.findFirst({
      where: { id: req.params.id, company: { userId: req.user.id, status: { in: ['PENDING_VERIFICATION', 'REJECTED'] } } },
    });
    if (!document) return res.status(404).json({ success: false, message: 'Document not found or cannot be removed while verification is in progress.' });
    await prisma.companyVerificationDocument.delete({ where: { id: document.id } });
    const filePath = path.join(__dirname, '../../uploads/private/company-verification', path.basename(document.storedName));
    if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
    return res.json({ success: true, message: 'Verification document removed.' });
  } catch (error) {
    console.error('Delete institution verification document error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove verification document.' });
  }
};

const submitVerification = async (req, res) => {
  if (!req.user.company) return res.status(400).json({ success: false, message: 'Create your institution profile first.' });
  try {
    const [company, documentCount] = await Promise.all([
      prisma.company.findUnique({ where: { id: req.user.company.id } }),
      prisma.companyVerificationDocument.count({ where: { companyId: req.user.company.id } }),
    ]);
    if (!company?.name || !company.contactEmail || !company.location) {
      return res.status(400).json({ success: false, message: 'Complete institution name, contact email, and location before submitting.' });
    }
    if (!['PENDING_VERIFICATION', 'REJECTED'].includes(company.status)) {
      return res.status(409).json({ success: false, message: 'This institution is not eligible to submit verification at this time.' });
    }
    if (!documentCount) return res.status(400).json({ success: false, message: 'Upload at least one verification document before submitting.' });
    const updated = await prisma.company.update({
      where: { id: company.id },
      data: { status: 'UNDER_REVIEW', isVerified: false, verificationReason: null, verifiedAt: null },
      select: { id: true, name: true, status: true, isVerified: true },
    });
    await sendNoticeEmail({
      to: req.user.email,
      subject: 'Institution verification submitted',
      heading: 'Your institution is under review',
      lines: [`Hello ${req.user.firstName},`, `${updated.name} has been submitted for verification review.`],
      action: { label: 'View verification status', url: `${process.env.FRONTEND_URL}/employer/verification` },
    });
    return res.json({ success: true, message: 'Verification submitted for administrative review.', data: { company: updated } });
  } catch (error) {
    console.error('Submit institution verification error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit institution verification.' });
  }
};

const downloadVerificationDocument = async (req, res) => {
  try {
    const document = await prisma.companyVerificationDocument.findFirst({
      where: {
        id: req.params.id,
        ...(req.user.role !== 'ADMIN' && { company: { userId: req.user.id } }),
      },
    });
    if (!document) return res.status(404).json({ success: false, message: 'Verification document not found.' });
    const filePath = path.join(__dirname, '../../uploads/private/company-verification', path.basename(document.storedName));
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'The stored verification file is unavailable.' });
    return res.download(filePath, document.originalName);
  } catch (error) {
    console.error('Download institution verification document error:', error);
    return res.status(500).json({ success: false, message: 'Failed to download verification document.' });
  }
};

const uploadCompanyLogo = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose an institution logo to upload.' });
  try {
    if (!(await isValidUploadedFile(req.file))) {
      await fs.promises.unlink(req.file.path);
      return res.status(400).json({ success: false, message: 'The uploaded file content does not match its file type.' });
    }
    const company = await prisma.company.findUnique({ where: { userId: req.user.id } });
    if (!company) {
      await fs.promises.unlink(req.file.path);
      return res.status(400).json({ success: false, message: 'Save your institution profile before uploading a logo.' });
    }
    const oldFile = company.logoFileName;
    const logoUrl = `/api/companies/${company.id}/logo`;
    await prisma.company.update({ where: { id: company.id }, data: { logoUrl, logoFileName: req.file.filename } });
    if (oldFile) {
      const oldPath = path.join(__dirname, '../../uploads/private/company-logos', path.basename(oldFile));
      if (fs.existsSync(oldPath)) await fs.promises.unlink(oldPath);
    }
    return res.json({ success: true, message: 'Institution logo updated.', data: { logoUrl } });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) await fs.promises.unlink(req.file.path);
    console.error('Upload institution logo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload institution logo.' });
  }
};

const getCompanyLogo = async (req, res) => {
  try {
    const company = await prisma.company.findUnique({
      where: { id: req.params.id },
      select: { logoFileName: true },
    });
    if (!company || !company.logoFileName) return res.status(404).json({ success: false, message: 'Institution logo not found.' });
    const filePath = path.join(__dirname, '../../uploads/private/company-logos', path.basename(company.logoFileName));
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'Stored institution logo is unavailable.' });
    return res.sendFile(filePath);
  } catch (error) {
    console.error('Get institution logo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load institution logo.' });
  }
};

module.exports = {
  getCompanies,
  getCompanyById,
  updateMyCompany,
  updateCompanyVerification,
  getMyVerificationDocuments,
  uploadVerificationDocument,
  deleteVerificationDocument,
  submitVerification,
  downloadVerificationDocument,
  uploadCompanyLogo,
  getCompanyLogo,
};
