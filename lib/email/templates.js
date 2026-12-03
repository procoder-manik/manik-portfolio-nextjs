import { money, fmtDate, siteUrl } from '../utils';
import { PAYMENT_METHODS, ORDER_STATUS } from '../options';
import { withGreeting } from '../greet';

/* Email-safe templates that mirror the site: the blue to cyan textured header, deep navy text, white rounded cards
   and pill buttons. Tables and inline styles only; every gradient has a solid colour behind it for mail apps that
   cannot draw gradients (Outlook on Windows). Every email the site sends goes through layout(). */
const C = { navy: '#0F1B3D', night: '#0A1230', ink: '#0F1B3D', body: '#475569', muted: '#64748B', line: '#E4EAF3', bg: '#F3F6FB', soft: '#F7F9FD', blue: '#2563EB', deep: '#1D4ED8', cyan: '#06B6D4', amber: '#B45309' };
const B = (site) => (site && site._base) || siteUrl();
const FONT = "'Inter','Segoe UI',-apple-system,Helvetica,Arial,sans-serif";
const DISPLAY = FONT;
/* Bank-card texture: two soft circles over the blue to cyan sweep. */
const TEXTURE = `background-color:${C.blue};background-image:radial-gradient(circle at 92% -10%,rgba(255,255,255,.22) 0,rgba(255,255,255,.22) 90px,rgba(255,255,255,0) 91px),radial-gradient(circle at 104% 70%,rgba(255,255,255,.12) 0,rgba(255,255,255,.12) 100px,rgba(255,255,255,0) 101px),linear-gradient(125deg,${C.deep} 0%,${C.blue} 45%,#0EA5E9 80%,#22D3EE 105%)`;
const BTN = `background-color:${C.blue};background-image:linear-gradient(125deg,${C.deep} 0%,${C.blue} 50%,#0EA5E9 100%)`;

export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const fill = (tpl = '', vars = {}) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
const paras = (text = '') => String(text).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;font:16px/1.7 ${FONT};color:${C.body}">${esc(p).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+[^\s<.,)])/g, `<a href="$1" style="color:${C.blue};font-weight:600;text-decoration:underline;word-break:break-word">$1</a>`)}</p>`).join('');

export function button(label, url, secondary) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" class="btn" style="display:inline-block;margin:6px 8px 6px 0;vertical-align:top"><tr><td align="center" style="border-radius:999px;${secondary ? `background-color:#FFFFFF;border:1px solid ${C.line}` : `${BTN};box-shadow:0 10px 22px -10px rgba(37,99,235,.7)`}">
  <a href="${esc(url)}" style="display:block;padding:14px 26px;font:600 15px/1.2 ${FONT};color:${secondary ? C.ink : '#FFFFFF'};text-decoration:none;border-radius:999px">${esc(label)} &rarr;</a></td></tr></table>`;
}

export function table(rows) {
  const list = rows.filter((r) => r && r[1] !== undefined && r[1] !== '');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;background-color:${C.soft};border:1px solid ${C.line};border-radius:18px;border-collapse:separate">
  ${list.map(([k, v], i) => `<tr><td valign="top" style="padding:13px 18px;font:13px/1.5 ${FONT};color:${C.muted};${i ? `border-top:1px solid ${C.line};` : ''}">${esc(k)}</td><td align="right" valign="top" style="padding:13px 18px;font:600 14px/1.5 ${FONT};color:${C.ink};word-break:break-word;${i ? `border-top:1px solid ${C.line};` : ''}">${v}</td></tr>`).join('')}</table>`;
}

export function layout({ site, preheader = '', heading, body, actions = '', note = '', signature }) {
  const url = B(site);
  const host = url.replace(/^https?:\/\//, '');
  const role = site.role?.split(',')[0] || '';
  const initials = String(site.name || 'MH').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const socials = (site.socials || []).slice(0, 5).map((s) => `<a href="${esc(s.url)}" style="display:inline-block;margin:4px 3px;padding:6px 12px;border:1px solid rgba(255,255,255,.18);border-radius:999px;font:12px ${FONT};color:#C7D2EA;text-decoration:none">${esc(s.label)}</a>`).join('');
  const sig = signature ? String(signature).split('\n') : null;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(heading)}</title>
<style>@media (max-width:600px){.px{padding-left:22px!important;padding-right:22px!important}.h1{font-size:23px!important}.btn,.btn tbody,.btn tr,.btn td{display:block!important;width:100%!important;margin-right:0!important;box-sizing:border-box}.wrap{padding:14px 8px!important}.hide{display:none!important}}</style></head>
<body style="margin:0;padding:0;background-color:${C.bg}">
<span style="display:none!important;opacity:0;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${C.bg}"><tr><td align="center" class="wrap" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid ${C.line};border-radius:26px;border-collapse:separate;overflow:hidden;box-shadow:0 24px 50px -30px rgba(15,27,61,.35)">
  <tr><td class="px" style="${TEXTURE};border-radius:25px 25px 0 0;padding:26px 34px 30px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td><a href="${url}" style="text-decoration:none"><span style="display:inline-block;width:42px;height:42px;text-align:center;border-radius:13px;background-color:#FFFFFF;color:${C.blue};font:800 15px/42px ${FONT};vertical-align:middle">${esc(initials)}</span>
      <span style="font:700 16px ${FONT};color:#FFFFFF;vertical-align:middle;margin-left:11px">${esc(site.name)}</span></a></td>
      <td align="right" class="hide" style="font:12px ${FONT};color:#DBEAFE">${esc(role)}</td>
    </tr></table>
    <h1 class="h1" style="margin:30px 0 0;font:800 28px/1.22 ${DISPLAY};color:#FFFFFF;letter-spacing:-.02em">${esc(heading)}</h1>
  </td></tr>
  <tr><td class="px" style="padding:32px 34px 26px">
    ${body}
    ${actions ? `<div style="margin:24px 0 6px">${actions}</div>` : ''}
    ${sig ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 0;border-top:1px solid ${C.line};width:100%"><tr><td width="52" valign="top" style="padding-top:20px"><span style="display:inline-block;width:40px;height:40px;text-align:center;border-radius:999px;${BTN};color:#FFFFFF;font:700 13px/40px ${FONT}">${esc(initials)}</span></td><td valign="top" style="padding-top:20px;font:13px/1.6 ${FONT};color:${C.muted}"><span style="font:700 15px ${FONT};color:${C.ink}">${esc(sig[0])}</span>${sig.length > 1 ? `<br>${sig.slice(1).map(esc).join('<br>')}` : ''}</td></tr></table>` : ''}
  </td></tr>
  ${note ? `<tr><td class="px" style="background-color:#FFF8EC;padding:15px 34px;border-top:1px solid #FDE9C3;font:13px/1.6 ${FONT};color:${C.amber}">${note}</td></tr>` : ''}
  <tr><td align="center" class="px" style="background-color:${C.navy};background-image:radial-gradient(circle at 0 0,rgba(37,99,235,.35) 0,rgba(37,99,235,0) 260px),linear-gradient(180deg,${C.navy},${C.night});border-radius:0 0 25px 25px;padding:24px 34px;font:13px/1.7 ${FONT};color:#9DACCB">
    <a href="${url}" style="font:700 14px ${FONT};color:#FFFFFF;text-decoration:none">${esc(host)}</a><br>
    <a href="mailto:${esc(site.email)}" style="color:#C7D2EA;text-decoration:none">${esc(site.email)}</a>${site.phone ? ` &middot; ${esc(site.phone)}` : ''}
    ${socials ? `<div style="margin-top:12px">${socials}</div>` : ''}
  </td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td align="center" style="padding:18px 8px;font:12px/1.6 ${FONT};color:${C.muted}">You are receiving this because you contacted or ordered from ${esc(site.name)}.</td></tr></table>
</td></tr></table></body></html>`;
}

const strip = (html) => html.replace(/<span style="display:none[\s\S]*?<\/span>/, '').replace(/<(style|title)[\s\S]*?<\/\1>/g, '').replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|h1|tr|div)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&rarr;/g, '').replace(/&middot;/g, '-').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n\s*\n\s*\n+/g, '\n\n').replace(/^[ \t]+/gm, '').trim();
const out = (subject, html) => ({ subject, html, text: strip(html) });

export const orderLink = (o, base) => `${base || siteUrl()}/order/${o.number}?t=${o.token}`;
export const invoiceLink = (o, base) => `${base || siteUrl()}/invoice/${o.number}?t=${o.token}`;
const methodName = (id) => PAYMENT_METHODS.find((m) => m.id === id)?.name || id;

/* Auto thank-you to someone who used the contact form or chat. */
export function contactThanks({ msg, site, email }) {
  const a = email.autoReply || {};
  // The address is not verified, so nothing the sender typed goes into this mail except a plain first name. Otherwise the form could send anyone their text from this domain.
  const first = (msg.name || '').trim().split(/\s+/)[0] || '';
  const vars = { name: /^[\p{L}\p{M}'’-]{1,40}$/u.test(first) ? first : 'there' };
  const body = paras(fill(a.body, vars));
  const actions = button('See recent work', `${B(site)}/portfolio`) + (site.calendly ? button('Book a free call', site.calendly, true) : '');
  return out(fill(a.subject, vars), layout({ site, preheader: 'I will reply within one working day.', heading: fill(a.heading, vars), body, actions, signature: email.signature }));
}

/* Order emails: placed, paid, in_progress, completed, cancelled. */
export function orderEmail({ order: o, status, site, email }) {
  const t = email.orders?.[status] || {};
  const vars = { name: o.customer?.name?.split(' ')[0] || '', number: o.number, package: o.package?.name };
  const st = ORDER_STATUS[status]?.label || (status === 'placed' ? 'Awaiting payment' : status);
  const local = o.payment?.amountLocal && o.currency !== 'BDT' && ['bkash', 'nagad', 'rocket', 'card'].includes(o.method);
  const body = paras(withGreeting(vars.name, fill(t.body, vars))) + table([
    ['Order', esc(o.number)], ['Package', esc(o.package?.name)],
    o.discount > 0 ? ['Coupon', `${esc(o.coupon?.code || '')} -${esc(money(o.discount, o.currency))}`] : null,
    o.creditUsed > 0 ? ['Referral credit', `-${esc(money(o.creditUsed, o.currency))}`] : null,
    ['Amount', esc(money(o.amount, o.currency))],
    local ? ['In taka', `৳${Number(o.payment.amountLocal).toLocaleString('en-US')}`] : null,
    ['Payment method', esc(methodName(o.method))], ['Status', `<span style="color:${status === 'cancelled' ? '#DC2626' : C.blue}">${esc(st)}</span>`],
  ]);
  const paidish = ['paid', 'in_progress', 'completed'].includes(status);
  const actions = button(status === 'placed' ? 'Complete payment' : 'View your order', orderLink(o, B(site))) + (paidish ? button('Download invoice', invoiceLink(o, B(site)), true) : '') + (status !== 'placed' ? button('Open your account', `${B(site)}/account`, true) : '');
  return out(fill(t.subject, vars), layout({ site, preheader: `${o.package?.name}: ${st}`, heading: { placed: `Thanks for your order, ${vars.name}`, paid: 'Payment confirmed', in_progress: 'Work has started', completed: 'Your project is delivered', cancelled: 'Order cancelled' }[status] || st, body, actions, signature: email.signature,
    note: status === 'placed' ? 'Keep this email. The order link above is private to you.' : '' }));
}

export function invoiceEmail({ order: o, site, email }) {
  const vars = { name: o.customer?.name?.split(' ')[0] || '' };
  const paid = ['paid', 'in_progress', 'completed'].includes(o.status);
  const body = paras(`Hi ${vars.name},\n\nHere is the invoice for your order. You can view it online or save it as a PDF from the invoice page.`) + table([
    ['Invoice', esc(o.invoiceNumber || `INV-${o.number}`)], ['Date', esc(fmtDate(o.createdAt, { month: 'long', day: 'numeric', year: 'numeric' }))],
    ['Package', esc(o.package?.name)], ['Total', `<span style="font-size:16px">${esc(money(o.amount, o.currency))}</span>`],
    ['Status', paid ? '<span style="color:#059669">Paid</span>' : '<span style="color:#B87000">Unpaid</span>'],
  ]);
  return out(`Invoice ${o.invoiceNumber || `INV-${o.number}`} from ${site.name}`, layout({ site, preheader: `Invoice for ${o.package?.name}`, heading: 'Your invoice', body,
    actions: button('View and download invoice', invoiceLink(o, B(site))) + (paid ? '' : button('Pay now', orderLink(o, B(site)), true)), signature: email.signature }));
}

/* The line mail apps show beside the subject: the start of the message after its greeting. */
const previewLine = (m) => { const lines = String(m || '').split('\n').map((x) => x.trim()).filter(Boolean); if (lines.length > 1 && lines[0].length < 40 && /[,!:]$/.test(lines[0])) lines.shift(); return lines.join(' ').slice(0, 90); };

/* Free-form email written in the admin (reply to a message, CRM email, order note). */
export function customEmail({ name, subject, message, site, email, ctaLabel, ctaUrl }) {
  const body = paras(withGreeting(name, message)); // adds "Hi Name," only when the message does not greet already
  return out(subject, layout({ site, preheader: previewLine(message), heading: subject, body, actions: ctaLabel && ctaUrl ? button(ctaLabel, ctaUrl) : '', signature: email.signature }));
}

/* Customer portal */
export function verifyEmail({ name, link, site, email }) {
  const body = paras(`Hi ${(name || '').split(' ')[0] || 'there'},\n\nConfirm your email to finish setting up your account. Once it is confirmed, every order placed with this email shows up in your account automatically.`);
  return out(`Confirm your email for ${site.name}`, layout({ site, preheader: 'One click to confirm your email.', heading: 'Confirm your email', body, actions: button('Confirm my email', link),
    note: 'The link works for 48 hours. If you did not create an account, you can ignore this email.', signature: email.signature }));
}

export function resetEmail({ name, link, site, email }) {
  const body = paras(`Hi ${(name || '').split(' ')[0] || 'there'},\n\nSomeone asked to reset the password for your account. If it was you, choose a new password with the button below.`);
  return out(`Reset your password for ${site.name}`, layout({ site, preheader: 'Choose a new password.', heading: 'Reset your password', body, actions: button('Choose a new password', link),
    note: 'The link works for 1 hour. If you did not ask for this, ignore this email and your password stays the same.', signature: email.signature }));
}

/* Owner alerts */
export function adminAlert({ site, title, rows, link, linkLabel = 'Open in admin' }) {
  return out(title, layout({ site, heading: title, body: table(rows.map(([k, v]) => [k, esc(v || '-')])), actions: link ? button(linkLabel, link) : '' }));
}

/* Subscription reminder and "plan ended" emails. kind: reminder | expired. */
export function subscriptionEmail({ order: o, kind, site, email, days }) {
  const t = email.subscription?.[kind] || {};
  const end = o.subscription?.endsAt ? fmtDate(o.subscription.endsAt, { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  const period = o.subscription?.period || o.package?.billing || '';
  const vars = { name: o.customer?.name?.split(' ')[0] || '', number: o.number, package: o.package?.name, period, endDate: end, days: days ?? '' };
  const ended = kind === 'expired';
  const body = paras(withGreeting(vars.name, fill(t.body, vars))) + table([
    ['Plan', esc(o.package?.name)], ['Billing', esc(period === 'yearly' ? 'Yearly' : 'Monthly')],
    [ended ? 'Ended on' : 'Ends on', esc(end)], ['Order', esc(o.number)], ['Status', ended ? '<span style="color:#DC2626">Switched off</span>' : `<span style="color:${C.amber}">${esc(String(days))} day${days === 1 ? '' : 's'} left</span>`],
  ]);
  const renew = `${B(site)}/checkout/${o.package?.slug}?period=${period === 'yearly' ? 'yearly' : 'monthly'}`;
  const actions = button(ended ? 'Renew and switch back on' : 'Renew my plan', renew) + button('View your order', orderLink(o, B(site)), true);
  return out(fill(t.subject, vars), layout({ site, preheader: ended ? 'Your plan has ended.' : `Your plan ends on ${end}.`, heading: ended ? 'Your plan has ended' : 'Your plan ends soon', body, actions, signature: email.signature }));
}
