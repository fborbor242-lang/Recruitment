const prisma = require('../utils/prisma');
const { notifyApplicationStatus, notifyInterview, notifyUnreadMessage } = require('../utils/seeker-notifications');
const { sendNoticeEmail } = require('../utils/email');

const getApplicationForParticipant = async (applicationId, user) => {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      userId: true,
      jobId: true,
      status: true,
      user: { select: { email: true, firstName: true } },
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
      } else {
        await notifyUnreadMessage(tx, {
          recipientId,
          senderName: `${req.user.firstName} ${req.user.lastName}`,
          jobTitle: application.job.title,
          link: '/employer/messages',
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
  const { scheduledAt, location, meetingUrl, instructions, interviewType = 'ONSITE' } = req.body;
  const scheduledDate = new Date(scheduledAt);
  if (!Number.isFinite(scheduledDate.getTime()) || scheduledDate <= new Date()) {
    return res.status(400).json({ success: false, message: 'Choose a valid future interview date and time.' });
  }
  const interviewLocation = typeof location === 'string' ? location.trim() : '';
  const interviewUrl = typeof meetingUrl === 'string' ? meetingUrl.trim() : '';
  const interviewInstructions = typeof instructions === 'string' ? instructions.trim() : '';
  if (!['ONSITE', 'VIDEO', 'PHONE'].includes(interviewType)) {
    return res.status(400).json({ success: false, message: 'Choose a valid interview type.' });
  }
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
    if (['REJECTED', 'WITHDRAWN', 'HIRED'].includes(access.application.status)) {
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
          interviewType,
        },
      });
      if (access.application.status !== 'INTERVIEW_SCHEDULED') {
        await tx.application.update({ where: { id: access.application.id }, data: { status: 'INTERVIEW_SCHEDULED' } });
        await tx.applicationStatusEvent.create({
          data: { applicationId: access.application.id, changedById: req.user.id, status: 'INTERVIEW_SCHEDULED' },
        });
      }
      await notifyInterview(tx, {
        userId: access.application.userId,
        jobTitle: access.application.job.title,
        scheduledAt: scheduledDate,
      });
      return created;
    });
    await sendNoticeEmail({
      to: access.application.user.email,
      subject: `Interview invitation: ${access.application.job.title}`,
      heading: 'You have an interview invitation',
      lines: [
        `Hello ${access.application.user.firstName},`,
        `Your interview for ${access.application.job.title} is scheduled for ${scheduledDate.toLocaleString()}.`,
        ...(interviewLocation ? [`Location: ${interviewLocation}`] : []),
        ...(interviewUrl ? [`Meeting link: ${interviewUrl}`] : []),
        ...(interviewInstructions ? [`Instructions: ${interviewInstructions}`] : []),
      ],
      action: { label: 'View interviews', url: `${process.env.FRONTEND_URL}/seeker/interviews` },
    });
    return res.status(201).json({ success: true, message: 'Interview scheduled.', data: { interview } });
  } catch (error) {
    console.error('Schedule interview error:', error);
    return res.status(500).json({ success: false, message: 'Failed to schedule interview.' });
  }
};

const getEmployerInterviews = async (req, res) => {
  try {
    const interviews = await prisma.interview.findMany({
      where: { application: { job: { company: { userId: req.user.id } } } },
      include: {
        application: {
          select: {
            id: true,
            status: true,
            job: { select: { id: true, title: true } },
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
    });
    return res.json({ success: true, data: { interviews } });
  } catch (error) {
    console.error('Get employer interviews error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load interviews.' });
  }
};

const updateEmployerInterview = async (req, res) => {
  const { scheduledAt, location, meetingUrl, instructions, interviewType, status, outcome } = req.body;
  const validStatuses = ['SCHEDULED', 'COMPLETED', 'CANCELLED'];
  if (status !== undefined && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Choose a valid interview status.' });
  }
  if (status === 'COMPLETED' && !String(outcome || '').trim()) {
    return res.status(400).json({ success: false, message: 'Add an interview outcome before marking it complete.' });
  }
  if (outcome !== undefined && (typeof outcome !== 'string' || outcome.length > 2000)) {
    return res.status(400).json({ success: false, message: 'Interview outcome must be 2,000 characters or fewer.' });
  }
  if (interviewType !== undefined && !['ONSITE', 'VIDEO', 'PHONE'].includes(interviewType)) {
    return res.status(400).json({ success: false, message: 'Choose a valid interview type.' });
  }
  const data = {};
  if (scheduledAt !== undefined) {
    const parsedDate = new Date(scheduledAt);
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate <= new Date()) {
      return res.status(400).json({ success: false, message: 'Choose a valid future interview date and time.' });
    }
    data.scheduledAt = parsedDate;
  }
  if (location !== undefined) {
    const value = typeof location === 'string' ? location.trim() : '';
    if (value.length > 500) return res.status(400).json({ success: false, message: 'Location must be 500 characters or fewer.' });
    data.location = value || null;
  }
  if (meetingUrl !== undefined) {
    const value = typeof meetingUrl === 'string' ? meetingUrl.trim() : '';
    if (value) {
      try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
      } catch {
        return res.status(400).json({ success: false, message: 'Meeting link must be a valid HTTP or HTTPS URL.' });
      }
    }
    data.meetingUrl = value || null;
  }
  if (instructions !== undefined) {
    const value = typeof instructions === 'string' ? instructions.trim() : '';
    if (value.length > 2000) return res.status(400).json({ success: false, message: 'Instructions must be 2,000 characters or fewer.' });
    data.instructions = value || null;
  }
  if (interviewType !== undefined) data.interviewType = interviewType;
  if (status !== undefined) data.status = status;
  if (outcome !== undefined) data.outcome = String(outcome).trim() || null;

  try {
    const interview = await prisma.$transaction(async (tx) => {
      const current = await tx.interview.findFirst({
        where: { id: req.params.id, application: { job: { company: { userId: req.user.id } } } },
        include: {
          application: {
            select: {
              id: true,
              userId: true,
              status: true,
              user: { select: { email: true, firstName: true } },
              job: { select: { title: true } },
            },
          },
        },
      });
      if (!current) return null;
      if (current.status !== 'SCHEDULED') return { conflict: true };
      if (status === 'SCHEDULED' || scheduledAt !== undefined) {
        data.seekerResponse = 'PENDING';
      }
      const updated = await tx.interview.update({ where: { id: current.id }, data });
      if (updated.status === 'COMPLETED' && current.application.status === 'INTERVIEW_SCHEDULED') {
        await tx.application.update({ where: { id: current.application.id }, data: { status: 'INTERVIEWED' } });
        await tx.applicationStatusEvent.create({
          data: { applicationId: current.application.id, changedById: req.user.id, status: 'INTERVIEWED' },
        });
        await notifyApplicationStatus(tx, {
          userId: current.application.userId,
          job: current.application.job,
        }, 'INTERVIEWED');
      }
      const detailsChanged = ['scheduledAt', 'location', 'meetingUrl', 'instructions', 'interviewType']
        .some((field) => req.body[field] !== undefined);
      if (detailsChanged || status === 'CANCELLED') {
        await tx.notification.create({
          data: {
            userId: current.application.userId,
            type: 'INTERVIEW',
            title: status === 'CANCELLED' ? 'Interview cancelled' : 'Interview updated',
            body: status === 'CANCELLED'
              ? `The interview for ${current.application.job.title} was cancelled by the institution.`
              : `The interview for ${current.application.job.title} was updated to ${updated.scheduledAt.toLocaleString()}.`,
            link: '/seeker/interviews',
          },
        });
      }
      return {
        interview: updated,
        applicant: current.application.user,
        jobTitle: current.application.job.title,
      };
    });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    if (interview.conflict) return res.status(409).json({ success: false, message: 'Only scheduled interviews can be changed.' });
    const updatedInterview = interview.interview;
    const detailsChanged = ['scheduledAt', 'location', 'meetingUrl', 'instructions', 'interviewType']
      .some((field) => req.body[field] !== undefined);
    if (detailsChanged || status === 'CANCELLED') {
      await sendNoticeEmail({
        to: interview.applicant.email,
        subject: status === 'CANCELLED'
          ? `Interview cancelled: ${interview.jobTitle}`
          : `Interview updated: ${interview.jobTitle}`,
        heading: status === 'CANCELLED' ? 'Your interview was cancelled' : 'Your interview details changed',
        lines: [
          `Hello ${interview.applicant.firstName},`,
          status === 'CANCELLED'
            ? `The interview for ${interview.jobTitle} was cancelled by the institution.`
            : `The interview for ${interview.jobTitle} is scheduled for ${updatedInterview.scheduledAt.toLocaleString()}.`,
          ...(updatedInterview.location ? [`Location: ${updatedInterview.location}`] : []),
          ...(updatedInterview.meetingUrl ? [`Meeting link: ${updatedInterview.meetingUrl}`] : []),
          ...(updatedInterview.instructions ? [`Instructions: ${updatedInterview.instructions}`] : []),
        ],
        action: { label: 'View interviews', url: `${process.env.FRONTEND_URL}/seeker/interviews` },
      });
    }
    return res.json({ success: true, message: 'Interview updated.', data: { interview: updatedInterview } });
  } catch (error) {
    console.error('Update employer interview error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update interview.' });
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
  getEmployerInterviews,
  scheduleInterview,
  updateEmployerInterview,
  respondToInterview,
};
