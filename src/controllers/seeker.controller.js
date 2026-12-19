const prisma = require('../utils/prisma');
const { notifyMatchingJobAlerts } = require('../utils/seeker-notifications');

const recordConfig = {
  education: {
    model: 'educationRecord',
    required: ['institution', 'qualification'],
    text: ['institution', 'qualification', 'fieldOfStudy', 'details'],
    dates: ['startDate', 'completionDate'],
    booleans: ['isCurrent'],
  },
  experience: {
    model: 'workExperience',
    required: ['organization', 'jobTitle'],
    text: ['organization', 'jobTitle', 'responsibilities'],
    dates: ['startDate', 'endDate'],
    booleans: ['isCurrent'],
  },
  certification: {
    model: 'certification',
    required: ['name'],
    text: ['name', 'issuingOrganization', 'credentialUrl'],
    dates: ['issuedAt', 'expiresAt'],
    booleans: [],
  },
  skill: {
    model: 'seekerSkill',
    required: ['name'],
    text: ['name'],
    dates: [],
    booleans: [],
  },
};

const parseDate = (value, field, errors) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') {
    errors.push(`${field} must be a date string.`);
    return null;
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) errors.push(`${field} must be a valid date.`);
  return parsed;
};

const normalizeRecord = (type, input) => {
  const config = recordConfig[type];
  if (!config) return { error: 'Invalid profile record type.' };
  const errors = [];
  const data = {};

  for (const field of config.text) {
    const value = input[field];
    if (config.required.includes(field) && (typeof value !== 'string' || !value.trim())) {
      errors.push(`${field} is required.`);
      continue;
    }
    if (value !== undefined) {
      if (typeof value !== 'string') {
        errors.push(`${field} must be text.`);
        continue;
      }
      const trimmed = value.trim();
      if (trimmed.length > 5000) errors.push(`${field} must be 5000 characters or fewer.`);
      data[field] = trimmed || null;
    }
  }

  for (const field of config.dates) {
    if (input[field] !== undefined) data[field] = parseDate(input[field], field, errors);
  }
  for (const field of config.booleans) {
    if (input[field] !== undefined) {
      if (typeof input[field] !== 'boolean') errors.push(`${field} must be true or false.`);
      else data[field] = input[field];
    }
  }

  if (data.isCurrent === true) {
    if (type === 'education') data.completionDate = null;
    if (type === 'experience') data.endDate = null;
  }
  const start = data.startDate;
  const finish = type === 'education' ? data.completionDate : data.endDate;
  if (start && finish && finish < start) errors.push('The end date must be on or after the start date.');
  if (type === 'certification' && data.expiresAt && data.issuedAt && data.expiresAt < data.issuedAt) {
    errors.push('The expiry date must be on or after the issue date.');
  }
  if (type === 'certification' && data.credentialUrl) {
    try {
      const url = new URL(data.credentialUrl);
      if (!['http:', 'https:'].includes(url.protocol)) errors.push('Credential URL must use HTTP or HTTPS.');
    } catch {
      errors.push('Credential URL must be a valid URL.');
    }
  }

  return errors.length ? { errors } : { data };
};

const getRecords = async (req, res) => {
  const config = recordConfig[req.params.type];
  if (!config) return res.status(400).json({ success: false, message: 'Invalid profile record type.' });
  try {
    const records = await prisma[config.model].findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { records } });
  } catch (error) {
    console.error('Get seeker records error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch profile records.' });
  }
};

const createRecord = async (req, res) => {
  const normalized = normalizeRecord(req.params.type, req.body);
  if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
  if (normalized.errors) return res.status(400).json({ success: false, message: normalized.errors.join(' ') });
  try {
    const record = await prisma[recordConfig[req.params.type].model].create({
      data: { ...normalized.data, userId: req.user.id },
    });
    return res.status(201).json({ success: true, message: 'Profile record added.', data: { record } });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'This skill is already in your profile.' });
    console.error('Create seeker record error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add profile record.' });
  }
};

const updateRecord = async (req, res) => {
  const normalized = normalizeRecord(req.params.type, req.body);
  if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
  if (normalized.errors) return res.status(400).json({ success: false, message: normalized.errors.join(' ') });
  try {
    const model = prisma[recordConfig[req.params.type].model];
    const result = await model.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: normalized.data,
    });
    if (!result.count) return res.status(404).json({ success: false, message: 'Profile record not found.' });
    const record = await model.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    return res.json({ success: true, message: 'Profile record updated.', data: { record } });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'This skill is already in your profile.' });
    console.error('Update seeker record error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile record.' });
  }
};

const deleteRecord = async (req, res) => {
  const config = recordConfig[req.params.type];
  if (!config) return res.status(400).json({ success: false, message: 'Invalid profile record type.' });
  try {
    const result = await prisma[config.model].deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!result.count) return res.status(404).json({ success: false, message: 'Profile record not found.' });
    return res.json({ success: true, message: 'Profile record deleted.' });
  } catch (error) {
    console.error('Delete seeker record error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete profile record.' });
  }
};

const normalizeJobAlert = async (input) => {
  if ((input.keyword !== undefined && typeof input.keyword !== 'string')
    || (input.location !== undefined && typeof input.location !== 'string')) {
    return { error: 'Keyword and location must be text.' };
  }
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const jobType = input.jobType || null;
  const categoryId = input.categoryId || null;
  const validJobTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE'];
  if (keyword.length > 100 || location.length > 100) return { error: 'Keyword and location must be 100 characters or fewer.' };
  if (categoryId && typeof categoryId !== 'string') return { error: 'Select a valid job category.' };
  if (jobType && !validJobTypes.includes(jobType)) return { error: 'Select a valid employment type.' };
  if (categoryId && !(await prisma.jobCategory.findFirst({ where: { id: categoryId, isActive: true }, select: { id: true } }))) {
    return { error: 'Select an active job category.' };
  }
  if (!keyword && !location && !jobType && !categoryId) return { error: 'Add at least one job alert filter.' };
  if (input.isActive !== undefined && typeof input.isActive !== 'boolean') return { error: 'Alert status must be true or false.' };
  return { data: { keyword: keyword || null, location: location || null, jobType, categoryId, ...(input.isActive !== undefined && { isActive: input.isActive }) } };
};

const getJobAlerts = async (req, res) => {
  try {
    const alerts = await prisma.jobAlert.findMany({
      where: { userId: req.user.id },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { alerts } });
  } catch (error) {
    console.error('Get job alerts error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch job alerts.' });
  }
};

const createJobAlert = async (req, res) => {
  try {
    const normalized = await normalizeJobAlert(req.body);
    if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
    const alert = await prisma.jobAlert.create({ data: { ...normalized.data, userId: req.user.id } });
    return res.status(201).json({ success: true, message: 'Job alert created.', data: { alert } });
  } catch (error) {
    console.error('Create job alert error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create job alert.' });
  }
};

const updateJobAlert = async (req, res) => {
  try {
    const normalized = await normalizeJobAlert(req.body);
    if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
    const result = await prisma.jobAlert.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: normalized.data,
    });
    if (!result.count) return res.status(404).json({ success: false, message: 'Job alert not found.' });
    const alert = await prisma.jobAlert.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { category: { select: { id: true, name: true } } },
    });
    return res.json({ success: true, message: 'Job alert updated.', data: { alert } });
  } catch (error) {
    console.error('Update job alert error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update job alert.' });
  }
};

const deleteJobAlert = async (req, res) => {
  try {
    const result = await prisma.jobAlert.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    if (!result.count) return res.status(404).json({ success: false, message: 'Job alert not found.' });
    return res.json({ success: true, message: 'Job alert deleted.' });
  } catch (error) {
    console.error('Delete job alert error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete job alert.' });
  }
};

const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.notification.count({ where: { userId: req.user.id, readAt: null } }),
    ]);
    return res.json({ success: true, data: { notifications, unreadCount } });
  } catch (error) {
    console.error('Get notifications error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications.' });
  }
};

const getUnreadNotificationCount = async (req, res) => {
  try {
    const unreadCount = await prisma.notification.count({ where: { userId: req.user.id, readAt: null } });
    return res.json({ success: true, data: { unreadCount } });
  } catch (error) {
    console.error('Get unread notification count error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notification count.' });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    if (!result.count) {
      const notification = await prisma.notification.findFirst({ where: { id: req.params.id, userId: req.user.id }, select: { id: true } });
      if (!notification) return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const result = await prisma.notification.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!result.count) return res.status(404).json({ success: false, message: 'Notification not found.' });
    return res.json({ success: true, message: 'Notification deleted.' });
  } catch (error) {
    console.error('Delete notification error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete notification.' });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
};

module.exports = {
  getRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  getJobAlerts,
  createJobAlert,
  updateJobAlert,
  deleteJobAlert,
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  deleteNotification,
  markAllNotificationsRead,
};
