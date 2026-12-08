import nodemailer from 'nodemailer';
import { config } from './config.js';

/* Email alerts for new enquiries.
   Settings come from server/.env (SMTP_HOST, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL ...).
   NOTIFY_EMAIL can hold several addresses separated by commas. */

const recipients = config.smtp.notify.split(',').map((s) => s.trim()).filter(Boolean);

let transporter = null;
if (config.smtp.host && recipients.length) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
}

export const mailEnabled = () => Boolean(transporter);
export const mailRecipients = () => recipients;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Checks the SMTP login at startup and prints the result. */
export async function verifyMail() {
  if (!transporter) {
    console.log('ℹ  Email alerts are off (set SMTP_HOST and NOTIFY_EMAIL in .env to turn them on).');
    return false;
  }
  try {
    await transporter.verify();
    console.log(`✓ Email alerts on: enquiries will be sent to ${recipients.join(', ')}`);
    return true;
  } catch (err) {
    console.error('✗ Email login failed:', err.message);
    console.error('  → Check SMTP_USER / SMTP_PASS in .env. For Gmail, use an App Password (not your normal password).');
    return false;
  }
}

/** Sends the enquiry to everyone in NOTIFY_EMAIL. */
export async function notifyEnquiry(e) {
  if (!transporter) return;
  const formName = e.source === 'hero' ? 'Hero form (home page banner)' : 'Contact form';
  const rows = [
    ['Name', e.name],
    ['Phone', e.phone],
    ['Email', e.email || '—'],
    ['Course', e.course],
    ['MMD centre', e.centre || '—'],
    ['Preferred mode', e.mode || '—'],
    ['Message', e.message || '—'],
    ['Form', formName],
  ];
  const text = ['New enquiry from the website', '', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
  const phoneDigits = String(e.phone).replace(/\D+/g, '');
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;border:1px solid #e4e2ee;border-radius:12px;overflow:hidden">
    <div style="background:#1d1a42;color:#fff;padding:18px 22px">
      <div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#f3a57f">New website enquiry</div>
      <div style="font-size:20px;font-weight:bold;margin-top:4px">${esc(e.name)} · ${esc(e.course)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      ${rows.map(([k, v]) => `<tr><td style="padding:10px 22px;color:#6b6a80;width:140px;border-bottom:1px solid #f0eef6;vertical-align:top">${esc(k)}</td><td style="padding:10px 22px;border-bottom:1px solid #f0eef6;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
    </table>
    <div style="padding:16px 22px">
      <a href="tel:${esc(e.phone)}" style="display:inline-block;background:#e8875a;color:#1d1a42;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px;margin-right:8px">Call ${esc(e.phone)}</a>
      ${phoneDigits.length >= 10 ? `<a href="https://wa.me/${phoneDigits.length === 10 ? '91' + phoneDigits : phoneDigits}" style="display:inline-block;background:#25d366;color:#fff;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px">WhatsApp</a>` : ''}
    </div>
  </div>`;

  await transporter.sendMail({
    from: config.smtp.from,
    to: recipients.join(', '),
    replyTo: e.email || undefined,
    subject: `New enquiry: ${String(e.name).replace(/[\r\n]+/g, ' ')} – ${e.course}`,
    text,
    html,
  });
}
