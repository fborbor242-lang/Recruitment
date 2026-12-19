const prisma = require('../utils/prisma');
const path = require('path');
const fs = require('fs');
const { writeAudit } = require('../utils/audit');
const CV_UPLOAD_DIR = path.join(__dirname, '../../uploads/private/cvs');
const LEGACY_CV_UPLOAD_DIR = path.join(__dirname, '../../uploads/cvs');

const getCVFilePaths = (storedPath) => {
  const filename = path.basename(String(storedPath || ''));
  if (!filename || filename === '.' || filename === path.sep) return [];
  return [
    path.resolve(CV_UPLOAD_DIR, filename),
    path.resolve(LEGACY_CV_UPLOAD_DIR, filename),
  ];
};

const hasValidCVSignature = (file) => {
  const header = Buffer.alloc(8);
  const descriptor = fs.openSync(file.path, 'r');
  let bytesRead;
  try {
    bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
  } finally {
    fs.closeSync(descriptor);
  }

  const extension = path.extname(file.originalname).toLowerCase();
  if (extension === '.pdf') return bytesRead >= 5 && header.subarray(0, 5).toString() === '%PDF-';
  if (extension === '.doc') return header.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (extension === '.docx') return bytesRead >= 4 && header[0] === 0x50 && header[1] === 0x4b;
  return false;
};

const removeCVFile = (storedPath) => {
  for (const filePath of getCVFilePaths(storedPath)) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
};

// GET /api/users/profile (job seeker)
const getProfile = async (req, res) => {
  try {
    const profile = await prisma.jobSeekerProfile.findUnique({
      where: { userId: req.user.id },
    });
    return res.json({ success: true, data: { profile } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch profile.' });
  }
};

// PUT /api/users/profile (job seeker)
const updateProfile = async (req, res) => {
  try {
    const { headline, bio, phone, country, location, website, linkedIn, skills, experience, isAvailable } = req.body;
    const experienceYears = Number(experience ?? 0);
    if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60) {
      return res.status(400).json({ success: false, message: 'Experience must be a whole number between 0 and 60 years.' });
    }

    const profile = await prisma.jobSeekerProfile.upsert({
      where: { userId: req.user.id },
      update: { headline, bio, phone, country, location, website, linkedIn, skills, experience: experienceYears, isAvailable },
      create: { userId: req.user.id, headline, bio, phone, country, location, website, linkedIn, skills, experience: experienceYears, isAvailable },
    });

    return res.json({ success: true, message: 'Profile updated.', data: { profile } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

// POST /api/users/cv (job seeker - upload CV)
const uploadCV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const existing = await prisma.jobSeekerProfile.findUnique({ where: { userId: req.user.id } });
    if (!hasValidCVSignature(req.file)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'The uploaded file content does not match a supported CV format.' });
    }

    const cvUrl = req.file.filename;

    const profile = await prisma.jobSeekerProfile.upsert({
      where: { userId: req.user.id },
      update: { cvUrl, cvFileName: path.basename(req.file.originalname).slice(0, 255) },
      create: { userId: req.user.id, cvUrl, cvFileName: path.basename(req.file.originalname).slice(0, 255) },
    });

    if (existing?.cvUrl) {
      try {
        removeCVFile(existing.cvUrl);
      } catch (cleanupError) {
        console.error('Previous CV cleanup failed:', cleanupError);
      }
    }

    return res.json({ success: true, message: 'CV uploaded successfully.', data: { profile } });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('Failed to clean up rejected CV upload:', cleanupError);
      }
    }
    return res.status(500).json({ success: false, message: 'Failed to upload CV.' });
  }
};

// GET /api/users/me/cv or /api/users/:userId/cv
const downloadCV = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;
    if (userId !== req.user.id) {
      if (req.user.role !== 'ADMIN') {
        if (!req.user.company?.id) {
          return res.status(403).json({ success: false, message: 'You are not authorized to view this CV.' });
        }
        const application = await prisma.application.findFirst({
          where: {
            userId,
            job: { companyId: req.user.company.id },
          },
          select: { id: true },
        });
        if (!application) return res.status(403).json({ success: false, message: 'You are not authorized to view this CV.' });
      }
    }

    const profile = await prisma.jobSeekerProfile.findUnique({
      where: { userId },
      select: { cvUrl: true, cvFileName: true },
    });
    if (!profile?.cvUrl) return res.status(404).json({ success: false, message: 'No CV has been uploaded.' });

    const filePath = getCVFilePaths(profile.cvUrl).find((candidate) => fs.existsSync(candidate));
    if (!filePath) return res.status(404).json({ success: false, message: 'The uploaded CV file is no longer available.' });

    return res.download(filePath, path.basename(profile.cvFileName || 'cv'));
  } catch (error) {
    console.error('CV download error:', error);
    return res.status(500).json({ success: false, message: 'Failed to download CV.' });
  }
};

// DELETE /api/users/me/cv
const deleteCV = async (req, res) => {
  try {
    const profile = await prisma.jobSeekerProfile.findUnique({
      where: { userId: req.user.id },
      select: { cvUrl: true },
    });
    if (!profile?.cvUrl) return res.status(404).json({ success: false, message: 'No CV has been uploaded.' });

    await prisma.jobSeekerProfile.update({
      where: { userId: req.user.id },
      data: { cvUrl: null, cvFileName: null },
    });
    removeCVFile(profile.cvUrl);
    return res.json({ success: true, message: 'CV deleted.' });
  } catch (error) {
    console.error('CV deletion error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete CV.' });
  }
};

// GET /api/users/saved-jobs (job seeker)
const getSavedJobs = async (req, res) => {
  try {
    const savedJobs = await prisma.savedJob.findMany({
      where: { userId: req.user.id },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, logoUrl: true, location: true, isVerified: true } },
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { savedJobs } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch saved jobs.' });
  }
};

// POST /api/users/saved-jobs/:jobId (job seeker)
const saveJob = async (req, res) => {
  try {
    const now = new Date();
    const job = await prisma.job.findFirst({
      where: {
        id: req.params.jobId,
        status: 'APPROVED',
        OR: [{ deadline: null }, { deadline: { gte: now } }],
        company: { isVerified: true, status: 'VERIFIED' },
      },
      select: { id: true },
    });
    if (!job) return res.status(404).json({ success: false, message: 'This vacancy is not available to save.' });

    const savedJob = await prisma.savedJob.upsert({
      where: { userId_jobId: { userId: req.user.id, jobId: job.id } },
      update: {},
      create: { userId: req.user.id, jobId: job.id },
    });
    return res.status(201).json({ success: true, message: 'Vacancy saved.', data: { savedJob } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to save vacancy.' });
  }
};

// DELETE /api/users/saved-jobs/:jobId (job seeker)
const removeSavedJob = async (req, res) => {
  try {
    const result = await prisma.savedJob.deleteMany({
      where: { userId: req.user.id, jobId: req.params.jobId },
    });
    if (!result.count) return res.status(404).json({ success: false, message: 'Saved vacancy not found.' });
    return res.json({ success: true, message: 'Vacancy removed from saved jobs.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to remove saved vacancy.' });
  }
};

// --- ADMIN user management ---

// GET /api/users (admin)
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const pageNumber = Number(page);
    const pageSize = Number(limit);
    const isActive = req.query.isActive;

    if (!Number.isInteger(pageNumber) || pageNumber < 1
      || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 50.' });
    }
    if (role && !['ADMIN', 'EMPLOYER', 'JOB_SEEKER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid user role filter.' });
    }
    if (isActive !== undefined && !['true', 'false'].includes(isActive)) {
      return res.status(400).json({ success: false, message: 'Invalid account status filter.' });
    }
    const skip = (pageNumber - 1) * pageSize;

    const where = {
      ...(role && { role }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
      ...(search && {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, isActive: true, createdAt: true,
          company: { select: { name: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        users,
        pagination: { page: pageNumber, limit: pageSize, total, pages: Math.ceil(total / pageSize) },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

// PATCH /api/users/:id/status (admin)
const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot change your own account status.' });
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Account status must be true or false.' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({ where: { id } });
      if (!current) return null;
      if (current.role === 'ADMIN') return { error: 'ADMIN_ACCOUNT' };
      const nextIsActive = isActive === undefined ? !current.isActive : isActive;
      const user = await tx.user.update({
        where: { id },
        data: { isActive: nextIsActive },
        select: { id: true, email: true, isActive: true, role: true },
      });
      await writeAudit(tx, req, {
        action: nextIsActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
        entityType: 'USER',
        entityId: id,
        previousData: { isActive: current.isActive },
        newData: { isActive: user.isActive, role: user.role },
      });
      return { user };
    });

    if (!updated) return res.status(404).json({ success: false, message: 'User not found.' });
    if (updated.error === 'ADMIN_ACCOUNT') {
      return res.status(403).json({ success: false, message: 'Super Admin accounts cannot be suspended through user management.' });
    }
    return res.json({
      success: true,
      message: `User ${updated.user.isActive ? 'reactivated' : 'suspended'} successfully.`,
      data: { user: updated.user },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update user status.' });
  }
};

// DELETE /api/users/:id (admin)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot suspend your own account.' });
    }
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({ where: { id } });
      if (!current) return null;
      if (current.role === 'ADMIN') return { error: 'ADMIN_ACCOUNT' };
      const user = await tx.user.update({ where: { id }, data: { isActive: false } });
      await writeAudit(tx, req, {
        action: 'USER_SUSPENDED',
        entityType: 'USER',
        entityId: id,
        reason: 'Suspended through the legacy account-removal endpoint.',
        previousData: { isActive: current.isActive },
        newData: { isActive: user.isActive, role: user.role },
      });
      return { user };
    });
    if (!result) return res.status(404).json({ success: false, message: 'User not found.' });
    if (result.error === 'ADMIN_ACCOUNT') {
      return res.status(403).json({ success: false, message: 'Super Admin accounts cannot be suspended through user management.' });
    }
    return res.json({ success: true, message: 'User suspended. Account data and recruitment history were preserved.', data: { user: { id, isActive: false } } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadCV,
  downloadCV,
  deleteCV,
  getSavedJobs,
  saveJob,
  removeSavedJob,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
};
