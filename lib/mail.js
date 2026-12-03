import 'server-only';

/* Sends email through Resend (RESEND_API_KEY), with SMTP (SMTP_HOST ...) as the main route or the backup. Returns { ok, error }. */
export const mailEnabled = () => Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST);

export async function sendMail({ to, subject, html, text, replyTo, fromName }) {
  if (!mailEnabled()) return { ok: false, error: 'Email is not set up. Add RESEND_API_KEY or the SMTP_* variables.' };
  const fromEmail = process.env.MAIL_FROM || process.env.SMTP_USER || 'onboarding@resend.dev';
  const from = `${fromName || 'Manik Hossain'} <${fromEmail}>`;
  const mail = { from, to, subject, html, text, replyTo };
  let resendError = '';
  if (process.env.RESEND_API_KEY) {
    try { await viaResend(mail); return { ok: true }; }
    catch (e) { resendError = e.message; console.error('[mail] resend:', e.message); }
  }
  // SMTP is the main route when Resend is not set, and the backup when Resend refuses (unverified domain, used-up limit...).
  if (process.env.SMTP_HOST) {
    try { await viaSmtp(mail); return { ok: true }; }
    catch (e) { console.error('[mail] smtp:', e.message); return { ok: false, error: resendError ? `${explain(resendError)} The SMTP backup also failed: ${e.message}` : `SMTP failed: ${e.message}` }; }
  }
  return { ok: false, error: explain(resendError) };
}

async function viaResend({ from, to, subject, html, text, replyTo }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [].concat(to), subject, html, text, reply_to: replyTo || undefined }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || `Resend error ${r.status}`); }
}

async function viaSmtp({ from, to, subject, html, text, replyTo }) {
  const nodemailer = (await import('nodemailer')).default;
  const port = Number(process.env.SMTP_PORT || 465); const user = process.env.SMTP_USER;
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user, pass: process.env.SMTP_PASS }, connectionTimeout: 15000 });
  // The mailbox that signs in must be the sender, or mail servers reject the message.
  await t.sendMail({ from: user && user.includes('@') ? from.replace(/<[^>]*>/, `<${user}>`) : from, to, subject, html, text, replyTo });
}

/* The provider's own wording, followed by what to do about it. */
function explain(msg) {
  if (/not verified|claimed by another/i.test(msg)) return `${msg} Fix: in Resend, the domain must show Verified in the same account as your API key. Or add the SMTP_* variables to send from your own mailbox.`;
  if (/limit|quota/i.test(msg)) return `${msg} Fix: wait for the limit to reset, upgrade the Resend plan, or add the SMTP_* variables as a backup.`;
  if (/api key|unauthorized/i.test(msg)) return `${msg} Fix: put a working RESEND_API_KEY in the hosting environment variables.`;
  return msg;
}

/* Short alert to the site owner. */
export async function notify(subject, text, html) {
  const to = process.env.NOTIFY_EMAIL;
  if (!to || !mailEnabled()) return;
  await sendMail({ to, subject, text, html });
}
