const prisma = require('../utils/prisma');
const path = require('path');
const fs = require('fs');
const { writeAudit } = require('../utils/audit');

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
    const { headline, bio, phone, location, website, linkedIn, skills, experience, isAvailable } = req.body;

    const profile = await prisma.jobSeekerProfile.upsert({
      where: { userId: req.user.id },
      update: { headline, bio, phone, location, website, linkedIn, skills, experience: experience ? parseInt(experience) : 0, isAvailable },
      create: { userId: req.user.id, headline, bio, phone, location, website, linkedIn, skills, experience: experience ? parseInt(experience) : 0, isAvailable },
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

    // Delete old CV if exists
    const existing = await prisma.jobSeekerProfile.findUnique({ where: { userId: req.user.id } });
    if (existing?.cvUrl) {
      const oldPath = path.join(__dirname, '../../', existing.cvUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const cvUrl = `/uploads/cvs/${req.file.filename}`;

    const profile = await prisma.jobSeekerProfile.upsert({
      where: { userId: req.user.id },
      update: { cvUrl, cvFileName: req.file.originalname },
      create: { userId: req.user.id, cvUrl, cvFileName: req.file.originalname },
    });

    return res.json({ success: true, message: 'CV uploaded successfully.', data: { cvUrl, cvFileName: req.file.originalname } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to upload CV.' });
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

module.exports = { getProfile, updateProfile, uploadCV, getAllUsers, toggleUserStatus, deleteUser };
