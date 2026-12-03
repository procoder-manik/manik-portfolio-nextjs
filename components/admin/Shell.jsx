'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, LogOut, User, ExternalLink, CornerDownLeft } from 'lucide-react';
import Sidebar, { NAV } from '@/components/admin/Sidebar';
import { ThemeToggle } from '@/components/site/Header';
import { cn } from '@/lib/utils';
import { can, areaForPath, ROLES } from '@/lib/roles';

/* The admin frame: navy menu on the left, a light top bar with page search (Ctrl K), mode switch and the profile menu. */
export default function Shell({ role = 'administrator', name = '', children }) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState(false);
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind((v) => !v); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div className="admin min-h-screen bg-base">
      <Sidebar role={role} open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 border-b border-line/60 bg-base/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-8">
            <button onClick={() => setOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink lg:hidden" aria-label="Open menu"><Menu size={18} /></button>
            <button onClick={() => setFind(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-sm text-muted shadow-[var(--shadow-soft)] transition hover:border-signal/40 sm:max-w-md">
              <Search size={16} className="shrink-0" /><span className="truncate">Find a page or setting…</span>
              <kbd className="ml-auto hidden rounded-md border border-line bg-raised px-1.5 py-0.5 font-sans text-[11px] text-muted sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle className="bg-surface" cfg={{ showTones: false }} />
              <Profile name={name} role={role} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-8 sm:pt-8">{children}</main>
      </div>
      {find && <Finder role={role} onClose={() => setFind(false)} />}
    </div>
  );
}

function Profile({ name, role }) {
  const [open, setOpen] = useState(false); const box = useRef(null); const router = useRouter();
  useEffect(() => { if (!open) return; const h = (e) => !box.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [open]);
  const logout = async () => { await fetch('/api/admin/auth', { method: 'DELETE' }); router.replace('/admin/login'); };
  const initials = (name || 'Admin').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-1 pl-1 pr-1 transition hover:border-signal/40 sm:pr-4">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-signal to-signal2 text-xs font-bold text-white">{initials}</span>
        <span className="hidden text-left leading-tight sm:block"><span className="block max-w-[10rem] truncate text-sm font-semibold text-ink">{name || 'Admin'}</span><span className="text-[11px] text-muted">{ROLES[role]?.label}</span></span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)]">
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
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#070c1e]/50 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pp-fade w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={18} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a page or setting…" className="h-14 flex-1 bg-transparent text-ink outline-none placeholder:text-muted"
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(v + 1, list.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); } else if (e.key === 'Enter') go(list[i]); }} />
          <kbd className="rounded-md border border-line bg-raised px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <ul className="admin-scroll max-h-[50vh] overflow-y-auto p-2">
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
