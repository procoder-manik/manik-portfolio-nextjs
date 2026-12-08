'use client';
import { useEffect, useState } from 'react';
import { Star, Trash2, Mail, Loader2, ArrowLeft, Search, Inbox, Phone, MessageCircle } from 'lucide-react';
import { api } from '@/components/admin/api';
import { fmtDate, cn } from '@/lib/utils';
import EmailComposer from '@/components/admin/EmailComposer';
import InfoTip from '@/components/site/InfoTip';
import { SECTION_INFO } from '@/lib/field-info';

/* Inbox: the list on the left, the open message on the right. On a phone the message opens as its own screen. */
export default function Messages() {
  const [items, setItems] = useState(null); const [sel, setSel] = useState(null);
  const [view, setView] = useState('all'); const [q, setQ] = useState('');
  useEffect(() => { api('/api/admin/messages').then((j) => setItems(j.items)).catch(() => setItems([])); }, []);
  const update = async (m, patch) => { const j = await api(`/api/admin/messages/${m._id}`, { method: 'PUT', body: patch }); setItems((a) => a.map((x) => (x._id === m._id ? j.item : x))); if (sel?._id === m._id) setSel(j.item); };
  const open = (m) => { setSel(m); if (!m.read) update(m, { read: true }); if (window.innerWidth < 1024) window.scrollTo({ top: 0 }); };
  const del = async (m) => { if (!confirm('Delete this message?')) return; await api(`/api/admin/messages/${m._id}`, { method: 'DELETE' }); setItems((a) => a.filter((x) => x._id !== m._id)); setSel(null); };
  const all = items || [];
  const t = q.trim().toLowerCase();
  const list = all.filter((m) => (view === 'unread' ? !m.read : view === 'starred' ? m.starred : true) && (!t || [m.name, m.email, m.service, m.message].join(' ').toLowerCase().includes(t)));
  const tabs = [['all', 'All', all.length], ['unread', 'Unread', all.filter((m) => !m.read).length], ['starred', 'Starred', all.filter((m) => m.starred).length]];
  const phone = (sel?.phone || '').replace(/[^\d+]/g, '');
  return (
    <div>
      <div className={cn('admin-head mb-5 flex flex-wrap items-end justify-between gap-4', sel && 'hidden lg:flex')}>
        <div><h1 className="flex items-center gap-2">Messages<InfoTip size={16} text={SECTION_INFO.messages} /></h1><p className="mt-1 text-sm text-muted">Everything sent from the contact form.</p></div>
        <label className="relative w-full sm:w-64"><Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages" className="field w-full rounded-full py-2.5 pl-10" aria-label="Search messages" /></label>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className={cn(sel && 'hidden lg:block')}>
          <div role="tablist" className="admin-tabs mb-3">{tabs.map(([k, l, n]) => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className="admin-tab">{l}<span className="n">{n}</span></button>)}</div>
          <div className="panel overflow-hidden p-2">
            {items === null && <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin text-muted" /></div>}
            {items && !list.length && <div className="flex flex-col items-center gap-2 px-6 py-12 text-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-signal/10 text-signal"><Inbox size={20} /></span><p className="text-sm text-muted">{all.length ? 'Nothing here.' : 'No messages yet. Contact form submissions land here.'}</p></div>}
            <ul className="space-y-0.5">
              {list.map((m) => (
                <li key={m._id}><button onClick={() => open(m)} className={cn('flex w-full gap-3 rounded-2xl px-3 py-3 text-left transition active:scale-[.99]', sel?._id === m._id ? 'bg-signal/10' : 'hover:bg-raised/60')}>
                  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold', m.read ? 'bg-raised text-muted' : 'bg-gradient-to-br from-signal to-signal2 text-white')}>{(m.name || '?').slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3"><span className={cn('truncate', m.read ? 'text-body' : 'font-semibold text-ink')}>{m.name}</span><span className="flex shrink-0 items-center gap-1.5 text-xs text-muted">{m.starred && <Star size={12} className="fill-amber text-amber" />}{fmtDate(m.createdAt, { month: 'short', day: 'numeric' })}</span></span>
                    <span className="mt-0.5 block truncate text-sm text-muted">{m.service ? `${m.service}: ` : ''}{m.message}</span>
                  </span>
                </button></li>
              ))}
            </ul>
          </div>
        </div>
        {sel ? (
          <article className="panel h-fit overflow-hidden">
            <div className="tex tex-signal px-5 pb-5 pt-4 sm:px-6">
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => setSel(null)} className="-ml-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium ring-1 ring-white/25 lg:hidden"><ArrowLeft size={15} />Inbox</button>
                <span className="hidden text-xs text-white/80 lg:block">{fmtDate(sel.createdAt, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                <div className="flex gap-1.5">
                  <button onClick={() => update(sel, { starred: !sel.starred })} className="grid h-9 w-9 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 hover:bg-white/25" aria-label={sel.starred ? 'Remove star' : 'Star'}><Star size={16} className={sel.starred ? 'fill-amber-300 text-amber-300' : ''} /></button>
                  <button onClick={() => update(sel, { read: false })} className="grid h-9 w-9 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 hover:bg-white/25" aria-label="Mark as unread" title="Mark as unread"><Mail size={16} /></button>
                  <button onClick={() => del(sel)} className="grid h-9 w-9 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 hover:bg-red-500/80" aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/95 text-lg font-bold text-signal">{(sel.name || '?').slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0"><h2 className="truncate text-xl font-semibold">{sel.name}</h2><a href={`mailto:${sel.email}`} className="block truncate text-sm text-white/85 underline-offset-2 hover:underline">{sel.email}</a></div>
              </div>
              {phone && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={`tel:${phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-signal"><Phone size={14} />Call</a>
                  <a href={`https://wa.me/${phone.replace(/^\+/, '')}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-sm font-semibold ring-1 ring-white/30"><MessageCircle size={14} />WhatsApp</a>
                </div>
              )}
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap gap-2 text-xs">{[sel.service, sel.budget, sel.phone, fmtDate(sel.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })].filter(Boolean).map((x) => <span key={x} className="rounded-full bg-raised px-3 py-1 font-medium text-body">{x}</span>)}</div>
              {(sel.pageUrl || sel.siteName || sel.subject) && (
                <dl className="mt-4 space-y-2 rounded-2xl border border-line bg-raised/40 p-4 text-sm">
                  {sel.subject && <div className="flex flex-wrap gap-x-2"><dt className="text-muted">Subject</dt><dd className="font-medium text-ink">{sel.subject}</dd></div>}
                  {sel.service && <div className="flex flex-wrap gap-x-2"><dt className="text-muted">About</dt><dd className="font-medium text-ink">{sel.service}{sel.category ? ` (${sel.category})` : ''}</dd></div>}
                  {sel.siteName && <div className="flex flex-wrap gap-x-2"><dt className="text-muted">Seen on</dt><dd className="text-ink">{sel.siteName}</dd></div>}
                  {sel.pageUrl && <div className="flex flex-wrap gap-x-2"><dt className="text-muted">Page</dt><dd className="min-w-0 break-all"><a href={sel.pageUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-signal hover:underline">{sel.pageUrl}</a></dd></div>}
                </dl>
              )}
              <p className="mt-5 whitespace-pre-wrap leading-relaxed text-ink">{sel.message}</p>
              {sel.autoReplied && <p className="mt-4 inline-flex rounded-full bg-good/15 px-3 py-1 text-xs font-medium text-good">Automatic thank-you email was sent</p>}
              {(sel.replies || []).length > 0 && (
                <div className="mt-6 space-y-3 border-t border-line pt-5">
                  {sel.replies.map((r, i) => <div key={i} className="ml-6 rounded-2xl rounded-tr-md bg-signal/10 p-4 text-sm"><p className="font-semibold text-ink">{r.subject}</p><p className="mt-1 whitespace-pre-wrap text-body">{r.message}</p><p className="mt-2 text-xs text-muted">You replied {fmtDate(r.at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p></div>)}
                </div>
              )}
              <div className="mt-6"><EmailComposer key={sel._id} target={{ messageId: sel._id }} defaultSubject={`Re: ${sel.subject || sel.service || 'your project'}`} onSent={() => api(`/api/admin/messages/${sel._id}`).then((j) => { setSel(j.item); setItems((a) => a.map((x) => (x._id === sel._id ? j.item : x))); })} /></div>
              <a href={`mailto:${sel.email}?subject=Re: your project`} className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"><Mail size={12} />Or open in your email app</a>
            </div>
          </article>
        ) : <div className="hidden flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-line p-12 text-center lg:flex"><span className="grid h-14 w-14 place-items-center rounded-full bg-signal/10 text-signal"><Mail size={22} /></span><p className="text-sm text-muted">Pick a message to read and reply.</p></div>}
      </div>
    </div>
  );
}
