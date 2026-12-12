'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, Mail } from 'lucide-react';
import ContactForm from '@/components/site/ContactForm';
import { track } from '@/lib/track';

const CALENDLY = 'https://calendly.com';

/** Calendly's own booking page in a frame. It reports its height and a finished booking by postMessage. */
function Booking({ url }) {
  const frame = useRef(null);
  const [src, setSrc] = useState('');
  const [height, setHeight] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== CALENDLY || e.source !== frame.current?.contentWindow) return;
      const { event, payload } = e.data || {};
      // While the form is open the frame has no width, and the height it reports then is wrong.
      if (event === 'calendly.page_height' && frame.current.offsetWidth) { const h = parseInt(payload?.height, 10); if (h > 300) setHeight(h); }
      if (event === 'calendly.event_scheduled') track('generate_lead', { method: 'calendly booking' });
    };
    window.addEventListener('message', onMessage);
    // Calendly only talks to the page when it knows which site it sits on, so the address is set here, in the browser.
    const u = new URL(url);
    u.searchParams.set('embed_domain', window.location.hostname);
    u.searchParams.set('embed_type', 'Inline');
    u.searchParams.set('primary_color', '2563eb');
    setSrc(u.toString());
    return () => window.removeEventListener('message', onMessage);
  }, [url]);
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl border border-line bg-white">
        {!ready && <p className="absolute inset-x-0 top-24 text-center text-sm" style={{ color: '#475569' }}>Loading the calendar…</p>}
        {src && <iframe ref={frame} src={src} title="Book a call on Calendly" onLoad={() => setReady(true)}
          className="relative block h-[1060px] w-full border-0 md:h-[720px]" style={height ? { height } : undefined} />}
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        Calendar not showing? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ink hover:text-signal">Open Calendly <ArrowUpRight size={14} /></a>
      </p>
    </div>
  );
}

export default function ContactTabs({ calendly = '', services, defaultService = '' }) {
  const canBook = calendly.startsWith(`${CALENDLY}/`);
  const [tab, setTab] = useState(canBook && !defaultService ? 'book' : 'message');
  // The calendar loads only once it is asked for, then stays so a half-made booking survives a switch.
  const [opened, setOpened] = useState(tab === 'book');
  const form = <div className="mx-auto max-w-3xl"><ContactForm services={services} defaultService={defaultService} /></div>;
  if (!canBook) return form;
  const open = (id) => { setTab(id); if (id === 'book') setOpened(true); };
  return (
    <>
      <div role="group" aria-label="How would you like to get in touch?" className="mx-auto mb-8 grid max-w-md grid-cols-2 gap-1 rounded-2xl border border-line bg-raised p-1">
        {[['book', CalendarDays, 'Book a call'], ['message', Mail, 'Send a message']].map(([id, Icon, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => open(id)}
            className={`flex h-12 items-center justify-center gap-2 rounded-xl px-2 text-sm font-medium transition ${tab === id ? 'bg-signal text-white' : 'text-muted hover:text-ink'}`}>
            <Icon size={17} className="shrink-0" />{label}
          </button>
        ))}
      </div>
      <div hidden={tab !== 'book'}>{opened && <Booking url={calendly} />}</div>
      <div hidden={tab !== 'message'}>{form}</div>
    </>
  );
}
