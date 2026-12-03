/* Visitor counting helpers shared by /api/track (writes) and the admin dashboard (reads). */

// Days follow the owner's clock (Bangladesh by default), so "today" on the dashboard matches the owner's today.
const TZ = process.env.SITE_TZ || 'Asia/Dhaka';
export function dayKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); // YYYY-MM-DD
}
export function lastDays(n) {
  const out = []; const now = Date.now();
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now - i * 864e5)));
  return [...new Set(out)];
}

// Map keys cannot hold dots or start with $, so paths and hosts are stored with those escaped.
export const enc = (k) => String(k).replace(/%/g, '%25').replace(/\./g, '%2E').replace(/^\$/, '%24');
export const dec = (k) => String(k).replace(/%2E/g, '.').replace(/%24/g, '$').replace(/%25/g, '%');

/* Who is on the site right now: an anonymous tab id with the time it was last seen, kept in this server's memory only. */
const live = globalThis.__liveVisitors || (globalThis.__liveVisitors = new Map());
export function seen(id, path) {
  if (!id) return;
  live.set(id, { at: Date.now(), path });
  if (live.size > 5000) for (const [k, v] of live) if (Date.now() - v.at > 5 * 60e3) live.delete(k);
}
export function onlineNow() {
  const cut = Date.now() - 5 * 60e3; const pages = {}; let n = 0;
  for (const [k, v] of live) { if (v.at < cut) { live.delete(k); continue; } n++; pages[v.path] = (pages[v.path] || 0) + 1; }
  return { n, pages: Object.entries(pages).sort((a, b) => b[1] - a[1]).slice(0, 5) };
}

export const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|monitor|curl|wget|python|axios|node-fetch/i;
