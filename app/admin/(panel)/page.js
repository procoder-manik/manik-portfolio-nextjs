'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Eye, Users, Globe2, Smartphone, Monitor, Tablet, Briefcase, PenSquare, ShoppingBag, Inbox, Plus, Package, Wallet, MessageSquareText, TrendingUp, TrendingDown, Sparkles, ArrowRight, PanelsTopLeft, Layers, CalendarDays, Unlink, ClipboardList, CheckCircle2 } from 'lucide-react';
import { api } from '@/components/admin/api';
import { Notice } from '@/components/admin/Editor';
import { money, fmtDate, cn } from '@/lib/utils';
import Status from '@/components/admin/Status';
import InfoTip from '@/components/site/InfoTip';
import { SECTION_INFO } from '@/lib/field-info';

const BLUE = '#2563eb', CYAN = '#06b6d4';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const load = () => api('/api/admin/stats').then(setS).catch(() => setS({ noDB: true }));
  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') api('/api/admin/stats').then(setS).catch(() => {}); }, 60000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = s && !s.noDB;
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="space-y-6">
      {/* Welcome banner: greeting, what is happening right now, and the things you add most */}
      <div className="tex tex-navy tex-lg overflow-hidden rounded-[28px] p-5 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-24 -z-10 h-72 w-72 rounded-full bg-[#2563eb]/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-64 w-64 rounded-full bg-[#06b6d4]/30 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300"><CalendarDays size={14} />{fmtDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-3 flex items-center gap-2 text-[1.75rem] font-bold tracking-tight sm:text-[2.35rem]">{hello}, Manik<InfoTip size={16} text={SECTION_INFO.dashboard} /></h1>
            <p className="mt-2 max-w-xl text-sm text-white/70 sm:text-base">Your dashboard overview: leads, orders and content, with what needs you first.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/admin/projects/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#0f1b3d] shadow-[0_10px_24px_-10px_rgb(0_0_0/.6)] transition hover:-translate-y-0.5"><Plus size={15} />New project</Link>
              <Link href="/admin/posts/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/20 transition hover:bg-white/20"><PenSquare size={15} />New post</Link>
              <Link href="/admin/packages/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/20 transition hover:bg-white/20"><Package size={15} />New package</Link>
            </div>
          </div>
          {ready && s.visits && (
            <dl className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:gap-3">
              {[['Online now', s.visits.online.n, true], ['Visitors today', s.visits.today.visitors], ['Views today', s.visits.today.views]].map(([l, v, live]) => (
                <div key={l} className="rounded-2xl bg-white/[.08] px-3 py-3 ring-1 ring-white/15 backdrop-blur sm:min-w-[118px] sm:px-4">
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-white/70">{live && <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgb(52_211_153/.2)]" />}{l}</dt>
                  <dd className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {ready && s.projects === 0 && <SeedBox onDone={load} />}
      {s?.noDB && <Notice>MongoDB is not connected, so the site is showing its starter content. Add MONGODB_URI to your environment, run <code>npm run seed</code>, then restart.</Notice>}
      {!s && <Skeleton />}

      {ready && (
        <>
          <div className="dash-in grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {statCards(s).map((c, i) => <Stat key={c.label} {...c} strong={i === 0} />)}
          </div>
          {s.visits && <Visitors v={s.visits} />}
          <div className="dash-in grid gap-4 lg:grid-cols-3">
            <ChartCard s={s} />
            <div className="grid gap-4">
              <Insight s={s} />
              <ContentDonut c={s.content} />
            </div>
          </div>
          {s.shop && (
            <div className="dash-in grid gap-4 lg:grid-cols-3">
              <OrdersTable orders={s.recentOrders} />
              <Messages list={s.recentMessages} unread={s.unread} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- Numbers ---------- */
const sum = (a = []) => a.reduce((x, y) => x + y, 0);
function trend(arr = []) {
  const cur = arr[arr.length - 1] || 0, prev = arr[arr.length - 2] || 0;
  if (!prev) return cur ? { up: true, pct: 100 } : null;
  const pct = Math.round(((cur - prev) / prev) * 1000) / 10;
  return { up: pct >= 0, pct: Math.abs(pct) };
}
function statCards(s) {
  if (!s.shop) return [
    { label: 'Portfolio projects', value: s.projects, icon: Briefcase, href: '/admin/projects', hint: `${sum(s.projectsByMonth)} added in 6 months`, trend: trend(s.projectsByMonth) },
    { label: 'Blog posts', value: s.posts, icon: PenSquare, href: '/admin/posts', hint: `${s.postsByMonth?.at(-1) || 0} this month`, trend: trend(s.postsByMonth) },
    { label: 'Pitch websites', value: s.pitchSites, icon: PanelsTopLeft, href: '/admin/pitch-sites', hint: 'One-page sites for clients' },
    { label: 'Services', value: s.services, icon: Layers, href: '/admin/services', hint: `${s.packages} packages for sale` },
  ];
  const main = s.revenue?.[0];
  const month = s.revenueByMonth?.at(-1) || 0;
  return [
    { label: 'Total earned', spark: s.revenueByMonth, value: money(main?.total || 0, s.currency), icon: Wallet, href: '/admin/orders', hint: <>{money(month, s.currency)} this month{s.revenue?.length > 1 ? `, plus ${s.revenue.slice(1).map((r) => money(r.total, r._id)).join(', ')}` : ''}</>, trend: trend(s.revenueByMonth) },
    { label: 'Open orders', spark: s.ordersByMonth, value: s.openOrders, icon: ShoppingBag, href: '/admin/orders', hint: s.verifying ? <><b className="font-semibold text-amber">{s.verifying}</b> waiting for a payment check</> : 'Nothing waiting for a payment check', trend: trend(s.ordersByMonth) },
    { label: 'New leads this month', spark: s.leadsByMonth, value: s.leadsByMonth?.at(-1) || 0, icon: MessageSquareText, href: '/admin/entries', hint: 'Messages and form answers', trend: trend(s.leadsByMonth) },
    { label: 'Unread messages', spark: s.messagesByMonth, value: s.unread, icon: Inbox, href: '/admin/messages', hint: `${s.newEntries} new form answers` },
  ];
}

function Spark({ data = [], strong }) {
  if (data.length < 2 || !data.some(Boolean)) return null;
  const max = Math.max(...data); const pts = data.map((v, i) => [(i * 100) / (data.length - 1), 26 - (v / max) * 22]);
  const line = smooth(pts); const col = strong ? '#ffffff' : 'rgb(var(--signal))';
  return (
    <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="mt-3 hidden h-8 w-full sm:block">
      <path d={`${line} L100,30 L0,30 Z`} fill={col} opacity={strong ? 0.16 : 0.1} />
      <path d={line} fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={strong ? 0.95 : 0.85} />
    </svg>
  );
}
function Stat({ label, value, icon: I, href, hint, trend: t, strong, spark }) {
  return (
    <Link href={href} className={cn('group relative flex min-h-[150px] flex-col rounded-3xl p-4 transition duration-300 hover:-translate-y-0.5 sm:min-h-[172px] sm:p-6', strong ? 'tex tex-signal' : 'panel tex-soft hover:border-signal/40')}>
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full sm:h-11 sm:w-11', strong ? 'bg-white/20 text-white ring-1 ring-white/30' : 'bg-gradient-to-br from-[#1b2a5a] to-[#0a1230] text-white shadow-[0_8px_18px_-8px_#0f1b3d] ring-1 ring-white/10')}><I size={18} /></span>
        <span className={cn('text-[0.82rem] font-medium leading-tight sm:text-[0.95rem]', strong ? 'text-white/90' : 'text-ink')}>{label}</span>
        <ArrowRight size={16} className={cn('ml-auto -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100', strong ? 'text-white' : 'text-signal')} />
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5 pt-5 sm:pt-6">
        <p className={cn('font-display text-[1.55rem] sm:text-[2.1rem] font-bold leading-none tracking-tight tabular-nums', strong ? 'text-white' : 'text-ink')}>{value}</p>
        {t && <Pill t={t} strong={strong} />}
      </div>
      <Spark data={spark} strong={strong} />
      {hint && <p className={cn('mt-2.5 line-clamp-2 text-[0.75rem] sm:mt-3 sm:truncate sm:text-[0.82rem]', strong ? 'text-white/80' : 'text-muted')}>{hint}</p>}
    </Link>
  );
}
function Pill({ t, strong }) {
  const I = t.up ? TrendingUp : TrendingDown;
  return <span title="Compared with last month" className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold', strong ? 'bg-white/20 text-white' : t.up ? 'bg-good/15 text-good' : 'bg-bad/10 text-bad')}><I size={13} />{t.pct}%</span>;
}

/* ---------- Line chart (SVG, no chart library: keeps the admin light) ---------- */
function niceMax(v) { const m = 10 ** Math.floor(Math.log10(v)); for (const k of [1, 2, 2.5, 5, 10]) if (k * m >= v) return k * m; return v; }
function smooth(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function ChartCard({ s }) {
  const tabs = s.shop ? [
    { id: 'leads', label: 'Leads', series: [{ name: 'Messages', color: BLUE, data: s.messagesByMonth }, { name: 'Form answers', color: CYAN, data: s.entriesByMonth }] },
    { id: 'orders', label: 'Orders', series: [{ name: 'Orders', color: BLUE, data: s.ordersByMonth }] },
    { id: 'revenue', label: 'Revenue', money: s.currency, series: [{ name: `Paid (${s.currency})`, color: BLUE, data: s.revenueByMonth }] },
  ] : [{ id: 'content', label: 'Content', series: [{ name: 'Projects', color: BLUE, data: s.projectsByMonth }, { name: 'Posts', color: CYAN, data: s.postsByMonth }] }];
  const [tab, setTab] = useState(tabs[0].id);
  const t = tabs.find((x) => x.id === tab) || tabs[0];
  return (
    <section className="panel flex flex-col p-5 sm:p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Last six months</h2><p className="text-sm text-muted">{s.months[0]} to {s.months.at(-1)}</p></div>
        {tabs.length > 1 && (
          <div role="tablist" className="flex rounded-full border border-line bg-raised/60 p-1">
            {tabs.map((x) => <button key={x.id} role="tab" aria-selected={x.id === tab} onClick={() => setTab(x.id)} className={cn('rounded-full px-3.5 py-1.5 text-sm font-medium transition', x.id === tab ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>{x.label}</button>)}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        {t.series.map((x) => <span key={x.name} className="inline-flex items-center gap-2 text-body"><span className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{x.name}<b className="font-semibold text-ink">{t.money ? money(sum(x.data), t.money) : sum(x.data)}</b></span>)}
      </div>
      <LineChart key={t.id} labels={s.months} series={t.series} fmt={(v) => (t.money ? money(v, t.money) : v)} />
    </section>
  );
}
function LineChart({ labels, series, fmt, every = 1 }) {
  const W = 600, H = 220; const [hover, setHover] = useState(null); const box = useRef(null);
  const max = niceMax(Math.max(1, ...series.flatMap((x) => x.data)));
  const X = (i) => (labels.length === 1 ? W / 2 : (i * W) / (labels.length - 1));
  const Y = (v) => H - (v / max) * (H - 14) - 2;
  const paths = useMemo(() => series.map((x) => { const pts = x.data.map((v, i) => [X(i), Y(v)]); const line = smooth(pts); return { ...x, line, area: `${line} L${W},${H} L0,${H} Z` }; }), [series, max]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (e) => { const r = box.current.getBoundingClientRect(); setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((e.clientX - r.left) / r.width) * (labels.length - 1))))); };
  return (
    <div className="mt-5 grid flex-1 grid-cols-[auto_1fr] grid-rows-[1fr_auto] gap-x-3">
      <div className="flex min-h-60 flex-col justify-between pb-1 text-right text-xs tabular-nums text-muted">{[1, 0.75, 0.5, 0.25, 0].map((k) => <span key={k}>{fmt(max >= 20 ? Math.round(max * k) : Math.round(max * k * 100) / 100)}</span>)}</div>
      <div ref={box} className="relative min-h-60 touch-none" onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {[0, 25, 50, 75, 100].map((k) => <span key={k} className="absolute inset-x-0 border-t border-dashed border-muted/20" style={{ top: `${k}%` }} />)}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs>{paths.map((p, n) => <linearGradient key={n} id={`ga${n}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.color} stopOpacity=".22" /><stop offset="1" stopColor={p.color} stopOpacity="0" /></linearGradient>)}</defs>
          {paths.map((p, n) => <path key={`a${n}`} d={p.area} fill={`url(#ga${n})`} className="pp-fade" />)}
          {paths.map((p, n) => <path key={`l${n}`} d={p.line} fill="none" stroke={p.color} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="pp-fade" />)}
        </svg>
        {hover != null && (
          <>
            <span className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-signal/50" style={{ left: `${(X(hover) / W) * 100}%` }} />
            {series.map((x) => <span key={x.name} className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-surface shadow" style={{ left: `${(X(hover) / W) * 100}%`, top: `${(Y(x.data[hover]) / H) * 100}%`, borderColor: x.color }} />)}
            <div className={cn('pointer-events-none absolute top-2 z-10 min-w-[8.5rem] whitespace-nowrap panel px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.45)]', hover > labels.length / 2 ? '-translate-x-[calc(100%+12px)]' : 'translate-x-3')} style={{ left: `${(X(hover) / W) * 100}%` }}>
              <p className="text-xs font-medium text-muted">{labels[hover]}</p>
              {series.map((x) => <p key={x.name} className="mt-1 flex items-center justify-between gap-4 text-sm"><span className="inline-flex items-center gap-1.5 text-body"><span className="h-2 w-2 rounded-full" style={{ background: x.color }} />{x.name}</span><b className="font-semibold tabular-nums text-ink">{fmt(x.data[hover])}</b></p>)}
            </div>
          </>
        )}
      </div>
      <span />
      <div className="relative mt-3 h-4 text-xs text-muted">{labels.map((l, i) => (i !== labels.length - 1 && (i % every || labels.length - 1 - i < every / 2 + 0.5) ? null : <span key={`${l}${i}`} className="absolute whitespace-nowrap" style={{ left: `${labels.length > 1 ? (i / (labels.length - 1)) * 100 : 50}%`, transform: `translateX(${i === 0 ? 0 : i === labels.length - 1 ? -100 : -50}%)` }}>{l}</span>))}</div>
    </div>
  );
}

/* ---------- Visitors (counted by /api/track, no cookies) ---------- */
function Visitors({ v }) {
  const [range, setRange] = useState(30);
  const n = v.visitorsByDay.length; const from = Math.max(0, n - range);
  const labels = v.days.slice(from).map((d) => { const [m, day] = d.split('-'); return `${Number(day)} ${new Date(2000, Number(m) - 1, 1).toLocaleString('en-US', { month: 'short' })}`; });
  const sumR = (a) => sum(a.slice(from));
  const devTotal = sum(Object.values(v.devices || {})) || 1;
  const dev = [['mobile', 'Phones', Smartphone, '#2563eb'], ['desktop', 'Computers', Monitor, '#06b6d4'], ['tablet', 'Tablets', Tablet, '#6366f1']].map(([k, l, I, c]) => ({ k, l, I, c, n: v.devices?.[k] || 0 }));
  const tiles = [
    ['Today', v.today.visitors, `${v.today.views} page views`, Users],
    ['Yesterday', v.yesterday.visitors, `${v.yesterday.views} page views`, CalendarDays],
    [`Last ${range} days`, sumR(v.visitorsByDay), `${sumR(v.viewsByDay)} page views`, Eye],
    ['New visitors', v.total.newVisitors, 'First visit in 30 days', Sparkles],
  ];
  const maxPage = v.pages[0]?.[1] || 1;
  return (
    <div className="dash-in grid gap-4 lg:grid-cols-3">
      <section className="panel flex flex-col p-5 sm:p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Visitors</h2>
            <p className="flex items-center gap-2 text-sm text-muted"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-good" /></span><b className="font-semibold text-ink">{v.online.n}</b> on the site right now</p>
          </div>
          <div role="tablist" className="flex rounded-full border border-line bg-raised/60 p-1">
            {[7, 14, 30].map((r) => <button key={r} role="tab" aria-selected={r === range} onClick={() => setRange(r)} className={cn('rounded-full px-3 py-1.5 text-sm font-medium transition', r === range ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>{r} days</button>)}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tiles.map(([l, val, h, I], i) => (
            <div key={l} className={cn('rounded-2xl p-3.5', i === 0 ? 'tex tex-signal' : 'bg-raised/60')}>
              <p className={cn('flex items-center gap-1.5 text-xs font-medium', i === 0 ? 'text-white/85' : 'text-muted')}><I size={13} />{l}</p>
              <p className={cn('mt-1.5 font-display text-2xl font-bold tabular-nums', i === 0 ? 'text-white' : 'text-ink')}>{val}</p>
              <p className={cn('truncate text-[11px]', i === 0 ? 'text-white/75' : 'text-muted')}>{h}</p>
            </div>
          ))}
        </div>
        <LineChart key={range} labels={labels} every={range > 14 ? 6 : range > 7 ? 3 : 1} series={[{ name: 'Visitors', color: BLUE, data: v.visitorsByDay.slice(from) }, { name: 'Page views', color: CYAN, data: v.viewsByDay.slice(from) }]} fmt={(x) => x} />
        {!v.total.views && <p className="mt-3 rounded-2xl bg-raised/60 px-4 py-3 text-sm text-muted">Counting started with this update. Visitors appear here as people open the site; your own visits while signed in are not counted.</p>}
      </section>
      <section className="panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Top pages</h2>
        <ul className="mt-3 space-y-2.5">
          {v.pages.length ? v.pages.map(([p, c]) => (
            <li key={p}>
              <div className="flex items-baseline justify-between gap-3 text-sm"><a href={p} target="_blank" rel="noopener" className="truncate text-body hover:text-signal">{p === '/' ? 'Home' : p}</a><b className="font-semibold tabular-nums text-ink">{c}</b></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-signal to-signal2" style={{ width: `${Math.max(4, (c / maxPage) * 100)}%` }} /></div>
            </li>
          )) : <li className="py-6 text-center text-sm text-muted">No visits counted yet.</li>}
        </ul>
        <h3 className="mt-6 text-sm font-semibold text-ink">Where they come from</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {v.refs.length ? v.refs.map(([r, c]) => <span key={r} className="inline-flex items-center gap-1.5 rounded-full bg-raised/70 px-2.5 py-1 text-xs text-body"><Globe2 size={12} className="text-muted" />{r === 'direct' ? 'Direct or app' : r}<b className="font-semibold text-ink">{c}</b></span>) : <span className="text-sm text-muted">Nothing yet.</span>}
        </div>
        <h3 className="mt-6 text-sm font-semibold text-ink">Devices</h3>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-raised">{dev.map((d) => <span key={d.k} style={{ width: `${(d.n / devTotal) * 100}%`, background: d.c }} />)}</div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-body">{dev.map((d) => <span key={d.k} className="inline-flex items-center gap-1.5"><d.I size={13} style={{ color: d.c }} />{d.l}<b className="text-ink">{Math.round((d.n / devTotal) * 100)}%</b></span>)}</div>
      </section>
    </div>
  );
}

/* ---------- What needs you (the textured highlight card) ---------- */
function Insight({ s }) {
  const tips = [
    s.verifying && { text: `${s.verifying} order${s.verifying > 1 ? 's are' : ' is'} waiting for you to check the payment. Confirm ${s.verifying > 1 ? 'them' : 'it'} so the work can start.`, href: '/admin/orders', cta: 'Check payments', icon: ShoppingBag },
    s.unread && { text: `You have ${s.unread} unread message${s.unread > 1 ? 's' : ''}. A reply within a few hours wins far more projects.`, href: '/admin/messages', cta: 'Open messages', icon: Inbox },
    s.newEntries && { text: `${s.newEntries} new form answer${s.newEntries > 1 ? 's' : ''} came in. Read and mark them so none slip through.`, href: '/admin/entries', cta: 'See answers', icon: ClipboardList },
    s.notFound && { text: `${s.notFound} broken address${s.notFound > 1 ? 'es were' : ' was'} visited in the last 30 days. Redirect them to keep visitors and rankings.`, href: '/admin/not-found-log', cta: 'Fix 404s', icon: Unlink },
  ].filter(Boolean);
  const tip = tips[0] || { text: s.shop ? 'All caught up: no unread messages, payments to check or broken links. A good moment to publish a new post or case study.' : 'All caught up. A good moment to add a new project or post.', href: s.shop ? '/admin/posts/new' : '/admin/projects/new', cta: s.shop ? 'Write a post' : 'Add a project', icon: CheckCircle2 };
  return (
    <section className="tex tex-signal flex flex-col rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/95 text-signal"><Sparkles size={18} /></span>
        <h2 className="text-lg font-semibold">Needs your attention</h2>
        {tips.length > 1 && <span className="ml-auto rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{tips.length} things</span>}
      </div>
      <p className="mt-4 text-[1.05rem] font-semibold leading-snug">{tip.text}</p>
      {tips.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">{tips.slice(1).map((x) => <Link key={x.href} href={x.href} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium ring-1 ring-white/20 transition hover:bg-white/25"><x.icon size={12} />{x.cta}</Link>)}</div>
      )}
      <Link href={tip.href} className="mt-5 inline-flex w-fit items-center gap-1.5 self-end rounded-full bg-white px-4 py-2 text-sm font-semibold text-signal shadow-[0_10px_24px_-10px_rgb(0_0_0/.4)] transition hover:gap-2.5">{tip.cta}<ArrowRight size={15} /></Link>
    </section>
  );
}

/* ---------- What is on the site (donut) ---------- */
function ContentDonut({ c }) {
  const parts = [['Projects', c.projects, '#1d4ed8', '/admin/projects'], ['Posts', c.posts, '#38bdf8', '/admin/posts'], ['Pitch sites', c.pitchSites, '#06b6d4', '/admin/pitch-sites'], ['Case studies', c.caseStudies, '#6366f1', '/admin/case-studies'], ['Services', c.services, '#0f1b3d', '/admin/services'], ['Products', c.apps, '#10b981', '/admin/apps']].filter((p) => p[1] > 0);
  const total = sum(parts.map((p) => p[1]));
  const R = 40, C = 2 * Math.PI * R, gap = parts.length > 1 ? 3 : 0; let at = 0;
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-lg font-semibold">On the site</h2>
      <div className="mt-4 flex items-center gap-5">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-raised" />
            {parts.map(([l, n, col]) => { const len = (n / total) * C; const el = <circle key={l} cx="50" cy="50" r={R} fill="none" stroke={col} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${Math.max(len - gap, 0.1)} ${C}`} strokeDashoffset={-at} className="pp-fade" />; at += len; return el; })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center"><span><span className="block font-display text-2xl font-bold leading-none text-ink">{total}</span><span className="text-[11px] text-muted">items</span></span></div>
        </div>
        <ul className="min-w-0 flex-1 space-y-1.5 text-sm">
          {parts.map(([l, n, col, h]) => <li key={l}><Link href={h} className="flex items-center gap-2 rounded-lg px-1.5 py-0.5 text-body transition hover:bg-raised hover:text-ink"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: col }} /><span className="truncate">{l}</span><b className="ml-auto font-semibold tabular-nums text-ink">{n}</b></Link></li>)}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Latest orders and messages ---------- */
function OrdersTable({ orders = [] }) {
  return (
    <section className="panel overflow-hidden lg:col-span-2">
      <Head title="Latest orders" href="/admin/orders" />
      {orders.length ? (
        <div className="overflow-x-auto px-3 pb-3 sm:px-4">
          <table className="admin-table min-w-[560px]">
            <thead><tr><th>Package</th><th>Customer</th><th>Amount</th><th>Date</th><th className="text-right">Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id} className="group border-b border-line/60 last:border-0">
                  <td className="px-3 py-3"><Link href={`/admin/orders/${o._id}`} className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-signal/10 text-signal"><Package size={15} /></span><span className="min-w-0"><span className="block truncate font-medium text-ink group-hover:text-signal">{o.package?.name || 'Order'}</span>{o.number && <span className="text-xs text-muted">#{o.number}</span>}</span></Link></td>
                  <td className="px-3 py-3 text-body">{o.customer?.name || '—'}</td>
                  <td className="px-3 py-3 font-semibold tabular-nums text-ink">{o.amount != null ? money(o.amount, o.currency || 'USD') : '—'}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-body">{fmtDate(o.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td className="px-3 py-3 text-right"><Status s={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>No orders yet.</Empty>}
    </section>
  );
}
function Messages({ list = [], unread }) {
  return (
    <section className="panel overflow-hidden">
      <Head title="Latest messages" href="/admin/messages" badge={unread ? `${unread} unread` : null} />
      {list.length ? (
        <ul className="px-2 pb-2">
          {list.map((m) => (
            <li key={m._id}>
              <Link href="/admin/messages" className="flex gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-raised/60">
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold', m.read ? 'bg-raised text-muted' : 'bg-gradient-to-br from-signal to-signal2 text-white')}>{(m.name || '?').slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2"><span className={cn('truncate', m.read ? 'text-body' : 'font-semibold text-ink')}>{m.name}</span><span className="shrink-0 text-xs text-muted">{fmtDate(m.createdAt, { month: 'short', day: 'numeric' })}</span></span>
                  <span className="block truncate text-sm text-muted">{m.message}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty>No messages yet.</Empty>}
    </section>
  );
}
const Head = ({ title, href, badge }) => (
  <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
    <h2 className="flex items-center gap-2 text-lg font-semibold">{title}{badge && <span className="rounded-full bg-signal/15 px-2 py-0.5 text-xs font-semibold text-signal">{badge}</span>}</h2>
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-signal hover:gap-1.5">See all<ArrowRight size={14} /></Link>
  </div>
);
const Empty = ({ children }) => <p className="px-5 py-10 text-center text-sm text-muted">{children}</p>;

function Skeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className={cn('h-[172px] animate-pulse rounded-3xl', i ? 'panel' : 'bg-signal/20')} />)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><div className="panel h-[360px] animate-pulse lg:col-span-2" /><div className="panel h-[360px] animate-pulse" /></div>
    </div>
  );
}

function SeedBox({ onDone }) {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const go = async () => { setBusy(true); try { await api('/api/admin/seed', { method: 'POST' }); setMsg('Starter content added.'); onDone(); } catch (e) { setMsg(e.message); } setBusy(false); };
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-signal/40 bg-signal/10 p-5">
      <div><p className="font-semibold text-ink">Your database is empty</p><p className="text-sm text-muted">Load your existing projects, packages, resume, FAQ and posts so you can edit them.</p>{msg && <p className="mt-1 text-sm text-ink">{msg}</p>}</div>
      <button onClick={go} disabled={busy} className="btn-primary btn-sm">{busy ? 'Loading…' : 'Load starter content'}</button>
    </div>
  );
}
