import { NextResponse } from 'next/server';
import { dbConnect, hasDB } from '@/lib/db';
import { VisitDay } from '@/lib/models';
import { COOKIE } from '@/lib/auth';
import { dayKey, enc, seen, BOT } from '@/lib/visits';

export const dynamic = 'force-dynamic';
const ok = () => new NextResponse(null, { status: 204 });

/* Counts one page view. Sent by the browser with navigator.sendBeacon (components/site/VisitBeacon.jsx).
   Body: { p: path, r: referring host, n: first page today, f: first visit ever, d: device, id: anonymous tab id }.
   Bots and signed-in admins are not counted. */
export async function POST(req) {
  if (!hasDB()) return ok();
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua) || req.cookies.get(COOKIE)?.value) return ok();
  let b = {};
  try { b = JSON.parse(await req.text() || '{}'); } catch { return ok(); }
  const path = typeof b.p === 'string' && b.p.startsWith('/') ? b.p.split(/[?#]/)[0].slice(0, 160) : null;
  if (!path || path.startsWith('/admin') || path.startsWith('/api')) return ok();
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().replace(/^www\./, '');
  let ref = typeof b.r === 'string' ? b.r.toLowerCase().replace(/^www\./, '').slice(0, 80) : '';
  if (!ref || ref === host) ref = 'direct';
  const device = ['mobile', 'tablet', 'desktop'].includes(b.d) ? b.d : 'desktop';
  const country = (req.headers.get('cf-ipcountry') || req.headers.get('x-vercel-ip-country') || '').toUpperCase().slice(0, 2);
  seen(typeof b.id === 'string' ? b.id.slice(0, 40) : '', path);
  const inc = { views: 1, [`pages.${enc(path)}`]: 1 };
  if (b.n) { inc.visitors = 1; inc[`refs.${enc(ref)}`] = 1; inc[`devices.${device}`] = 1; if (/^[A-Z]{2}$/.test(country) && country !== 'XX') inc[`countries.${country}`] = 1; }
  if (b.f) inc.newVisitors = 1;
  try { await dbConnect(); await VisitDay.updateOne({ day: dayKey() }, { $inc: inc }, { upsert: true }); } catch (e) { console.error('[track]', e.message); }
  return ok();
}
