const { v4: uuidv4 } = require('uuid');
const prisma = require('../utils/prisma');
const { createNotification } = require('../utils/seeker-notifications');
const { sendNoticeEmail } = require('../utils/email');

const getEmployerReports = async (req, res) => {
  if (!req.user.company) return res.json({ success: true, data: { totals: {}, monthly: [], vacancies: [] } });
  try {
    const companyId = req.user.company.id;
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const [jobs, applications, interviews] = await Promise.all([
      prisma.job.findMany({
        where: { companyId },
        select: {
          id: true, title: true, status: true, viewCount: true, createdAt: true, deadline: true,
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.application.findMany({
        where: { job: { companyId }, createdAt: { gte: start } },
        select: { createdAt: true, status: true },
      }),
      prisma.interview.count({ where: { application: { job: { companyId } }, status: 'SCHEDULED', scheduledAt: { gte: now } } }),
    ]);
    const monthly = Array.from({ length: 12 }, (_, index) => {
      const monthStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
      const monthEnd = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1));
      const monthApplications = applications.filter((application) => application.createdAt >= monthStart && application.createdAt < monthEnd);
      return {
        month: monthStart.toLocaleString('en', { month: 'short', timeZone: 'UTC' }),
        year: monthStart.getUTCFullYear(),
        applications: monthApplications.length,
        hired: monthApplications.filter((application) => application.status === 'HIRED').length,
      };
    });
    const totals = {
      vacancies: jobs.length,
      published: jobs.filter((job) => job.status === 'APPROVED' && (!job.deadline || job.deadline >= now)).length,
      drafts: jobs.filter((job) => job.status === 'DRAFT').length,
      expired: jobs.filter((job) => job.status === 'APPROVED' && job.deadline && job.deadline < now).length,
      applicants: jobs.reduce((sum, job) => sum + job._count.applications, 0),
      views: jobs.reduce((sum, job) => sum + job.viewCount, 0),
      scheduledInterviews: interviews,
      hired: applications.filter((application) => application.status === 'HIRED').length,
    };
    return res.json({ success: true, data: { totals, monthly, vacancies: jobs } });
  } catch (error) {
    console.error('Get employer reports error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load employer reports.' });
  }
};

const getEmployerSubscriptions = async (req, res) => {
  if (!req.user.company) return res.json({ success: true, data: { plans: [], subscriptions: [], payments: [] } });
  try {
    const [plans, subscriptions, payments] = await Promise.all([
      prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } }),
      prisma.institutionSubscription.findMany({
        where: { companyId: req.user.company.id },
        include: { plan: true, payments: { orderBy: { createdAt: 'desc' } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({
        where: { companyId: req.user.company.id },
        include: { plan: { select: { name: true } }, company: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return res.json({ success: true, data: { plans, subscriptions, payments } });
  } catch (error) {
    console.error('Get employer subscriptions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load subscription and payment history.' });
  }
};

const requestEmployerSubscription = async (req, res) => {
  const { planId } = req.body;
  if (!req.user.company) return res.status(400).json({ success: false, message: 'Create your institution profile before selecting a subscription.' });
  if (typeof planId !== 'string' || !planId) return res.status(400).json({ success: false, message: 'Choose a subscription plan.' });
  try {
    const plan = await prisma.subscriptionPlan.findFirst({ where: { id: planId, isActive: true } });
    if (!plan) return res.status(404).json({ success: false, message: 'Subscription plan not found or inactive.' });
    const pending = await prisma.institutionSubscription.findFirst({
      where: { companyId: req.user.company.id, status: 'PENDING' },
    });
    if (pending) return res.status(409).json({ success: false, message: 'A subscription request is already awaiting payment confirmation.' });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + plan.vacancyDurationDays * 24 * 60 * 60 * 1000);
    const result = await prisma.$transaction(async (tx) => {
      if (plan.price === 0) {
        await tx.institutionSubscription.updateMany({
          where: { companyId: req.user.company.id, status: 'ACTIVE' },
          data: { status: 'EXPIRED' },
        });
      }
      const subscription = await tx.institutionSubscription.create({
        data: {
          companyId: req.user.company.id,
          planId: plan.id,
          status: plan.price === 0 ? 'ACTIVE' : 'PENDING',
          startsAt: now,
          expiresAt,
        },
        include: { plan: true },
      });
      let payment = null;
      if (plan.price > 0) {
        payment = await tx.payment.create({
          data: {
            companyId: req.user.company.id,
            subscriptionId: subscription.id,
            planId: plan.id,
            amount: plan.price,
            currency: plan.currency,
            status: 'PENDING',
            transactionRef: `MANUAL-${uuidv4()}`,
            provider: 'MANUAL',
          },
        });
      } else {
        await createNotification(tx, {
          userId: req.user.id,
          type: 'SUBSCRIPTION',
          title: 'Free subscription activated',
          body: `Your ${plan.name} plan is active until ${expiresAt.toLocaleDateString()}.`,
          link: '/employer/subscription',
        });
      }
      return { subscription, payment };
    });
    await sendNoticeEmail({
      to: req.user.email,
      subject: plan.price === 0 ? 'Subscription activated' : 'Subscription payment request received',
      heading: plan.price === 0 ? 'Your subscription is active' : 'Your subscription is awaiting payment review',
      lines: [
        `Hello ${req.user.firstName},`,
        plan.price === 0
          ? `Your ${plan.name} plan is active until ${expiresAt.toLocaleDateString()}.`
          : `Your ${plan.name} plan remains pending until an administrator confirms your manual payment.`,
      ],
      action: { label: 'View subscription', url: `${process.env.FRONTEND_URL}/employer/subscription` },
    });
    return res.status(201).json({
      success: true,
      message: plan.price === 0
        ? 'Free subscription activated.'
        : 'Manual payment review requested. No payment has been processed; the subscription remains pending until an administrator confirms payment.',
      data: result,
    });
  } catch (error) {
    console.error('Request employer subscription error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create subscription request.' });
  }
};

const getEmployerSettings = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, firstName: true, lastName: true, notificationPreferences: true, accountClosureRequestedAt: true },
    });
    return res.json({ success: true, data: { settings: user } });
  } catch (error) {
    console.error('Get employer settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load employer settings.' });
  }
};

const updateEmployerSettings = async (req, res) => {
  const allowed = ['applications', 'messages', 'interviews', 'institutionUpdates'];
  const preferences = req.body.notificationPreferences;
  if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)
    || Object.keys(preferences).some((key) => !allowed.includes(key))
    || Object.values(preferences).some((value) => typeof value !== 'boolean')) {
    return res.status(400).json({ success: false, message: 'Notification preferences contain invalid values.' });
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { notificationPreferences: preferences },
      select: { id: true, notificationPreferences: true },
    });
    return res.json({ success: true, message: 'Notification preferences saved.', data: { settings: user } });
  } catch (error) {
    console.error('Update employer settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save notification preferences.' });
  }
};

module.exports = {
  getEmployerReports,
  getEmployerSubscriptions,
  requestEmployerSubscription,
  getEmployerSettings,
  updateEmployerSettings,
};
