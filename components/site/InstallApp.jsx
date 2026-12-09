'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Share, X, MoreVertical, PlusSquare, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/* The website as an installable app (manifest in /app.webmanifest, worker in /sw.js).
   - The first visit shows one small card offering the install. Closing it, or installing, means it never shows again on that device.
   - The footer always has an Install link (InstallLink) until the app is installed.
   - Chrome, Edge and Android install with one tap. iPhone and iPad have no install button, so they get the two steps to follow. */
const KEY = 'mh-app';
const standalone = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
const ios = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch {} };
const SKIP = /^\/(admin|account|checkout|order|invoice|forms)(\/|$)/;

/* One shared state for the popup and the footer link. */
function useInstall() {
  const [s, set] = useState({ ready: false, native: false, ios: false, installed: false });
  useEffect(() => {
    const sync = () => set({ ready: true, native: Boolean(window.__mhInstallEvt), ios: ios(), installed: standalone() || read() === 'installed' });
    sync();
    window.addEventListener('mh-install-change', sync);
    return () => window.removeEventListener('mh-install-change', sync);
  }, []);
  const install = useCallback(async () => {
    const evt = window.__mhInstallEvt;
    if (!evt) return 'manual';
    try { evt.prompt(); } catch { return 'manual'; } // the browser only allows this from a real tap or click
    const choice = await evt.userChoice.catch(() => ({})); window.__mhInstallEvt = null;
    if (choice.outcome === 'accepted') { write('installed'); }
    window.dispatchEvent(new Event('mh-install-change')); return choice.outcome || 'dismissed';
  }, []);
  return { ...s, install };
}

/* Mounted once in the site layout: registers the worker, catches the browser's install offer and shows the first-visit card. */
export default function InstallApp() {
  const path = usePathname(); const st = useInstall();
  const [card, setCard] = useState(false); const [help, setHelp] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('/sw.js', { scope: '/' }).catch(() => {});
    const before = (e) => { e.preventDefault(); window.__mhInstallEvt = e; window.dispatchEvent(new Event('mh-install-change')); };
    const done = () => { write('installed'); window.__mhInstallEvt = null; setCard(false); window.dispatchEvent(new Event('mh-install-change')); };
    window.addEventListener('beforeinstallprompt', before); window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', done); };
  }, []);

  // First visit only: after the visitor has had a few seconds and scrolled a little. Never again once closed or installed.
  // The clock starts when the visit starts, so moving between pages or the browser's late install offer never restarts it.
  const t0 = useRef(Date.now());
  useEffect(() => {
    if (!st.ready || st.installed || read() || SKIP.test(path || '') || !(st.native || st.ios)) return undefined;
    const tick = setInterval(() => {
      if (read()) return clearInterval(tick);
      const secs = (Date.now() - t0.current) / 1000;
      if ((secs > 8 && window.scrollY > 240) || secs > 22) { clearInterval(tick); setCard(true); }
    }, 1000);
    return () => clearInterval(tick);
  }, [st.ready, st.installed, st.native, st.ios, path]);

  const close = () => { write('closed'); setCard(false); };
  const go = async () => { if (st.native) { const r = await st.install(); if (r === 'accepted') setCard(false); else if (r === 'manual') setHelp(true); else close(); } else setHelp(true); };

  return (
    <>
      {card && (
        <div role="dialog" aria-label="Install the app" className="no-print fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[75] animate-[popIn_.35s_cubic-bezier(.16,1,.3,1)_both] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]">
          <div className="tex tex-signal rounded-[26px] p-4 shadow-[0_30px_70px_-26px_rgba(10,18,48,.7)]">
            <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 hover:bg-white/25"><X size={16} /></button>
            <div className="flex items-center gap-3.5 pr-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/app-icon-192.png" alt="" width="52" height="52" className="h-[52px] w-[52px] rounded-2xl shadow-lg" />
              <div className="min-w-0"><p className="font-display text-[1.05rem] font-bold leading-tight">Get the app</p><p className="mt-0.5 text-sm text-white/85">Open the portfolio, services and contact with one tap, like any other app.</p></div>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={go} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white text-sm font-bold text-[#0f1b3d] shadow-[0_10px_24px_-10px_rgb(0_0_0/.5)] transition hover:-translate-y-0.5"><Download size={16} />Install the app</button>
              <button type="button" onClick={close} className="h-11 rounded-full px-4 text-sm font-semibold text-white/90 ring-1 ring-white/30 hover:bg-white/10">Not now</button>
            </div>
          </div>
        </div>
      )}
      {help && <InstallHelp onClose={() => { setHelp(false); setCard(false); write('closed'); }} />}
    </>
  );
}

/* Footer link: installs (or explains how). Once the app is open, it becomes the admin sign-in link instead. */
export function InstallLink({ className = '' }) {
  const st = useInstall(); const [help, setHelp] = useState(false);
  if (!st.ready) return null;
  if (st.installed) return <a href="/admin" className={cn('inline-flex items-center gap-1.5 font-medium text-ink hover:text-signal', className)}><ShieldCheck size={14} />Admin sign in</a>;
  return (
    <>
      <button type="button" onClick={async () => { if (!st.native || (await st.install()) === 'manual') setHelp(true); }} className={cn('inline-flex items-center gap-1.5 font-medium text-ink hover:text-signal', className)}><Download size={14} />Install the app</button>
      {help && <InstallHelp onClose={() => setHelp(false)} />}
    </>
  );
}

function InstallHelp({ onClose }) {
  const phone = ios();
  const steps = phone
    ? [[Share, 'Tap the Share button in Safari'], [PlusSquare, 'Choose "Add to Home Screen"'], [Download, 'Tap Add: the app icon appears on your home screen']]
    : [[MoreVertical, 'Open your browser menu (the three dots, or the install icon in the address bar)'], [Download, 'Choose "Install app" or "Add to Home screen"'], [PlusSquare, 'Confirm: the app opens in its own window']];
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#070c1e]/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="How to install" onClick={(e) => e.stopPropagation()} className="sheet-in w-full max-w-md rounded-t-[28px] border border-line bg-surface p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]">
        <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold text-ink">Install the app</h2><button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-ink"><X size={17} /></button></div>
        <ol className="mt-4 space-y-3">{steps.map(([I, t], i) => <li key={i} className="flex items-center gap-3 text-[0.95rem] text-body"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-signal/10 text-signal"><I size={18} /></span>{t}</li>)}</ol>
        <p className="mt-4 text-xs text-muted">Chrome and Edge can install with one tap. Firefox on a computer cannot install websites as apps.</p>
      </div>
    </div>
  );
}
