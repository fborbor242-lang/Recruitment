const bcrypt = require('bcryptjs');
const { createHash, randomBytes, randomInt } = require('crypto');
const prisma = require('../utils/prisma');
const { generateToken } = require('../utils/jwt');
const { sendActionEmail, sendLoginOtpEmail } = require('../utils/email');

const hashActionToken = (token) => createHash('sha256').update(token).digest('hex');

const issueActionToken = async (user, purpose) => {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + (purpose === 'EMAIL_VERIFICATION' ? 24 : 1) * 60 * 60 * 1000);
  await prisma.emailActionToken.upsert({
    where: { userId_purpose: { userId: user.id, purpose } },
    update: { tokenHash: hashActionToken(token), expiresAt, createdAt: new Date() },
    create: { userId: user.id, purpose, tokenHash: hashActionToken(token), expiresAt },
  });
  await sendActionEmail({ to: user.email, firstName: user.firstName, token, purpose });
};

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

    await issueActionToken(user, 'EMAIL_VERIFICATION');

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Check your email to verify your account.',
      data: { email: user.email },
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

    const now = new Date();
    const currentOtp = await prisma.emailActionToken.findUnique({
      where: { userId_purpose: { userId: user.id, purpose: 'LOGIN_OTP' } },
    });
    if (currentOtp && currentOtp.expiresAt > now && currentOtp.createdAt > new Date(now.getTime() - 60 * 1000)
      && currentOtp.attempts < 5) {
      return res.json({
        success: true,
        code: 'OTP_REQUIRED',
        message: 'A sign-in code was recently sent. Check your email.',
        data: { challengeId: currentOtp.id },
      });
    }

    const code = String(randomInt(0, 100000000)).padStart(8, '0');
    const tokenHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    const challenge = await prisma.emailActionToken.upsert({
      where: { userId_purpose: { userId: user.id, purpose: 'LOGIN_OTP' } },
      update: { tokenHash, expiresAt, attempts: 0, createdAt: now },
      create: {
        userId: user.id,
        purpose: 'LOGIN_OTP',
        tokenHash,
        expiresAt,
        attempts: 0,
      },
    });
    const emailSent = await sendLoginOtpEmail({
      to: user.email,
      firstName: user.firstName,
      code,
    });
    if (!emailSent) {
      await prisma.emailActionToken.deleteMany({ where: { id: challenge.id } });
      return res.status(503).json({
        success: false,
        message: 'Unable to send a sign-in code right now. Please try again later.',
      });
    }

    return res.json({
      success: true,
      code: 'OTP_REQUIRED',
      message: 'A sign-in code was sent to your email.',
      data: { challengeId: challenge.id },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Login failed.' });
  }
};

const verifyLoginOtp = async (req, res) => {
  const { challengeId, code } = req.body;
  if (typeof code !== 'string' || !/^\d{8}$/.test(code)) {
    return res.status(400).json({ success: false, message: 'Enter the 8-digit sign-in code.' });
  }

  try {
    const challenge = await prisma.emailActionToken.findFirst({
      where: { id: challengeId, purpose: 'LOGIN_OTP' },
    });
    if (!challenge || challenge.expiresAt <= new Date() || challenge.attempts >= 5) {
      if (challenge) await prisma.emailActionToken.deleteMany({ where: { id: challenge.id } });
      return res.status(400).json({ success: false, message: 'The sign-in code is invalid or expired. Sign in again to request a new code.' });
    }

    const codeMatches = await bcrypt.compare(code, challenge.tokenHash);
    if (!codeMatches) {
      await prisma.emailActionToken.updateMany({
        where: { id: challenge.id, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      });
      const updatedChallenge = await prisma.emailActionToken.findUnique({ where: { id: challenge.id } });
      if (updatedChallenge?.attempts >= 5) {
        await prisma.emailActionToken.deleteMany({ where: { id: challenge.id } });
      }
      return res.status(400).json({ success: false, message: 'The sign-in code is incorrect or expired.' });
    }

    const user = await prisma.$transaction(async (tx) => {
      const activeUser = await tx.user.findUnique({
        where: { id: challenge.userId },
        select: { isActive: true },
      });
      if (!activeUser?.isActive) return null;
      const consumed = await tx.emailActionToken.deleteMany({
        where: {
          id: challenge.id,
          purpose: 'LOGIN_OTP',
          attempts: { lt: 5 },
          expiresAt: { gt: new Date() },
        },
      });
      if (!consumed.count) return null;
      const verifiedUser = await tx.user.update({
        where: { id: challenge.userId },
        data: { emailVerifiedAt: new Date() },
        include: authenticatedUserInclude,
      });
      await tx.emailActionToken.deleteMany({
        where: { userId: challenge.userId, purpose: 'EMAIL_VERIFICATION' },
      });
      return verifiedUser;
    });
    if (!user) {
      return res.status(400).json({ success: false, message: 'The sign-in code is invalid or expired. Sign in again to request a new code.' });
    }

    user.password = undefined;
    const token = generateToken({ id: user.id, email: user.email, role: user.role });
    return res.json({ success: true, message: 'Login successful.', data: { user, token } });
  } catch (error) {
    console.error('Verify login code error:', error);
    return res.status(500).json({ success: false, message: 'Unable to verify the sign-in code.' });
  }
};

const requestEmailVerification = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && !user.emailVerifiedAt && user.isActive) {
      const recentToken = await prisma.emailActionToken.findUnique({
        where: { userId_purpose: { userId: user.id, purpose: 'EMAIL_VERIFICATION' } },
      });
      if (!recentToken || recentToken.createdAt < new Date(Date.now() - 60 * 1000)) {
        await issueActionToken(user, 'EMAIL_VERIFICATION');
      }
    }
    return res.json({ success: true, message: 'If that account needs verification, a link will be sent to its email address.' });
  } catch (error) {
    console.error('Request email verification error:', error);
    return res.status(500).json({ success: false, message: 'Unable to process the verification request.' });
  }
};

const verifyEmail = async (req, res) => {
  const token = String(req.body.token || '');
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ success: false, message: 'The verification link is invalid or expired.' });
  }
  try {
    const result = await prisma.$transaction(async (tx) => {
      const actionToken = await tx.emailActionToken.findUnique({
        where: { tokenHash: hashActionToken(token) },
      });
      if (!actionToken || actionToken.purpose !== 'EMAIL_VERIFICATION' || actionToken.expiresAt <= new Date()) return false;
      const consumed = await tx.emailActionToken.deleteMany({ where: { id: actionToken.id } });
      if (!consumed.count) return false;
      await tx.user.update({
        where: { id: actionToken.userId },
        data: { emailVerifiedAt: new Date() },
      });
      await tx.emailActionToken.deleteMany({
        where: { userId: actionToken.userId, purpose: 'EMAIL_VERIFICATION' },
      });
      return true;
    });
    if (!result) return res.status(400).json({ success: false, message: 'The verification link is invalid or expired.' });
    return res.json({ success: true, message: 'Email verified. You can now sign in.' });
  } catch (error) {
    console.error('Verify email error:', error);
    return res.status(500).json({ success: false, message: 'Unable to verify this email address.' });
  }
};

const requestPasswordReset = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.isActive) {
      const recentToken = await prisma.emailActionToken.findUnique({
        where: { userId_purpose: { userId: user.id, purpose: 'PASSWORD_RESET' } },
      });
      if (!recentToken || recentToken.createdAt < new Date(Date.now() - 60 * 1000)) {
        await issueActionToken(user, 'PASSWORD_RESET');
      }
    }
    return res.json({ success: true, message: 'If an active account uses that email, a password reset link will be sent.' });
  } catch (error) {
    console.error('Request password reset error:', error);
    return res.status(500).json({ success: false, message: 'Unable to process the password reset request.' });
  }
};

const resetPassword = async (req, res) => {
  const token = String(req.body.token || '');
  const password = req.body.password;
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ success: false, message: 'The reset link is invalid or expired.' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await prisma.$transaction(async (tx) => {
      const actionToken = await tx.emailActionToken.findUnique({
        where: { tokenHash: hashActionToken(token) },
      });
      if (!actionToken || actionToken.purpose !== 'PASSWORD_RESET' || actionToken.expiresAt <= new Date()) return false;
      const consumed = await tx.emailActionToken.deleteMany({ where: { id: actionToken.id } });
      if (!consumed.count) return false;
      await tx.user.update({ where: { id: actionToken.userId }, data: { password: hashedPassword } });
      await tx.emailActionToken.deleteMany({
        where: { userId: actionToken.userId, purpose: 'PASSWORD_RESET' },
      });
      return true;
    });
    if (!result) return res.status(400).json({ success: false, message: 'The reset link is invalid or expired.' });
    return res.json({ success: true, message: 'Password updated. You can now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Unable to reset your password.' });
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

module.exports = {
  register,
  login,
  getMe,
  changePassword,
  updateAccountProfile,
  requestEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  verifyLoginOtp,
};
