const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');
const { createNotification } = require('../utils/seeker-notifications');
const { sendNoticeEmail } = require('../utils/email');
const VACANCY_MODERATION_KEY = 'VACANCY_MODERATION_ENABLED';

const getSystemSettings = async (req, res) => {
  try {
    const settings = await prisma.systemSetting.findMany();
    const values = Object.fromEntries(settings.map((setting) => [setting.key, setting.value]));
    const vacancyModerationSetting = values[VACANCY_MODERATION_KEY];
    return res.json({
      success: true,
      data: {
        settings: {
          vacancyModerationEnabled: vacancyModerationSetting ? vacancyModerationSetting === 'true' : true,
          platformName: values.PLATFORM_NAME || 'Liberia Job Portal',
          contactEmail: values.CONTACT_EMAIL || '',
          contactPhone: values.CONTACT_PHONE || '',
          homepageHeadline: values.HOMEPAGE_HEADLINE || '',
          homepageDescription: values.HOMEPAGE_DESCRIPTION || '',
          aboutContent: values.ABOUT_CONTENT || '',
          footerContent: values.FOOTER_CONTENT || '',
        },
      },
    });
  } catch (error) {
    console.error('Get system settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch system settings.' });
  }
};

const updateSystemSettings = async (req, res) => {
  const { vacancyModerationEnabled, platformName, contactEmail, contactPhone, homepageHeadline, homepageDescription, aboutContent, footerContent } = req.body;
  if (vacancyModerationEnabled !== undefined && typeof vacancyModerationEnabled !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Vacancy moderation setting must be true or false.' });
  }

  try {
    const setting = await prisma.$transaction(async (tx) => {
      const entries = [
        ['VACANCY_MODERATION_ENABLED', vacancyModerationEnabled, (value) => typeof value === 'boolean'],
        ['PLATFORM_NAME', platformName, (value) => typeof value === 'string'],
        ['CONTACT_EMAIL', contactEmail, (value) => typeof value === 'string'],
        ['CONTACT_PHONE', contactPhone, (value) => typeof value === 'string'],
        ['HOMEPAGE_HEADLINE', homepageHeadline, (value) => typeof value === 'string'],
        ['HOMEPAGE_DESCRIPTION', homepageDescription, (value) => typeof value === 'string'],
        ['ABOUT_CONTENT', aboutContent, (value) => typeof value === 'string'],
        ['FOOTER_CONTENT', footerContent, (value) => typeof value === 'string'],
      ].filter(([, value]) => value !== undefined);

      const previous = {};
      for (const [key, value, validator] of entries) {
        if (!validator(value)) throw new Error(`Invalid value for ${key}`);
        const current = await tx.systemSetting.findUnique({ where: { key } });
        previous[key] = current?.value ?? null;
        await tx.systemSetting.upsert({
          where: { key },
          create: { key, value: typeof value === 'boolean' ? String(value) : value, updatedById: req.user.id },
          update: { value: typeof value === 'boolean' ? String(value) : value, updatedById: req.user.id },
        });
      }
      await writeAudit(tx, req, {
        action: 'SYSTEM_SETTING_UPDATED',
        entityType: 'SYSTEM_SETTING',
        entityId: entries.map(([key]) => key).join(','),
        previousData: previous,
        newData: Object.fromEntries(entries.map(([key, value]) => [key, typeof value === 'boolean' ? value : value.trim()])),
      });
      return tx.systemSetting.findUnique({ where: { key: VACANCY_MODERATION_KEY } });
    });
    return res.json({
      success: true,
      data: {
        settings: {
          vacancyModerationEnabled: setting ? setting.value === 'true' : (vacancyModerationEnabled ?? true),
        },
      },
    });
  } catch (error) {
    console.error('Update system settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update system settings.' });
  }
};

const updateAdminProfile = async (req, res) => {
  const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
  const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
  if (!firstName || !lastName) {
    return res.status(400).json({ success: false, message: 'First and last name are required.' });
  }
  if (firstName.length > 80 || lastName.length > 80) {
    return res.status(400).json({ success: false, message: 'Names must be 80 characters or fewer.' });
  }

  try {
    const user = await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({ where: { id: req.user.id } });
      if (!current) return null;
      const updated = await tx.user.update({
        where: { id: req.user.id },
        data: { firstName, lastName },
        select: { id: true, email: true, firstName: true, lastName: true, role: true },
      });
      await writeAudit(tx, req, {
        action: 'ADMIN_PROFILE_UPDATED',
        entityType: 'USER',
        entityId: req.user.id,
        previousData: { firstName: current.firstName, lastName: current.lastName },
        newData: { firstName: updated.firstName, lastName: updated.lastName },
      });
      return updated;
    });
    if (!user) return res.status(404).json({ success: false, message: 'Administrator account not found.' });
    return res.json({ success: true, data: { user } });
  } catch (error) {
    console.error('Update admin profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update administrator profile.' });
  }
};

const listLocations = async (req, res) => {
  try {
    const locations = await prisma.location.findMany({
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
    return res.json({ success: true, data: { locations } });
  } catch (error) {
    console.error('List locations error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch locations.' });
  }
};

const upsertLocation = async (req, res) => {
  const { name, code, type, parentId, isActive = true } = req.body;
  const id = req.params.id || req.body.id;
  const types = ['COUNTRY', 'REGION', 'COUNTY', 'DISTRICT', 'CITY'];
  if (!name?.trim() || !types.includes(type)) {
    return res.status(400).json({ success: false, message: 'Location name and type are required.' });
  }
  try {
    const location = await prisma.$transaction(async (tx) => {
      const current = id ? await tx.location.findUnique({ where: { id } }) : null;
      if (id && !current) return null;
      const saved = id
        ? await tx.location.update({ where: { id }, data: { name: name.trim(), code: code?.trim() || null, type, parentId: parentId || null, isActive } })
        : await tx.location.create({ data: { name: name.trim(), code: code?.trim() || null, type, parentId: parentId || null, isActive } });
      await writeAudit(tx, req, {
        action: id ? 'LOCATION_UPDATED' : 'LOCATION_CREATED',
        entityType: 'LOCATION',
        entityId: saved.id,
        previousData: current ? { name: current.name, code: current.code, type: current.type, parentId: current.parentId, isActive: current.isActive } : null,
        newData: { name: saved.name, code: saved.code, type: saved.type, parentId: saved.parentId, isActive: saved.isActive },
      });
      return saved;
    });
    if (!location) return res.status(404).json({ success: false, message: 'Location not found.' });
    return res.json({ success: true, data: { location } });
  } catch (error) {
    console.error('Upsert location error:', error);
    return res.status(400).json({ success: false, message: error.code === 'P2002' ? 'This location already exists.' : 'Failed to save location.' });
  }
};

const listSubscriptionPlans = async (req, res) => {
  try {
    const [plans, subscriptions] = await Promise.all([
      prisma.subscriptionPlan.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.institutionSubscription.findMany({
        include: { company: { select: { id: true, name: true } }, plan: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    return res.json({ success: true, data: { plans, subscriptions } });
  } catch (error) {
    console.error('List subscriptions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch subscriptions.' });
  }
};

const upsertSubscriptionPlan = async (req, res) => {
  const { name, description, price, currency = 'USD', jobPostingLimit, vacancyDurationDays, featuredVacancies, isActive = true } = req.body;
  const id = req.params.id || req.body.id;
  if (!name?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ success: false, message: 'Plan name and a valid non-negative price are required.' });
  }
  const numeric = {
    jobPostingLimit: Number(jobPostingLimit || 0),
    vacancyDurationDays: Number(vacancyDurationDays || 30),
    featuredVacancies: Number(featuredVacancies || 0),
  };
  if (Object.values(numeric).some((value) => !Number.isInteger(value) || value < 0)) {
    return res.status(400).json({ success: false, message: 'Plan limits must be non-negative whole numbers.' });
  }
  try {
    const plan = await prisma.$transaction(async (tx) => {
      const data = { name: name.trim(), description: description?.trim() || null, price: Number(price), currency: String(currency).trim().toUpperCase(), ...numeric, isActive };
      const current = id ? await tx.subscriptionPlan.findUnique({ where: { id } }) : null;
      if (id && !current) return null;
      const saved = id ? await tx.subscriptionPlan.update({ where: { id }, data }) : await tx.subscriptionPlan.create({ data });
      await writeAudit(tx, req, {
        action: id ? 'SUBSCRIPTION_PLAN_UPDATED' : 'SUBSCRIPTION_PLAN_CREATED',
        entityType: 'SUBSCRIPTION_PLAN',
        entityId: saved.id,
        previousData: current,
        newData: data,
      });
      return saved;
    });
    if (!plan) return res.status(404).json({ success: false, message: 'Subscription plan not found.' });
    return res.json({ success: true, data: { plan } });
  } catch (error) {
    console.error('Upsert subscription plan error:', error);
    return res.status(400).json({ success: false, message: error.code === 'P2002' ? 'A plan with this name already exists.' : 'Failed to save subscription plan.' });
  }
};

const listPayments = async (req, res) => {
  try {
    const [payments, totals] = await Promise.all([
      prisma.payment.findMany({
        include: { company: { select: { id: true, name: true } }, plan: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.payment.groupBy({
        by: ['status'],
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);
    return res.json({ success: true, data: { payments, totals } });
  } catch (error) {
    console.error('List payments error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch payments.' });
  }
};

const updatePaymentStatus = async (req, res) => {
  const { status, confirmationReference, reason } = req.body;
  if (!['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Choose a valid payment decision.' });
  }
  const reference = typeof confirmationReference === 'string' ? confirmationReference.trim() : '';
  if (status === 'SUCCEEDED' && !reference) {
    return res.status(400).json({ success: false, message: 'Enter the external receipt or transaction reference after verifying payment.' });
  }
  if (reference.length > 150 || (reason !== undefined && (typeof reason !== 'string' || reason.length > 1000))) {
    return res.status(400).json({ success: false, message: 'Payment reference or decision note is too long.' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({
        where: { id: req.params.id },
        include: { subscription: { include: { plan: true } }, company: { select: { id: true, userId: true, name: true } } },
      });
      if (!current) return { error: 'NOT_FOUND' };
      if (current.status !== 'PENDING') return { error: 'CONFLICT' };
      if (current.provider !== 'MANUAL') return { error: 'NOT_MANUAL' };
      if (status === 'SUCCEEDED' && !current.subscription) return { error: 'NO_SUBSCRIPTION' };

      const payment = await tx.payment.update({
        where: { id: current.id },
        data: {
          status,
          ...(status === 'SUCCEEDED' && { transactionRef: reference }),
          ...(status === 'FAILED' && { failureReason: String(reason || 'Payment was not confirmed.').trim() }),
          ...(status === 'CANCELLED' && { failureReason: String(reason || 'Payment request cancelled.').trim() }),
        },
      });
      if (current.subscription) {
        if (status === 'SUCCEEDED') {
          const now = new Date();
          const expiresAt = new Date(now.getTime() + current.subscription.plan.vacancyDurationDays * 24 * 60 * 60 * 1000);
          await tx.institutionSubscription.updateMany({
            where: { companyId: current.companyId, status: 'ACTIVE', id: { not: current.subscription.id } },
            data: { status: 'EXPIRED' },
          });
          await tx.institutionSubscription.update({
            where: { id: current.subscription.id },
            data: { status: 'ACTIVE', startsAt: now, expiresAt },
          });
        } else {
          await tx.institutionSubscription.update({
            where: { id: current.subscription.id },
            data: { status: 'CANCELLED' },
          });
        }
      }
      await createNotification(tx, {
        userId: current.company.userId,
        type: 'SUBSCRIPTION',
        title: status === 'SUCCEEDED' ? 'Subscription payment confirmed' : 'Subscription payment not confirmed',
        body: status === 'SUCCEEDED'
          ? `Manual payment ${reference} was verified and your subscription is active.`
          : `Your manual subscription payment request was ${status.toLowerCase()}. ${String(reason || '').trim()}`,
        link: '/employer/subscription',
      });
      await writeAudit(tx, req, {
        action: `PAYMENT_${status}`,
        entityType: 'PAYMENT',
        entityId: payment.id,
        reason: reason || reference || null,
        previousData: { status: current.status, transactionRef: current.transactionRef },
        newData: { status: payment.status, transactionRef: payment.transactionRef },
      });
      const owner = await tx.user.findUnique({
        where: { id: current.company.userId },
        select: { email: true, firstName: true },
      });
      return { payment, owner };
    });
    if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Payment record not found.' });
    if (result.error === 'CONFLICT') return res.status(409).json({ success: false, message: 'Only pending payments can be reviewed.' });
    if (result.error === 'NOT_MANUAL') return res.status(409).json({ success: false, message: 'Only manual payment requests can be confirmed here.' });
    if (result.error === 'NO_SUBSCRIPTION') return res.status(409).json({ success: false, message: 'This payment is not linked to a subscription.' });
    if (result.owner) {
      await sendNoticeEmail({
        to: result.owner.email,
        subject: status === 'SUCCEEDED' ? 'Subscription payment confirmed' : 'Subscription payment update',
        heading: status === 'SUCCEEDED' ? 'Your subscription is active' : 'Your payment request was not approved',
        lines: [
          `Hello ${result.owner.firstName},`,
          status === 'SUCCEEDED'
            ? `Manual payment ${reference} was verified and your subscription is active.`
            : `Your manual payment request was ${status.toLowerCase()}. ${String(reason || '').trim()}`,
        ],
        action: { label: 'View subscription', url: `${process.env.FRONTEND_URL}/employer/subscription` },
      });
    }
    return res.json({ success: true, message: `Manual payment marked ${status.toLowerCase()}.`, data: { payment: result.payment } });
  } catch (error) {
    console.error('Update payment status error:', error);
    return res.status(500).json({ success: false, message: error.code === 'P2002' ? 'This transaction reference is already in use.' : 'Failed to update payment status.' });
  }
};

const listAnnouncements = async (req, res) => {
  try {
    const announcements = await prisma.announcement.findMany({
      include: { createdBy: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { announcements } });
  } catch (error) {
    console.error('List announcements error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch announcements.' });
  }
};

const upsertAnnouncement = async (req, res) => {
  const { title, body, audience = 'ALL', isActive = true, publishedAt, expiresAt } = req.body;
  const id = req.params.id || req.body.id;
  const audiences = ['ALL', 'EMPLOYER', 'JOB_SEEKER', 'SELECTED'];
  if (!title?.trim() || !body?.trim() || !audiences.includes(audience)) {
    return res.status(400).json({ success: false, message: 'Title, body, and a valid audience are required.' });
  }
  try {
    const announcement = await prisma.$transaction(async (tx) => {
      const current = id ? await tx.announcement.findUnique({ where: { id } }) : null;
      if (id && !current) return null;
      const data = {
        title: title.trim(),
        body: body.trim(),
        audience,
        isActive,
        publishedAt: publishedAt ? new Date(publishedAt) : (isActive ? new Date() : null),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      };
      const saved = id
        ? await tx.announcement.update({ where: { id }, data })
        : await tx.announcement.create({ data: { ...data, createdById: req.user.id } });
      await writeAudit(tx, req, {
        action: id ? 'ANNOUNCEMENT_UPDATED' : 'ANNOUNCEMENT_CREATED',
        entityType: 'ANNOUNCEMENT',
        entityId: saved.id,
        previousData: current,
        newData: data,
      });
      return saved;
    });
    if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' });
    return res.json({ success: true, data: { announcement } });
  } catch (error) {
    console.error('Upsert announcement error:', error);
    return res.status(400).json({ success: false, message: 'Failed to save announcement.' });
  }
};

const getPublicAnnouncements = async (req, res) => {
  try {
    const now = new Date();
    const audience = req.query.audience;
    const announcements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
          ...(audience ? [{ OR: [{ audience: 'ALL' }, { audience }] }] : []),
        ],
      },
      select: { id: true, title: true, body: true, audience: true, publishedAt: true, expiresAt: true },
      orderBy: { publishedAt: 'desc' },
    });
    return res.json({ success: true, data: { announcements } });
  } catch (error) {
    console.error('Get public announcements error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch announcements.' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 25);
    const { action, entityType, search } = req.query;

    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 100.' });
    }

    const where = {
      ...(action && { action }),
      ...(entityType && { entityType }),
      ...(search && {
        OR: [
          { action: { contains: search, mode: 'insensitive' } },
          { entityType: { contains: search, mode: 'insensitive' } },
          { entityId: { contains: search, mode: 'insensitive' } },
          { reason: { contains: search, mode: 'insensitive' } },
          { admin: { firstName: { contains: search, mode: 'insensitive' } } },
          { admin: { lastName: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        select: {
          id: true,
          adminRole: true,
          action: true,
          entityType: true,
          entityId: true,
          reason: true,
          previousData: true,
          newData: true,
          ipAddress: true,
          createdAt: true,
          admin: { select: { firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return res.json({
      success: true,
      data: { logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch audit logs.' });
  }
};

module.exports = {
  getAuditLogs,
  updateAdminProfile,
  getSystemSettings,
  updateSystemSettings,
  listLocations,
  upsertLocation,
  listSubscriptionPlans,
  upsertSubscriptionPlan,
  listPayments,
  updatePaymentStatus,
  listAnnouncements,
  upsertAnnouncement,
  getPublicAnnouncements,
};
