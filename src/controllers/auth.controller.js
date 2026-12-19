const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { generateToken } = require('../utils/jwt');

const authenticatedUserInclude = {
  company: {
    select: {
      id: true, userId: true, name: true, description: true, website: true,
      location: true, industry: true, logoUrl: true, size: true, foundedYear: true,
      organizationType: true, address: true, contactEmail: true, contactPhone: true,
      isVerified: true, status: true, verificationReason: true, verifiedAt: true,
    },
  },
  jobSeekerProfile: true,
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const {
      email,
      password,
      confirmPassword,
      firstName,
      lastName,
      role,
      phone,
      country,
      termsAccepted,
      privacyAccepted,
    } = req.body;

    // Only allow EMPLOYER and JOB_SEEKER registration (ADMIN created separately)
    const allowedRoles = ['EMPLOYER', 'JOB_SEEKER'];
    const userRole = allowedRoles.includes(role) ? role : 'JOB_SEEKER';
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (userRole === 'JOB_SEEKER'
      && (!String(phone || '').trim() || !String(country || '').trim()
        || termsAccepted !== true || privacyAccepted !== true)) {
      return res.status(400).json({
        success: false,
        message: 'Phone, country, and acceptance of the Terms and Privacy Policy are required.',
      });
    }

    // Check existing user
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: userRole,
        ...(userRole === 'JOB_SEEKER' && {
          termsAcceptedAt: new Date(),
          privacyAcceptedAt: new Date(),
        }),
        ...(userRole === 'JOB_SEEKER' && {
          jobSeekerProfile: { create: { phone: String(phone).trim(), country: String(country).trim() } },
        }),
      },
      include: { company: true, jobSeekerProfile: true },
    });

    user.password = undefined;

    const token = generateToken({ id: user.id, email: user.email, role: user.role });

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: { user, token },
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Registration failed.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: authenticatedUserInclude,
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    user.password = undefined;

    const token = generateToken({ id: user.id, email: user.email, role: user.role });

    return res.json({
      success: true,
      message: 'Login successful.',
      data: { user, token },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Login failed.' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: authenticatedUserInclude,
    });
    user.password = undefined;
    return res.json({ success: true, data: { user } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch profile.' });
  }
};

// PATCH /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

    return res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to change password.' });
  }
};

const updateAccountProfile = async (req, res) => {
  const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
  const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
  if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80) {
    return res.status(400).json({ success: false, message: 'First and last names are required and must be 80 characters or fewer.' });
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { firstName, lastName },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });
    return res.json({ success: true, message: 'Account details updated.', data: { user } });
  } catch (error) {
    console.error('Update account profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update account details.' });
  }
};

module.exports = { register, login, getMe, changePassword, updateAccountProfile };
