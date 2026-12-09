'use client';
import { useRef, useState } from 'react';
import { Plus, Trash2, Upload, ExternalLink, ChevronDown, Heart, Eye, FileCode2, ArrowUp } from 'lucide-react';
import { cn, fmtDate } from '@/lib/utils';

/* The designs of a pitch website. Design 1 is saved in html / designName (so websites made before this keep working),
   the others in designs[]. Each has a stable key, so its views and the client's choice survive renaming and reordering. */
const MAX = 8;
const DAY = { day: 'numeric', month: 'short', year: 'numeric' };
const newKey = () => `d${Math.random().toString(36).slice(2, 8)}`;
const nameFromFile = (f) => f.replace(/\.html?$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase());
const kb = (s) => (s ? `${Math.max(1, Math.round(new Blob([s]).size / 1024))} KB` : '');

export default function PitchDesigns({ f, doc, setDoc }) {
  const list = [{ key: doc.mainKey || 'main', name: doc.designName || '', html: doc.html || '' }, ...(doc.designs || []).map((d, k) => ({ key: d.key || `d${k + 2}`, name: d.name || '', html: d.html || '' }))];
  const [open, setOpen] = useState(() => (list.length === 1 ? [0] : list.map((d, i) => (!d.html ? i : -1)).filter((i) => i >= 0)));
  const save = (l) => setDoc({ ...doc, html: l[0]?.html || '', designName: l[0]?.name || '', mainKey: l[0]?.key || 'main', designs: l.slice(1) });
  const upd = (i, v) => save(list.map((d, k) => (k === i ? { ...d, ...v } : d)));
  const add = () => { if (list.length >= MAX) return; save([...list, { key: newKey(), name: '', html: '' }]); setOpen([...open, list.length]); };
  const remove = (i) => {
    if (!confirm(list.length === 1 ? 'Clear the HTML of this design?' : `Remove ${list[i].name || `Design ${i + 1}`}? Its HTML is deleted when you save.`)) return;
    if (list.length === 1) return save([{ ...list[0], html: '' }]);
    save(list.filter((_, k) => k !== i)); setOpen(open.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
  };
  const makeFirst = (i) => { const l = [...list]; const [d] = l.splice(i, 1); save([d, ...l]); };
  const views = doc.designViews || {};
  // The number in the client's link (?d=N) counts only designs that have HTML, as the page does.
  const linkNo = (i) => list.slice(0, i + 1).filter((d, k) => k === 0 || d.html.trim()).length;
  const saved = Boolean(doc._id && doc.slug);
  const multi = list.filter((d, k) => k === 0 || d.html.trim()).length > 1;
  const likes = [...(doc.likes || [])].reverse();

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink">{f.label} <span className="font-normal text-muted">({list.length})</span></p>
        {multi && <p className="text-xs text-muted">The client sees a small switcher and can send you the design they like.</p>}
      </div>

      {doc.likedDesign && (
        <div className="mb-3 rounded-2xl border border-[#ff6b8a]/35 bg-[#ff6b8a]/10 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Heart size={16} className="fill-[#ff4d73] text-[#ff4d73]" />The client chose <span className="text-[#e0365c]">{doc.likedDesign}</span>{doc.likedAt && <span className="font-normal text-muted">· {fmtDate(doc.likedAt, DAY)}</span>}</p>
          {likes.slice(0, 4).map((l, i) => (
            <div key={i} className="mt-2 rounded-xl bg-base/60 px-3 py-2 text-sm text-body">
              <span className="font-medium text-ink">{l.who || 'The client'}</span> chose <b>{l.name}</b>{l.device ? ` on a ${String(l.device).toLowerCase()}` : ''}{l.at ? `, ${fmtDate(l.at, DAY)}` : ''}
              {l.note && <p className="mt-1 whitespace-pre-line text-muted">“{l.note}”</p>}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        {list.map((d, i) => {
          const isOpen = open.includes(i); const liked = doc.likedKey === d.key; const empty = !d.html.trim();
          return (
            <DesignCard key={d.key} i={i} d={d} isOpen={isOpen} liked={liked} empty={empty} views={views[d.key] || 0} count={list.length}
              href={saved && !empty ? `/${doc.slug}${linkNo(i) > 1 ? `?d=${linkNo(i)}` : ''}` : ''}
              onToggle={() => setOpen(isOpen ? open.filter((x) => x !== i) : [...open, i])}
              onChange={(v) => upd(i, v)} onRemove={() => remove(i)} onFirst={() => makeFirst(i)} />
          );
        })}
      </div>

      <button type="button" onClick={add} disabled={list.length >= MAX} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line py-3 text-sm font-semibold text-signal transition hover:border-signal/60 hover:bg-signal/5 disabled:opacity-50">
        <Plus size={16} />{list.length >= MAX ? `Up to ${MAX} designs` : 'Add another design'}
      </button>
      <p className="mt-1.5 text-xs text-muted">Each design is a whole page of its own. Save, then use Preview to see it as the client will. Your own visits are not counted.</p>
    </div>
  );
}

function DesignCard({ i, d, isOpen, liked, empty, views, count, href, onToggle, onChange, onRemove, onFirst }) {
  const file = useRef(null); const [drag, setDrag] = useState(false); const [err, setErr] = useState('');
  const read = (fl) => {
    setErr('');
    if (!fl) return;
    if (!/\.html?$/i.test(fl.name) && fl.type !== 'text/html') return setErr('Choose an .html file.');
    if (fl.size > 3 * 1024 * 1024) return setErr('That file is over 3 MB. Put the images on Cloudinary and link them instead of embedding them.');
    const r = new FileReader();
    r.onload = () => onChange({ html: String(r.result || ''), ...(d.name ? {} : { name: nameFromFile(fl.name) }) });
    r.readAsText(fl);
  };
  return (
    <div className={cn('rounded-2xl border bg-raised/40 transition', liked ? 'border-[#ff6b8a]/50' : 'border-line/70', drag && 'border-signal bg-signal/5')}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); read(e.dataTransfer.files?.[0]); }}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-bold', i === 0 ? 'bg-gradient-to-br from-signal to-signal2 text-white' : 'bg-signal/10 text-signal')}>{i + 1}</span>
        <input value={d.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={`Design ${i + 1}, for example Modern`} aria-label={`Name of design ${i + 1}`} className="field h-9 min-w-[150px] flex-1 py-1.5 text-sm font-medium" />
        <div className="flex flex-wrap items-center gap-1.5">
          {liked && <span className="inline-flex items-center gap-1 rounded-full bg-[#ff6b8a]/15 px-2.5 py-1 text-xs font-semibold text-[#e0365c]"><Heart size={12} className="fill-current" />Chosen</span>}
          {views > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-xs font-medium text-muted"><Eye size={12} />{views}</span>}
          {empty ? <span className="rounded-full bg-amber/15 px-2.5 py-1 text-xs font-medium text-amber">No HTML yet</span> : <span className="hidden rounded-full bg-raised px-2.5 py-1 text-xs text-muted sm:inline">{kb(d.html)}</span>}
          <button type="button" onClick={() => file.current?.click()} className="btn-ghost btn-sm"><Upload size={14} />Upload</button>
          <input ref={file} type="file" accept=".html,.htm,text/html" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = ''; }} />
          {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm"><ExternalLink size={14} />Preview</a> : null}
          {i > 0 && <button type="button" onClick={onFirst} title="Make this design 1 (the one the link opens on)" aria-label="Make this design 1" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink"><ArrowUp size={15} /></button>}
          {(count > 1 || !empty) && <button type="button" onClick={onRemove} aria-label={`Remove design ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-bad/10 hover:text-bad"><Trash2 size={15} /></button>}
          <button type="button" onClick={onToggle} aria-expanded={isOpen} aria-label={isOpen ? 'Hide the HTML' : 'Show the HTML'} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink"><ChevronDown size={16} className={cn('transition', !isOpen && '-rotate-90')} /></button>
        </div>
      </div>
      {err && <p className="px-4 pb-2 text-xs text-bad">{err}</p>}
      {isOpen && (
        <div className="border-t border-line p-3">
          {empty && (
            <button type="button" onClick={() => file.current?.click()} className="mb-3 flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted transition hover:border-signal/60 hover:text-ink">
              <FileCode2 size={22} className="text-signal" /><span><b className="text-ink">Upload an .html file</b> or drop it here</span><span className="text-xs">or paste the code below</span>
            </button>
          )}
          <textarea rows={empty ? 8 : 16} spellCheck={false} value={d.html} onChange={(e) => onChange({ html: e.target.value })} placeholder={'<!DOCTYPE html>\n<html>\n<head>...</head>\n<body>...</body>\n</html>'} aria-label={`HTML of design ${i + 1}`} className="field resize-y font-mono text-[0.8rem] leading-relaxed" />
        </div>
      )}
    </div>
  );
}
