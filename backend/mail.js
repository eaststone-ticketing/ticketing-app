import { Resend } from 'resend';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value.trim());
}

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }
  return new Resend(apiKey);
}

function toResendAttachments(attachments) {
  if (!attachments?.length) return undefined;

  return attachments.map((att) => {
    const content = Buffer.isBuffer(att.content)
      ? att.content.toString('base64')
      : att.content;

    return {
      filename: att.filename,
      content,
      contentType: att.contentType,
    };
  });
}

export async function sendMail({ to, subject, text, html, attachments }) {
  if (!to) throw new Error('Missing recipient email');

  const recipients = (Array.isArray(to) ? to : [to]).map((e) => String(e).trim());
  for (const email of recipients) {
    if (!isValidEmail(email)) {
      throw new Error(`Invalid email address: ${email}`);
    }
  }

  const from =
    process.env.RESEND_FROM ||
    process.env.SMTP_FROM ||
    'onboarding@resend.dev';

  const resend = getResend();
  const { data, error } = await resend.emails.send({
    from,
    to: recipients,
    subject,
    text,
    html: html || undefined,
    attachments: toResendAttachments(attachments),
  });

  if (error) {
    throw new Error(error.message || 'Resend send failed');
  }

  return data;
}
