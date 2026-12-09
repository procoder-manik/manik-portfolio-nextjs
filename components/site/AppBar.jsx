'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, Briefcase, Layers, MessageCircle, Menu, X, BadgeDollarSign, PenSquare, FileText, UserRound, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/* In the installed app on a phone: a bottom bar like a native app (Home, Work, Services, Contact, More).
   "More" holds the rest, including the admin sign-in. Not shown in the browser, on computers or in the admin. */
const TABS = [['/', 'Home', Home], ['/portfolio', 'Work', Briefcase], ['/services', 'Services', Layers], ['/contact', 'Contact', MessageCircle]];
const MORE = [['/pricing', 'Pricing', BadgeDollarSign], ['/blog', 'Blog', PenSquare], ['/resume', 'Resume', FileText], ['/account', 'My account', UserRound], ['/admin', 'Admin sign in', ShieldCheck]];

export default function AppBar() {
  const path = usePathname(); const [on, setOn] = useState(false); const [more, setMore] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)'); const nar = window.matchMedia('(max-width: 767px)');
    const sync = () => { const v = (mq.matches || window.navigator.standalone === true) && nar.matches; setOn(v); document.documentElement.toggleAttribute('data-appbar', v); };
    sync(); mq.addEventListener?.('change', sync); nar.addEventListener?.('change', sync);
    return () => { mq.removeEventListener?.('change', sync); nar.removeEventListener?.('change', sync); document.documentElement.removeAttribute('data-appbar'); };
  }, []);
  useEffect(() => { setMore(false); }, [path]);
  if (!on) return null;
  const is = (h) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/'));
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-[84] bg-[#070c1e]/55 backdrop-blur-sm" onClick={() => setMore(false)}>
          <div onClick={(e) => e.stopPropagation()} className="sheet-in absolute inset-x-0 bottom-0 rounded-t-[28px] border border-line bg-surface p-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-2"><h2 className="font-display font-bold text-ink">More</h2><button type="button" aria-label="Close" onClick={() => setMore(false)} className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted"><X size={17} /></button></div>
            <ul>{MORE.map(([h, l, I]) => <li key={h}><a href={h} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[0.98rem] font-medium text-ink active:bg-raised"><span className="grid h-10 w-10 place-items-center rounded-full bg-signal/10 text-signal"><I size={18} /></span>{l}</a></li>)}</ul>
          </div>
        </div>
      )}
      <nav aria-label="App" className="no-print fixed inset-x-0 bottom-0 z-[85] border-t border-line/70 bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="mx-auto flex max-w-md items-stretch justify-around px-1">
          {TABS.map(([h, l, I]) => (
            <li key={h} className="flex-1"><Link href={h} className={cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition active:scale-95', is(h) ? 'text-signal' : 'text-muted')}><span className={cn('grid h-8 w-12 place-items-center rounded-full transition', is(h) && 'bg-signal/10')}><I size={19} /></span>{l}</Link></li>
          ))}
          <li className="flex-1"><button type="button" onClick={() => setMore(!more)} className="flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted transition active:scale-95"><span className="grid h-8 w-12 place-items-center"><Menu size={19} /></span>More</button></li>
        </ul>
      </nav>
    </>
  );
}
