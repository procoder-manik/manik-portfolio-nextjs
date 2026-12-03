'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/* Tells /api/track about each page view, after the page has loaded, without cookies.
   localStorage only remembers the last day this browser visited, so a person is counted once a day. */
export default function VisitBeacon() {
  const path = usePathname();
  useEffect(() => {
    if (!path || navigator.webdriver) return undefined;
    const t = setTimeout(() => {
      let n = 1, f = 0, id = '';
      try {
        const today = new Date().toDateString(); const s = localStorage;
        f = s.getItem('v-last') ? 0 : 1; n = s.getItem('v-last') === today ? 0 : 1; s.setItem('v-last', today);
        id = sessionStorage.getItem('v-id') || Math.random().toString(36).slice(2, 12); sessionStorage.setItem('v-id', id);
      } catch {}
      let r = '';
      try { if (document.referrer) { const u = new URL(document.referrer); if (u.host !== location.host) r = u.hostname; } } catch {}
      const w = window.innerWidth; const touch = matchMedia('(pointer: coarse)').matches;
      const d = touch && w < 768 ? 'mobile' : touch && w < 1200 ? 'tablet' : 'desktop';
      const body = JSON.stringify({ p: path, r, n, f, d, id });
      try { if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) fetch('/api/track', { method: 'POST', body, keepalive: true }); } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [path]);
  return null;
}
