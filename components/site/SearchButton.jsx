'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, X, ArrowUpRight, Loader2, CornerDownLeft } from 'lucide-react';

const HINTS = ['WordPress', 'SEO', 'Shopify', 'Dental', 'AI chatbot', 'Case studies'];

/* Search icon in the header. Opens a popup with live results; Enter shows every result on /search.
   Shortcut: Ctrl+K or Cmd+K, or "/" when not typing in a field. */
export default function SearchButton() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [res, setRes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  const router = useRouter();

  useEffect(() => {
    const k = (e) => {
      const typing = /input|textarea|select/i.test(e.target?.tagName || '') || e.target?.isContentEditable;
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    if (!open) return;
    setTimeout(() => input.current?.focus(), 30);
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.toggleAttribute('data-chat-open', true); // the floating contact button steps aside
    return () => { document.documentElement.style.overflow = ''; document.documentElement.removeAttribute('data-chat-open'); };
  }, [open]);
  useEffect(() => {
    const t = q.trim(); if (t.length < 2) { setRes([]); return; }
    setBusy(true); const ctl = new AbortController();
    const id = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal }).then((r) => r.json()).then((j) => { setRes(j.results || []); setSel(0); setBusy(false); }).catch(() => {}), 180);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);

  const go = (url) => { setOpen(false); setQ(''); router.push(url); };
  const all = () => q.trim().length >= 2 && go(`/search?q=${encodeURIComponent(q.trim())}`);
  const onKey = (e) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, res.length)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (res[sel]) go(res[sel].url); else all(); }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search the site" title="Search (Ctrl+K)"
        className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition hover:bg-raised">
        <Search size={17} />
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[2147483003] flex items-start justify-center bg-[#080e22]/55 px-3 pt-[max(12px,10vh)] backdrop-blur-[3px]" onClick={() => setOpen(false)} role="presentation">
          <div role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}
            className="flex max-h-[min(640px,80dvh)] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-[0_40px_100px_-30px_rgba(0,0,0,.7)]">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              {busy ? <Loader2 size={18} className="shrink-0 animate-spin text-muted" /> : <Search size={18} className="shrink-0 text-muted" />}
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} type="text" enterKeyHint="search" autoComplete="off" maxLength={120} placeholder="Search projects, services, case studies…" aria-label="Search the site"
                className="min-w-0 flex-1 bg-transparent py-2 text-base text-ink outline-none placeholder:text-muted" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="grid h-8 w-8 place-items-center rounded-full bg-raised text-muted hover:text-ink"><X size={16} /></button>
            </div>
            <div className="overflow-y-auto p-2">
              {q.trim().length < 2 && (
                <div className="p-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">Try</p>
                  <div className="mt-3 flex flex-wrap gap-2">{HINTS.map((h) => <button key={h} type="button" onClick={() => setQ(h)} className="rounded-full border border-line px-3 py-1.5 text-sm text-body hover:border-signal hover:text-ink">{h}</button>)}</div>
                </div>
              )}
              {q.trim().length >= 2 && !busy && !res.length && <p className="p-5 text-center text-sm text-muted">Nothing matched. Try a shorter word, or <Link href="/contact" onClick={() => setOpen(false)} className="font-medium text-signal">ask me directly</Link>.</p>}
              {res.map((r, i) => (
                <button key={r.url + r.title} type="button" onMouseEnter={() => setSel(i)} onClick={() => go(r.url)}
                  className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left ${sel === i ? 'bg-raised' : ''}`}>
                  <span className="mt-0.5 shrink-0 rounded-full bg-signal/10 px-2 py-0.5 text-[11px] font-semibold text-signal">{r.type}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{r.title}</span>{r.text && <span className="mt-0.5 block truncate text-sm text-muted">{r.text}</span>}</span>
                  <ArrowUpRight size={15} className="mt-1 shrink-0 text-muted" />
                </button>
              ))}
              {res.length > 0 && (
                <button type="button" onClick={all} className={`mt-1 flex w-full items-center justify-between rounded-2xl px-3 py-3 text-sm font-semibold text-signal ${sel === res.length ? 'bg-raised' : ''}`}>
                  See all results for “{q.trim()}” <CornerDownLeft size={15} />
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
