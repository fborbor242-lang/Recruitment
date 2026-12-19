const nodemailer = require('nodemailer');

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const sendEmail = async ({ to, subject, text, html }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(SMTP_PORT || 465);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('Email delivery is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.');
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === undefined ? port === 465 : process.env.SMTP_SECURE === 'true',
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || SMTP_USER,
        to,
        subject,
        text,
        html,
      });
    } finally {
      transporter.close();
    }
    return true;
  } catch (error) {
    console.error('SMTP email request failed:', error.code || 'SMTP_ERROR');
    return false;
  }
};

const sendNoticeEmail = ({ to, subject, heading, lines, action }) => {
  const text = [
    heading,
    '',
    ...lines,
    ...(action ? ['', `${action.label}: ${action.url}`] : []),
  ].join('\n');
  const htmlLines = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  const actionHtml = action
    ? `<p><a href="${escapeHtml(action.url)}">${escapeHtml(action.label)}</a></p>`
    : '';
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937"><h2>${escapeHtml(heading)}</h2>${htmlLines}${actionHtml}</div>`;
  return sendEmail({ to, subject, text, html });
};

const sendActionEmail = async ({ to, firstName, token, purpose }) => {
  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    console.error('Action email delivery requires FRONTEND_URL.');
    return false;
  }
  const isVerification = purpose === 'EMAIL_VERIFICATION';
  let url;
  try {
    url = new URL(isVerification ? '/verify-email' : '/reset-password', frontendUrl);
  } catch {
    console.error('Action email delivery requires a valid FRONTEND_URL.');
    return false;
  }
  url.searchParams.set('token', token);
  const heading = isVerification ? 'Verify your email address' : 'Reset your password';
  const message = isVerification
    ? 'Confirm your email address to activate your account.'
    : 'Use this link to choose a new password. If you did not request this, you can ignore this email.';
  return sendNoticeEmail({
    to,
    subject: isVerification ? 'Verify your JobConnect email' : 'Reset your JobConnect password',
    heading,
    lines: [`Hello ${firstName},`, message, isVerification ? 'This link expires in 24 hours.' : 'This link expires in 1 hour.'],
    action: { label: isVerification ? 'Verify email' : 'Reset password', url: url.toString() },
  });
};

const sendLoginOtpEmail = ({ to, firstName, code }) => sendNoticeEmail({
  to,
  subject: 'Your JobConnect sign-in code',
  heading: 'Sign-in verification code',
  lines: [
    `Hello ${firstName},`,
    `Your 8-digit sign-in code is ${code}.`,
    'It expires in 10 minutes. Do not share this code with anyone.',
  ],
});

module.exports = { sendNoticeEmail, sendActionEmail, sendLoginOtpEmail };
