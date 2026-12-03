import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server-auth';
import { dbConnect, hasDB } from '@/lib/db';
import { Project, Post, Order, Message, Package, Service, PitchSite, CaseStudy, App, FormEntry, Popup, NotFoundHit, VisitDay } from '@/lib/models';
import { lastDays, dec, onlineNow } from '@/lib/visits';
import { serialize } from '@/lib/utils';
import { can } from '@/lib/roles';

const PAID = ['paid', 'in_progress', 'completed'];
const live = { trashedAt: null };

/* The last six calendar months, oldest first, as { key: 'YYYY-M', label: 'Jan' }. */
function months() {
  const now = new Date(); const out = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push({ key: `${d.getFullYear()}-${d.getMonth() + 1}`, label: d.toLocaleString('en-US', { month: 'short' }) }); }
  return { list: out, start: new Date(now.getFullYear(), now.getMonth() - 5, 1) };
}
/* Counts (or sums) per month for one collection, filled in for months with nothing. */
async function perMonth(model, match, start, list, sum) {
  const rows = await model.aggregate([
    { $match: { ...match, createdAt: { $gte: start } } },
    { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, n: sum ? { $sum: sum } : { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(rows.map((r) => [`${r._id.y}-${r._id.m}`, r.n]));
  return list.map((m) => Math.round((by[m.key] || 0) * 100) / 100);
}

/* Visitors for the last 30 days: daily series, today, top pages, sources, devices and countries. */
async function visitors() {
  const days = lastDays(30);
  const rows = await VisitDay.find({ day: { $in: days } }).lean();
  const by = Object.fromEntries(rows.map((r) => [r.day, r]));
  const add = (into, obj) => { for (const [k, v] of Object.entries(obj || {})) into[dec(k)] = (into[dec(k)] || 0) + v; return into; };
  const pages = {}, refs = {}, devices = {}, countries = {};
  rows.forEach((r) => { add(pages, r.pages); add(refs, r.refs); add(devices, r.devices); add(countries, r.countries); });
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const today = by[days.at(-1)] || {}; const yesterday = by[days.at(-2)] || {};
  return {
    days: days.map((d) => d.slice(5)), visitorsByDay: days.map((d) => by[d]?.visitors || 0), viewsByDay: days.map((d) => by[d]?.views || 0),
    today: { visitors: today.visitors || 0, views: today.views || 0, newVisitors: today.newVisitors || 0 },
    yesterday: { visitors: yesterday.visitors || 0, views: yesterday.views || 0 },
    total: { visitors: rows.reduce((a, r) => a + (r.visitors || 0), 0), views: rows.reduce((a, r) => a + (r.views || 0), 0), newVisitors: rows.reduce((a, r) => a + (r.newVisitors || 0), 0) },
    pages: top(pages, 8), refs: top(refs, 6), devices, countries: top(countries, 6), online: onlineNow(),
  };
}

export const GET = adminRoute(async (req, ctx, admin) => {
  if (!hasDB()) return NextResponse.json({ noDB: true });
  await dbConnect();
  const { list, start } = months();
  const [projects, posts, packages, services, pitchSites, caseStudies, apps, popups, projectsByMonth, postsByMonth] = await Promise.all([
    Project.countDocuments(), Post.countDocuments(), Package.countDocuments({ active: true }), Service.countDocuments({ active: true, ...live }),
    PitchSite.countDocuments(live), CaseStudy.countDocuments(), App.countDocuments(), Popup.countDocuments({ active: true, ...live }),
    perMonth(Project, {}, start, list), perMonth(Post, {}, start, list),
  ]);
  const content = { projects, posts, packages, services, pitchSites, caseStudies, apps, popups };
  const base = { months: list.map((m) => m.label), content, projectsByMonth, postsByMonth, visits: await visitors().catch(() => null) };
  // Orders, messages and form answers hold customer details, so only roles with the shop area get them.
  if (!can(admin.role, 'shop')) return NextResponse.json({ ...base, ...content, shop: false, recentOrders: [], recentMessages: [] });

  const since30 = new Date(Date.now() - 30 * 864e5);
  const [unread, openOrders, verifying, newEntries, notFound, paid, recentOrders, recentMessages, ordersByMonth, messagesByMonth, entriesByMonth, statusRows] = await Promise.all([
    Message.countDocuments({ read: false }),
    Order.countDocuments({ status: { $in: ['pending_payment', 'verifying', 'paid', 'in_progress'] } }),
    Order.countDocuments({ status: 'verifying' }),
    FormEntry.countDocuments({ status: 'new' }),
    NotFoundHit.countDocuments({ lastAt: { $gte: since30 } }),
    Order.aggregate([{ $match: { status: { $in: PAID } } }, { $group: { _id: '$currency', total: { $sum: '$amount' }, n: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    Order.find().select('number status amount currency createdAt package.name customer.name').sort({ createdAt: -1 }).limit(6).lean(),
    Message.find().select('name email message read createdAt').sort({ createdAt: -1 }).limit(5).lean(),
    perMonth(Order, {}, start, list), perMonth(Message, {}, start, list), perMonth(FormEntry, { status: { $ne: 'spam' } }, start, list),
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  // Revenue per month in the currency that earned the most, so the chart never adds dollars to taka.
  const currency = paid[0]?._id || 'USD';
  const revenueByMonth = await perMonth(Order, { status: { $in: PAID }, currency }, start, list, '$amount');
  const leadsByMonth = messagesByMonth.map((n, i) => n + entriesByMonth[i]);
  return NextResponse.json(serialize({
    ...base, ...content, shop: true, unread, openOrders, verifying, newEntries, notFound, revenue: paid, currency,
    ordersByMonth, messagesByMonth, entriesByMonth, leadsByMonth, revenueByMonth,
    orderStatus: Object.fromEntries(statusRows.map((r) => [r._id || 'unknown', r.n])),
    recentOrders, recentMessages,
  }));
});
