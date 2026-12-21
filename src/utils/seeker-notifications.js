const preferenceForNotification = (type) => ({
  APPLICATION_SUBMITTED: 'applications',
  APPLICATION_STATUS: 'applications',
  APPLICATION_RECEIVED: 'applications',
  MESSAGE: 'messages',
  INTERVIEW: 'interviews',
  INSTITUTION_VERIFICATION: 'institutionUpdates',
  SUBSCRIPTION: 'institutionUpdates',
}[type]);

const createNotification = async (db, data) => {
  const preference = preferenceForNotification(data.type);
  if (preference) {
    const user = await db.user.findUnique({
      where: { id: data.userId },
      select: { notificationPreferences: true },
    });
    if (user?.notificationPreferences?.[preference] === false) return null;
  }
  return db.notification.create({ data });
};

const notifyMatchingJobAlerts = async (db, jobId) => {
  const job = await db.job.findUnique({
    where: { id: jobId },
    include: { category: { select: { id: true, name: true } }, company: { select: { name: true, isVerified: true, status: true } } },
  });
  if (!job || job.status !== 'APPROVED' || (job.deadline && job.deadline < new Date())
    || !job.company.isVerified || job.company.status !== 'VERIFIED') return;

  const alerts = await db.jobAlert.findMany({ where: { isActive: true } });
  const searchableText = `${job.title} ${job.description} ${job.requirements || ''}`.toLowerCase();
  const location = job.location.toLowerCase();
  const matches = alerts.filter((alert) => {
    if (alert.keyword && !searchableText.includes(alert.keyword.toLowerCase())) return false;
    if (alert.location && !location.includes(alert.location.toLowerCase())) return false;
    if (alert.jobType && alert.jobType !== job.jobType) return false;
    if (alert.categoryId && alert.categoryId !== job.categoryId) return false;
    return true;
  });

  await Promise.all(matches.map((alert) => db.notification.upsert({
    where: { dedupeKey: `job-alert:${alert.id}:${job.id}` },
    update: {},
    create: {
      userId: alert.userId,
      type: 'JOB_ALERT',
      title: 'A vacancy matches your job alert',
      body: `${job.title} at ${job.company.name || 'an institution'} matches your saved search.`,
      link: `/jobs/${job.id}`,
      dedupeKey: `job-alert:${alert.id}:${job.id}`,
    },
  })));
};

const notifyAdminsOfNewJob = async (db, job) => {
  const admins = await db.user.findMany({
    where: { role: 'ADMIN', isActive: true },
    select: { id: true },
  });
  if (!admins.length) return;

  const submittedAt = new Date(job.updatedAt || job.createdAt).getTime();
  const pendingReview = job.status === 'PENDING';
  await db.notification.createMany({
    data: admins.map(({ id }) => ({
      userId: id,
      type: 'NEW_JOB',
      title: pendingReview ? 'New vacancy submitted for review' : 'New vacancy published',
      body: pendingReview
        ? `${job.title} at ${job.company.name} is awaiting administrative review.`
        : `${job.title} at ${job.company.name} has been published.`,
      link: '/admin/jobs',
      dedupeKey: `new-job-admin:${job.id}:${submittedAt}:${id}`,
    })),
    skipDuplicates: true,
  });
};

const notifyJobSeekersOfNewJob = async (db, jobId) => {
  const job = await db.job.findUnique({
    where: { id: jobId },
    include: { company: { select: { name: true, isVerified: true, status: true } } },
  });
  if (!job || job.status !== 'APPROVED' || (job.deadline && job.deadline < new Date())
    || !job.company.isVerified || job.company.status !== 'VERIFIED') return;

  const seekers = await db.user.findMany({
    where: { role: 'JOB_SEEKER', isActive: true },
    select: { id: true, notificationPreferences: true },
  });
  const recipients = seekers.filter((seeker) => seeker.notificationPreferences?.jobAlerts !== false);
  if (!recipients.length) return;

  await db.notification.createMany({
    data: recipients.map(({ id }) => ({
      userId: id,
      type: 'NEW_JOB',
      title: 'New job opportunity',
      body: `${job.title} at ${job.company.name} is now open for applications.`,
      link: `/jobs/${job.id}`,
      dedupeKey: `new-job-seeker:${job.id}:${id}`,
    })),
    skipDuplicates: true,
  });
};

const notifyApplicationStatus = async (db, application, status) => {
  await createNotification(db, {
    userId: application.userId,
    type: 'APPLICATION_STATUS',
    title: 'Application status updated',
    body: `Your application for ${application.job.title} is now ${status.toLowerCase().replace('_', ' ')}.`,
    link: '/seeker/application-tracking',
  });
};

const notifyUnreadMessage = async (db, { recipientId, senderName, jobTitle, link }) => {
  await createNotification(db, {
    userId: recipientId,
    type: 'MESSAGE',
    title: 'New recruitment message',
    body: `${senderName} sent you a message about ${jobTitle}.`,
    link,
  });
};

const notifyInterview = async (db, { userId, jobTitle, scheduledAt }) => {
  await createNotification(db, {
    userId,
    type: 'INTERVIEW',
    title: 'Interview invitation',
    body: `An interview for ${jobTitle} was scheduled for ${new Date(scheduledAt).toLocaleString()}.`,
    link: '/seeker/interviews',
  });
};

module.exports = {
  createNotification,
  notifyMatchingJobAlerts,
  notifyAdminsOfNewJob,
  notifyJobSeekersOfNewJob,
  notifyApplicationStatus,
  notifyUnreadMessage,
  notifyInterview,
};
