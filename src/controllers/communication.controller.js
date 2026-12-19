const prisma = require('../utils/prisma');
const { notifyInterview, notifyUnreadMessage } = require('../utils/seeker-notifications');

const getApplicationForParticipant = async (applicationId, user) => {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      userId: true,
      jobId: true,
      status: true,
      job: {
        select: {
          title: true,
          company: { select: { userId: true, name: true } },
        },
      },
    },
  });
  if (!application) return { error: 'NOT_FOUND' };

  const isSeeker = user.role === 'JOB_SEEKER' && application.userId === user.id;
  const isEmployer = user.role === 'EMPLOYER' && application.job.company.userId === user.id;
  if (!isSeeker && !isEmployer) return { error: 'FORBIDDEN' };
  return { application, isSeeker };
};

const getApplicationMessages = async (req, res) => {
  try {
    const access = await getApplicationForParticipant(req.params.id, req.user);
    if (access.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Application not found.' });
    if (access.error) return res.status(403).json({ success: false, message: 'You cannot access this recruitment conversation.' });

    await prisma.message.updateMany({
      where: { applicationId: req.params.id, recipientId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    const messages = await prisma.message.findMany({
      where: { applicationId: req.params.id },
      select: {
        id: true,
        senderId: true,
        recipientId: true,
        body: true,
        readAt: true,
        createdAt: true,
        sender: { select: { firstName: true, lastName: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return res.json({ success: true, data: { messages } });
  } catch (error) {
    console.error('Get recruitment messages error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load messages.' });
  }
};

const sendApplicationMessage = async (req, res) => {
  const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';
  if (!body) return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
  if (body.length > 4000) return res.status(400).json({ success: false, message: 'Message must be 4000 characters or fewer.' });

  try {
    const access = await getApplicationForParticipant(req.params.id, req.user);
    if (access.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Application not found.' });
    if (access.error) return res.status(403).json({ success: false, message: 'You cannot message this applicant.' });
    const { application } = access;
    const recipientId = access.isSeeker ? application.job.company.userId : application.userId;
    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          applicationId: application.id,
          senderId: req.user.id,
          recipientId,
          body,
        },
        select: {
          id: true,
          senderId: true,
          recipientId: true,
          body: true,
          readAt: true,
          createdAt: true,
          sender: { select: { firstName: true, lastName: true, role: true } },
        },
      });
      if (!access.isSeeker) {
        await notifyUnreadMessage(tx, {
          recipientId,
          senderName: `${req.user.firstName} ${req.user.lastName}`,
          jobTitle: application.job.title,
          link: `/seeker/messages?application=${application.id}`,
        });
      }
      return created;
    });
    return res.status(201).json({ success: true, message: 'Message sent.', data: { message } });
  } catch (error) {
    console.error('Send recruitment message error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
};

const getMyInterviews = async (req, res) => {
  try {
    const interviews = await prisma.interview.findMany({
      where: { application: { userId: req.user.id } },
      include: {
        application: {
          select: {
            id: true,
            status: true,
            job: {
              select: {
                id: true,
                title: true,
                company: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return res.json({ success: true, data: { interviews } });
  } catch (error) {
    console.error('Get seeker interviews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load interviews.' });
  }
};

const scheduleInterview = async (req, res) => {
  const { scheduledAt, location, meetingUrl, instructions } = req.body;
  const scheduledDate = new Date(scheduledAt);
  if (!Number.isFinite(scheduledDate.getTime()) || scheduledDate <= new Date()) {
    return res.status(400).json({ success: false, message: 'Choose a valid future interview date and time.' });
  }
  const interviewLocation = typeof location === 'string' ? location.trim() : '';
  const interviewUrl = typeof meetingUrl === 'string' ? meetingUrl.trim() : '';
  const interviewInstructions = typeof instructions === 'string' ? instructions.trim() : '';
  if (!interviewLocation && !interviewUrl) {
    return res.status(400).json({ success: false, message: 'Provide an interview location or meeting link.' });
  }
  if (interviewLocation.length > 500 || interviewInstructions.length > 2000) {
    return res.status(400).json({ success: false, message: 'Location or instructions exceed the maximum length.' });
  }
  if (interviewUrl) {
    try {
      const parsed = new URL(interviewUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
    } catch {
      return res.status(400).json({ success: false, message: 'Meeting link must be a valid HTTP or HTTPS URL.' });
    }
  }

  try {
    const access = await getApplicationForParticipant(req.params.id, req.user);
    if (access.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Application not found.' });
    if (access.error || access.isSeeker) return res.status(403).json({ success: false, message: 'Only the employer for this vacancy can schedule an interview.' });
    if (['REJECTED', 'WITHDRAWN'].includes(access.application.status)) {
      return res.status(409).json({ success: false, message: 'An interview cannot be scheduled for this application.' });
    }
    const interview = await prisma.$transaction(async (tx) => {
      const created = await tx.interview.create({
        data: {
          applicationId: access.application.id,
          scheduledById: req.user.id,
          scheduledAt: scheduledDate,
          location: interviewLocation || null,
          meetingUrl: interviewUrl || null,
          instructions: interviewInstructions || null,
        },
      });
      await notifyInterview(tx, {
        userId: access.application.userId,
        jobTitle: access.application.job.title,
        scheduledAt: scheduledDate,
      });
      return created;
    });
    return res.status(201).json({ success: true, message: 'Interview scheduled.', data: { interview } });
  } catch (error) {
    console.error('Schedule interview error:', error);
    return res.status(500).json({ success: false, message: 'Failed to schedule interview.' });
  }
};

const respondToInterview = async (req, res) => {
  const response = req.body.response;
  if (!['ACCEPTED', 'DECLINED'].includes(response)) {
    return res.status(400).json({ success: false, message: 'Interview response must be accepted or declined.' });
  }
  try {
    const interview = await prisma.$transaction(async (tx) => {
      const current = await tx.interview.findFirst({
        where: { id: req.params.id, application: { userId: req.user.id }, status: 'SCHEDULED' },
        include: {
          application: {
            select: {
              jobId: true,
              job: {
                select: {
                  title: true,
                  company: { select: { userId: true } },
                },
              },
            },
          },
        },
      });
      if (!current) return null;
      const updated = await tx.interview.update({
        where: { id: current.id },
        data: { seekerResponse: response },
      });
      return updated;
    });
    if (!interview) {
      const interview = await prisma.interview.findFirst({
        where: { id: req.params.id, application: { userId: req.user.id } },
        select: { id: true },
      });
      if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
      return res.status(409).json({ success: false, message: 'This interview can no longer be answered.' });
    }
    return res.json({ success: true, message: 'Interview response saved.', data: { interview } });
  } catch (error) {
    console.error('Respond to interview error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save interview response.' });
  }
};

module.exports = {
  getApplicationMessages,
  sendApplicationMessage,
  getMyInterviews,
  scheduleInterview,
  respondToInterview,
};
