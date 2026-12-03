'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, LogOut, User, ExternalLink, CornerDownLeft, PanelLeftClose, PanelLeftOpen, Bell, LayoutDashboard, ShoppingBag, Inbox, MessageSquareText, Briefcase, PenSquare, Download, BellRing, Check, UserPlus } from 'lucide-react';
import Sidebar, { NAV } from '@/components/admin/Sidebar';
import { ThemeToggle } from '@/components/site/Header';
import { cn, fmtDate } from '@/lib/utils';
import { can, areaForPath, ROLES } from '@/lib/roles';

/* The admin frame: navy menu on the left (folds to icons on a computer, slides in on a phone), a top bar with page search
   (Ctrl K), notifications, mode switch and profile, and on phones an app-style bar at the bottom.
   The admin can be installed as an app (manifest and service worker in /public). */
export default function Shell({ role = 'administrator', name = '', children }) {
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(false);
  const [find, setFind] = useState(false);
  const path = usePathname();
  const shop = can(role, 'shop');
  const note = useNotifications(shop);

  useEffect(() => { try { setMini(localStorage.getItem('admin-nav-mini') === '1'); } catch {} }, []);
  const toggleMini = () => setMini((m) => { try { localStorage.setItem('admin-nav-mini', m ? '0' : '1'); } catch {} return !m; });
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind((v) => !v); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); toggleMini(); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  // Light that follows the pointer on textured cards (the public site does this in Motion.jsx).
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return undefined;
    const m = (e) => { const c = e.target.closest?.('.tex'); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); } };
    document.addEventListener('pointermove', m, { passive: true }); return () => document.removeEventListener('pointermove', m);
  }, []);
  // Phones: every admin table turns into a list of cards. Each cell gets its column name (data-label) for that layout.
  useEffect(() => {
    const label = () => document.querySelectorAll('table.admin-table').forEach((t) => {
      const heads = [...t.querySelectorAll('thead th')].map((h) => h.textContent.trim());
      if (!heads.length) return;
      t.classList.add('stack');
      t.querySelectorAll('tbody tr').forEach((r) => [...r.children].forEach((c, i) => { if (c.colSpan === 1 && c.getAttribute('data-label') !== (heads[i] || '')) c.setAttribute('data-label', heads[i] || ''); }));
    });
    label();
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; label(); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, [path]);
  // Installable app: register the service worker (scope /admin).
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin' }).catch(() => {}); }, []);

  return (
    <div className="admin min-h-screen bg-base">
      <Sidebar role={role} open={open} mini={mini} onClose={() => setOpen(false)} />
      <div className={cn('transition-[padding] duration-300 ease-out', mini ? 'lg:pl-[80px]' : 'lg:pl-[268px]')}>
        <header className="sticky top-0 z-30 border-b border-line/60 bg-base/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 sm:gap-3 sm:px-8">
            <button onClick={() => setOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink active:scale-95 lg:hidden" aria-label="Open menu"><Menu size={18} /></button>
            <button onClick={toggleMini} title={mini ? 'Show the full menu (Ctrl B)' : 'Fold the menu to icons (Ctrl B)'} aria-label={mini ? 'Show the full menu' : 'Fold the menu to icons'} className="hidden h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-signal/40 lg:grid">{mini ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
            <button onClick={() => setFind(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-sm text-muted shadow-[var(--shadow-soft)] transition hover:border-signal/40 sm:max-w-md">
              <Search size={16} className="shrink-0" /><span className="truncate">Find a page or setting…</span>
              <kbd className="ml-auto hidden rounded-md border border-line bg-raised px-1.5 py-0.5 font-sans text-[11px] text-muted sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              <InstallButton />
              {shop && <Notifications note={note} />}
              <ThemeToggle className="hidden bg-surface sm:grid" cfg={{ showTones: false }} />
              <Profile name={name} role={role} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-5 sm:px-8 sm:pt-8 lg:pb-20">{children}</main>
      </div>
      <BottomBar role={role} unread={note.counts} onMenu={() => setOpen(true)} />
      {find && <Finder role={role} onClose={() => setFind(false)} />}
    </div>
  );
}

/* ---------- Notifications: checked every minute while the admin is open ---------- */
function useNotifications(on) {
  const [items, setItems] = useState([]); const [seenAt, setSeenAt] = useState(0);
  const known = useRef(null);
  const load = useCallback(() => {
    if (!on) return;
    fetch('/api/admin/notifications').then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d?.items) return;
      const fresh = known.current ? d.items.filter((x) => !known.current.has(x.id)) : [];
      known.current = new Set(d.items.map((x) => x.id));
      setItems(d.items);
      // New since the last check: a system notification when allowed (works in the installed app while it is open or in the background).
      if (fresh.length && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const x = fresh[0];
        navigator.serviceWorker?.ready.then((reg) => reg.showNotification(x.title, { body: fresh.length > 1 ? `${x.body || ''}\n+${fresh.length - 1} more` : x.body || '', tag: x.id, icon: '/admin-icon-192.png', badge: '/admin-icon-192.png', data: { url: x.href } })).catch(() => {});
      }
    }).catch(() => {});
  }, [on]);
  useEffect(() => {
    try { setSeenAt(Number(localStorage.getItem('admin-bell-seen') || 0)); } catch {}
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
    const v = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [load]);
  const fresh = items.filter((x) => new Date(x.at).getTime() > seenAt).length;
  const counts = { messages: items.filter((x) => x.type === 'message' && x.unread).length, orders: items.filter((x) => x.type === 'order' && x.unread).length, entries: items.filter((x) => x.type === 'entry' && x.unread).length };
  // Badge on the installed app icon and a count in the tab title.
  useEffect(() => {
    try { if (fresh) navigator.setAppBadge?.(fresh); else navigator.clearAppBadge?.(); } catch {}
    const t = document.title.replace(/^\(\d+\)\s*/, ''); document.title = fresh ? `(${fresh}) ${t}` : t;
  }, [fresh]);
  const markSeen = () => { const now = Date.now(); setSeenAt(now); try { localStorage.setItem('admin-bell-seen', String(now)); } catch {} };
  return { items, fresh, seenAt, markSeen, counts, reload: load };
}

const ICON = { message: Inbox, entry: MessageSquareText, order: ShoppingBag, customer: UserPlus };
function Notifications({ note }) {
  const [open, setOpen] = useState(false); const box = useRef(null);
  const [perm, setPerm] = useState('default');
  useEffect(() => { if (typeof Notification !== 'undefined') setPerm(Notification.permission); }, []);
  useEffect(() => { if (!open) return; const h = (e) => !box.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [open]);
  const toggle = () => { setOpen((o) => { if (!o) note.reload(); return !o; }); };
  const allow = async () => { try { setPerm(await Notification.requestPermission()); } catch {} };
  return (
    <div className="relative" ref={box}>
      <button onClick={toggle} aria-expanded={open} aria-label={`Notifications${note.fresh ? `, ${note.fresh} new` : ''}`} className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-signal/40 active:scale-95">
        <Bell size={17} className={note.fresh ? 'animate-[bellRing_1.2s_ease-in-out_2]' : ''} />
        {note.fresh > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white ring-2 ring-base">{note.fresh > 9 ? '9+' : note.fresh}</span>}
      </button>
      {open && (
        <div className="pp-fade fixed inset-x-3 top-[calc(4.25rem+env(safe-area-inset-top))] z-50 overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_30px_80px_-24px_rgba(0,0,0,.5)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]">
          <div className="tex tex-signal flex items-center justify-between gap-3 px-5 py-4">
            <div><p className="font-semibold">Notifications</p><p className="text-xs text-white/80">{note.fresh ? `${note.fresh} new since you last looked` : 'You are all caught up'}</p></div>
            {note.fresh > 0 && <button onClick={note.markSeen} className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/30 hover:bg-white/30"><Check size={13} />Mark all seen</button>}
          </div>
          {perm === 'default' && typeof Notification !== 'undefined' && (
            <button onClick={allow} className="flex w-full items-center gap-3 border-b border-line bg-signal/5 px-5 py-3 text-left text-sm text-ink hover:bg-signal/10"><BellRing size={16} className="shrink-0 text-signal" /><span>Get a phone or desktop alert for new messages and orders</span></button>
          )}
          <ul className="admin-scroll max-h-[min(60vh,440px)] overflow-y-auto p-2">
            {note.items.length ? note.items.map((x) => { const I = ICON[x.type] || Bell; const isNew = new Date(x.at).getTime() > note.seenAt; return (
              <li key={x.id}>
                <Link href={x.href} onClick={() => setOpen(false)} className="flex gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-raised/70">
                  <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full', isNew ? 'bg-gradient-to-br from-signal to-signal2 text-white' : 'bg-raised text-muted')}><I size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2"><span className={cn('truncate text-sm', isNew ? 'font-semibold text-ink' : 'text-body')}>{x.title}</span>{isNew && <span className="h-2 w-2 shrink-0 rounded-full bg-signal" />}</span>
                    {x.body && <span className="block truncate text-xs text-muted">{x.body}</span>}
                    <span className="text-[11px] text-muted/80">{ago(x.at)}</span>
                  </span>
                </Link>
              </li>
            ); }) : <li className="px-3 py-10 text-center text-sm text-muted">Nothing yet. New messages, form answers and orders show here.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
function ago(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`; return fmtDate(d, { month: 'short', day: 'numeric' });
}

/* ---------- Install as an app (shows only when the browser offers it) ---------- */
function InstallButton() {
  const [evt, setEvt] = useState(null);
  useEffect(() => { const h = (e) => { e.preventDefault(); setEvt(e); }; window.addEventListener('beforeinstallprompt', h); const d = () => setEvt(null); window.addEventListener('appinstalled', d); return () => { window.removeEventListener('beforeinstallprompt', h); window.removeEventListener('appinstalled', d); }; }, []);
  if (!evt) return null;
  return <button onClick={async () => { evt.prompt(); await evt.userChoice.catch(() => {}); setEvt(null); }} className="btn-primary btn-sm h-10 px-3 sm:px-4" title="Install the admin as an app"><Download size={15} /><span className="hidden sm:inline">Install app</span></button>;
}

/* ---------- Phones: app-style bar at the bottom ---------- */
function BottomBar({ role, unread, onMenu }) {
  const path = usePathname();
  const shop = can(role, 'shop');
  const tabs = (shop
    ? [['/admin', 'Home', LayoutDashboard], ['/admin/orders', 'Orders', ShoppingBag, unread.orders], ['/admin/messages', 'Messages', Inbox, unread.messages], ['/admin/entries', 'Leads', MessageSquareText, unread.entries]]
    : [['/admin', 'Home', LayoutDashboard], ['/admin/projects', 'Projects', Briefcase], ['/admin/posts', 'Posts', PenSquare]]
  ).filter(([h]) => h === '/admin' || can(role, areaForPath(h)));
  const on = (h) => (h === '/admin' ? path === h : path.startsWith(h));
  // Edit pages have their own Save bar at the bottom instead.
  if (/^\/admin\/(settings\/[^/]+|[^/]+\/[^/]+)$/.test(path) && !path.startsWith('/admin/orders/')) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Quick links">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
        {tabs.map(([h, l, I, n]) => (
          <Link key={h} href={h} className={cn('relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition active:scale-95', on(h) ? 'text-signal' : 'text-muted')}>
            <span className={cn('grid h-8 w-12 place-items-center rounded-full transition', on(h) && 'bg-signal/10')}><I size={19} /></span>{l}
            {n > 0 && <span className="absolute right-[calc(50%-20px)] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-bad px-1 text-[9px] font-bold text-white">{n > 9 ? '9+' : n}</span>}
          </Link>
        ))}
        <button onClick={onMenu} className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted transition active:scale-95"><span className="grid h-8 w-12 place-items-center rounded-full"><Menu size={19} /></span>Menu</button>
      </div>
    </nav>
  );
}

function Profile({ name, role }) {
  const [open, setOpen] = useState(false); const box = useRef(null); const router = useRouter();
  useEffect(() => { if (!open) return; const h = (e) => !box.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [open]);
  const logout = async () => { await fetch('/api/admin/auth', { method: 'DELETE' }); router.replace('/admin/login'); };
  const initials = (name || 'Admin').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Profile menu" className="flex items-center gap-2.5 rounded-full border border-line bg-surface p-1 transition hover:border-signal/40 active:scale-95 sm:pr-4">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-signal to-signal2 text-xs font-bold text-white">{initials}</span>
        <span className="hidden text-left leading-tight sm:block"><span className="block max-w-[10rem] truncate text-sm font-semibold text-ink">{name || 'Admin'}</span><span className="text-[11px] text-muted">{ROLES[role]?.label}</span></span>
      </button>
      {open && (
        <div className="pp-fade absolute right-0 top-12 z-50 w-60 overflow-hidden panel p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)]">
          <div className="flex items-center justify-between gap-2 px-3 py-2 sm:hidden"><span className="text-sm text-muted">Light or dark</span><ThemeToggle className="h-9 w-9" cfg={{ showTones: false }} /></div>
          <Link href="/admin/account" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-body hover:bg-raised hover:text-ink"><User size={15} />My account</Link>
          <a href="/" target="_blank" rel="noopener" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-body hover:bg-raised hover:text-ink"><ExternalLink size={15} />View the website</a>
          <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-bad hover:bg-bad/10"><LogOut size={15} />Sign out</button>
        </div>
      )}
    </div>
  );
}

/* Jump to any admin page by typing part of its name. Arrow keys move, Enter opens. */
function Finder({ role, onClose }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0); const router = useRouter();
  const all = useMemo(() => NAV.flatMap(([g, items]) => items.filter(([h]) => can(role, areaForPath(h))).map(([h, l, I]) => ({ h, l, I, g }))), [role]);
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return t ? all.filter((x) => `${x.l} ${x.g}`.toLowerCase().includes(t)) : all; }, [q, all]);
  useEffect(() => setI(0), [q]);
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  const go = (x) => { if (!x) return; onClose(); router.push(x.h); };
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#070c1e]/50 px-3 pt-[calc(10vh+env(safe-area-inset-top))] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pp-fade w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={18} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a page or setting…" className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(v + 1, list.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); } else if (e.key === 'Enter') go(list[i]); }} />
          <button onClick={onClose} className="rounded-md border border-line bg-raised px-1.5 py-0.5 text-[11px] text-muted">Esc</button>
        </div>
        <ul className="admin-scroll max-h-[55vh] overflow-y-auto p-2">
          {list.map((x, n) => (
            <li key={x.h}>
              <button onMouseEnter={() => setI(n)} onClick={() => go(x)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm', n === i ? 'bg-signal/10 text-ink' : 'text-body')}>
                <span className={cn('grid h-8 w-8 place-items-center rounded-lg', n === i ? 'bg-signal text-white' : 'bg-raised text-muted')}><x.I size={15} /></span>
                <span className="flex-1">{x.l}<span className="ml-2 text-xs text-muted">{x.g}</span></span>
                {n === i && <CornerDownLeft size={14} className="text-muted" />}
              </button>
            </li>
          ))}
          {!list.length && <li className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}
