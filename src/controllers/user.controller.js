const prisma = require('../utils/prisma');
const path = require('path');
const fs = require('fs');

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
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      ...(role && { role }),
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
        take: parseInt(limit),
      }),
      prisma.user.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        users,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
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

    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account.' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, email: true, isActive: true, role: true },
    });

    return res.json({
      success: true,
      message: `User ${updated.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { user: updated },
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
      return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
    }
    await prisma.user.delete({ where: { id } });
    return res.json({ success: true, message: 'User deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
};

module.exports = { getProfile, updateProfile, uploadCV, getAllUsers, toggleUserStatus, deleteUser };
