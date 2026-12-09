import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { dbConnect, hasDB } from '@/lib/db';
import { PitchSite, Message } from '@/lib/models';
import { rateLimit, clientIp } from '@/lib/ratelimit';
import { notify } from '@/lib/mail';
import { designList, deviceOf, publicOrigin } from '@/lib/pitch-sites';

/* The prospect chose a design on their pitch website ("I like this" in the design switcher).
   Saved on the website (Admin > Pitch websites shows which one), added to the inbox and the bell, and emailed to you.
   Posted from the sandboxed page, which has its own origin: open to any origin, nothing private is returned. */
const OPEN = { 'Access-Control-Allow-Origin': '*' };
export function OPTIONS() { return new Response(null, { status: 204, headers: { ...OPEN, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } }); }
const out = (body, status = 200) => NextResponse.json(body, { status, headers: OPEN });

export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    const slug = String(b.s || '').toLowerCase();
    if (!hasDB() || !/^[a-z0-9-]{1,120}$/.test(slug)) return out({ error: 'This website is not available.' }, 400);
    if (!(await rateLimit(`pitchlike:${await clientIp()}:${slug}`, 6, 3600))) return out({ error: 'Sent several times already. Try again in a little while.' }, 429);
    await dbConnect();
    const site = await PitchSite.findOne({ slug, published: { $ne: false }, trashedAt: null }).lean();
    if (!site) return out({ error: 'This website is not available.' }, 404);
    const list = designList(site);
    const i = Number.isInteger(b.d) && b.d >= 0 && b.d < list.length ? b.d : 0;
    const d = list[i];
    const who = String(b.who || '').trim().slice(0, 80);
    const note = String(b.note || '').trim().slice(0, 1000);
    const h = await headers(); const now = new Date();
    const client = site.client || site.name;

    await PitchSite.updateOne({ _id: site._id }, {
      $set: { likedDesign: d.name, likedKey: d.key, likedAt: now, ...(['draft', 'sent', 'opened', 'interested'].includes(site.status) ? { status: 'liked' } : {}) },
      $push: { likes: { $each: [{ at: now, key: d.key, name: d.name, who, note, device: deviceOf(h.get('user-agent') || '') }], $slice: -30 } },
    });

    const link = `${publicOrigin(h)}/${site.slug}${i ? `?d=${i + 1}` : ''}`;
    const text = `${who || client} chose "${d.name}" (design ${i + 1} of ${list.length}) on the website you made for ${client}.${note ? `\n\nWhat they would like changed:\n${note}` : ''}\n\nSee the design: ${link}`;
    await Message.create({ name: who || site.contactName || client, email: site.contactEmail || '', phone: site.contactPhone || '', subject: `Chose a design: ${d.name} (${client})`, message: text, category: 'Website design', siteName: `${client} website`, source: 'design', pageUrl: link }).catch((e) => console.error('[pitch like] inbox', e.message));
    await notify(`${client} chose ${d.name}`, `${text}\n\nThe website in your admin: ${(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')}/admin/pitch-sites/${site._id}`).catch(() => {});
    return out({ ok: true });
  } catch (e) {
    console.error('[pitch like]', e.message);
    return out({ error: 'It did not send. Try again in a moment.' }, 500);
  }
}
