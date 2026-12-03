'use client';
import ListAi, { hasListAi } from './ListAi';
import TargetPages from './TargetPages';
import AreaPages from './AreaPages';
import { useEffect, useState, useCallback, useMemo, Fragment } from 'react';
import Link from 'next/link';
import { Plus, Search, Check, Minus, Loader2, Trash2, RotateCcw, FileEdit, Eye, Copy, Inbox, Pencil } from 'lucide-react';
import { RESOURCES } from '@/lib/admin-schema';
import { STATUS, TRASHABLE, DUPLICABLE, NOINDEXABLE } from '@/lib/trash';
import { SEO_RES } from '@/lib/admin-schema';
import { analyzeDoc } from '@/lib/seo-analysis';
import { getSeoTpl } from './seoTpl';
import { api } from './api';
import { Notice } from './Editor';
import { DeleteDialog } from './Dialog';
import { money, fmtDate, get } from '@/lib/utils';
import InfoTip from '@/components/site/InfoTip';
import { SECTION_INFO } from '@/lib/field-info';

const plural = (w = '') => (/[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(w) ? `${w}es` : `${w}s`);
const TAB = (resource) => (resource === 'customers' ? { live: 'Active', draft: 'Blocked' } : resource === 'forms' || resource === 'redirects' || resource === 'popups' || resource === 'coupons' || resource === 'services' || resource === 'packages' ? { live: 'On', draft: 'Off' } : { live: 'Published', draft: 'Drafts' });

export default function List({ resource }) {
  const conf = RESOURCES[resource];
  const canTrash = TRASHABLE.includes(resource); const status = STATUS[resource];
  const [view, setView] = useState('all'); const [items, setItems] = useState(null); const [counts, setCounts] = useState(null);
  const [q, setQ] = useState(''); const [ro, setRo] = useState(false); const [err, setErr] = useState(''); const [sel, setSel] = useState([]); const [dlg, setDlg] = useState(null);
  const [trashDays, setTrashDays] = useState(30); const [flash, setFlash] = useState('');
  const [tpl, setTpl] = useState('%s'); const seoCfg = SEO_RES[resource];
  useEffect(() => { if (seoCfg) getSeoTpl().then(setTpl); }, [seoCfg]);
  const scores = useMemo(() => { const m = {}; if (!seoCfg) return m; for (const x of items || []) { try { const r = analyzeDoc(x, { path: seoCfg.path(x), titleFrom: seoCfg.titleFrom, descFrom: seoCfg.descFrom, template: tpl, contentAware: seoCfg.contentAware !== false }); m[x._id] = { score: r.score, tone: r.tone, fix: r.checks.filter((c) => c.status !== 'good').slice(0, 3).map((c) => c.label) }; } catch {} } return m; }, [items, seoCfg, tpl]);
  const [qe, setQe] = useState(null); const [qeBusy, setQeBusy] = useState(false); // quick edit: { id, title, slug, live, noindex }
  const load = useCallback(() => {
    setErr('');
    api(`/api/admin/${resource}${canTrash ? `?view=${view}` : ''}`).then((j) => { setItems(j.items); setCounts(j.counts); setRo(!!j.readOnly); setSel([]); }).catch((e) => setErr(e.message));
  }, [resource, view, canTrash]);
  useEffect(() => { setItems(null); load(); }, [load]);
  useEffect(() => { api('/api/admin/settings/site').then((j) => setTrashDays(j.item?.features?.trashDays ?? 30)).catch(() => {}); }, []);
  if (!conf) return <p>Unknown section.</p>;

  const labels = TAB(resource);
  const tabs = canTrash ? [['all', 'All', counts?.all], ...(status ? [['live', labels.live, counts?.live], ['draft', labels.draft, counts?.draft]] : []), ['trash', 'Trash', counts?.trash]] : [];
  const list = (items || []).filter((x) => !q || JSON.stringify(x).toLowerCase().includes(q.toLowerCase()));
  const cell = (c, x) => {
    if (c.key === 'platform') return x.platformType === 'custom' ? 'Custom code' : x.cms;
    if (c.key === 'schemaType') return x.schemaMarkup?.type && x.schemaMarkup.type !== 'auto' ? x.schemaMarkup.type : 'Auto';
    const v = get(x, c.key);
    if (c.type === 'bool') return v ? <Check size={16} className="text-good" /> : <Minus size={16} className="text-muted" />;
    if (c.type === 'thumb') return v ? <img src={v} alt="" className="h-12 w-16 rounded-md border border-line object-cover object-top" /> : <div className="h-12 w-16 rounded-md bg-raised" />; // eslint-disable-line
    if (c.type === 'swatch') return <span className="block h-5 w-5 rounded-full" style={{ background: v }} />;
    if (c.type === 'money') return money(v, x.currency);
    if (c.type === 'date') return fmtDate(v, { month: 'short', day: 'numeric', year: 'numeric' });
    if (c.type === 'num') return v ?? 0;
    if (c.type === 'kind') return v === 'Built-in' ? <span className="whitespace-nowrap rounded-full bg-signal/15 px-2 py-0.5 text-xs font-medium text-signal">Built-in</span> : <span className="whitespace-nowrap text-xs text-muted">Your page</span>;
    if (c.type === 'score') return v == null ? <span className="text-muted">-</span> : <span className={`inline-block min-w-9 rounded-full px-2.5 py-0.5 text-center text-xs font-semibold tabular-nums ${v >= 80 ? 'bg-good/15 text-good' : v >= 60 ? 'bg-amber/15 text-amber' : 'bg-bad/15 text-bad'}`}>{v}</span>;
    return v;
  };
  const say = (m) => { setFlash(m); setTimeout(() => setFlash(''), 2600); };
  const bulk = async (action, ids = sel) => { try { const j = await api(`/api/admin/${resource}/bulk`, { method: 'POST', body: { action, ids } }); say(`${j.count} done`); load(); } catch (e) { setErr(e.message); } };
  const one = async (x, action) => { try { if (action === 'permanent') await api(`/api/admin/${resource}/${x._id}?mode=permanent`, { method: 'DELETE' }); else if (action === 'trash') await api(`/api/admin/${resource}/${x._id}?mode=trash`, { method: 'DELETE' }); else await api(`/api/admin/${resource}/${x._id}`, { method: 'PATCH', body: { action } }); setDlg(null); load(); } catch (e) { setErr(e.message); setDlg(null); } };
  const dup = async (x) => {
    try { await api(`/api/admin/${resource}/${x._id}`, { method: 'PATCH', body: { action: 'duplicate' } }); say('Duplicated. The copy starts as a draft.'); load(); } catch (e) { setErr(e.message); }
  };
  const canDup = DUPLICABLE.includes(resource) && !ro;
  const titleKey = conf.slugFrom;
  const openQe = (x) => setQe({ id: x._id, title: x[titleKey] || '', slug: x.slug || '', live: status ? (status.invert ? !x[status.field] : x[status.field] !== false) : true, noindex: !!x.seoNoindex });
  const saveQe = async () => {
    setQeBusy(true);
    try {
      await api(`/api/admin/${resource}/${qe.id}`, { method: 'PATCH', body: { action: 'quick', ...(titleKey ? { title: qe.title } : {}), ...(titleKey && resource !== 'popups' ? { slug: qe.slug } : {}), ...(status ? { live: qe.live } : {}), ...(NOINDEXABLE.includes(resource) ? { noindex: qe.noindex } : {}) } });
      setQe(null); say('Saved'); load();
    } catch (e) { setErr(e.message); } finally { setQeBusy(false); }
  };
  const allSel = list.length > 0 && list.every((x) => sel.includes(x._id));
  const first = ['thumb', 'swatch'].includes(conf.columns[0].type) ? 1 : 0;

  const rowActions = (x, big) => {
    const b = big ? 'grid h-10 w-10 place-items-center rounded-full border border-line bg-surface' : 'grid h-8 w-8 place-items-center rounded-lg hover:bg-raised';
    return view === 'trash' || x.trashedAt
      ? <><button title="Restore" aria-label="Restore" onClick={() => one(x, 'restore')} className={b}><RotateCcw size={15} /></button><button title="Delete permanently" aria-label="Delete permanently" onClick={() => setDlg({ kind: 'one', x, inTrash: true })} className={`${b} text-bad`}><Trash2 size={15} /></button></>
      : <>{(titleKey || status) && <button title="Quick edit" aria-label="Quick edit" onClick={() => (qe?.id === x._id ? setQe(null) : openQe(x))} className={`${b} ${qe?.id === x._id ? 'bg-raised text-signal' : ''}`}><Pencil size={15} /></button>}{canDup && !x.builtin && <button title="Duplicate" aria-label="Duplicate" onClick={() => dup(x)} className={b}><Copy size={15} /></button>}{!x.builtin && <button title="Remove" aria-label="Remove" onClick={() => setDlg({ kind: 'one', x })} className={`${b} hover:text-bad`}><Trash2 size={15} /></button>}</>;
  };
  const isDraft = (x) => status && !view.startsWith('t') && x.trashedAt == null && x[status.field] === (status.invert ? true : false);
  const draftTag = <span className="ml-2 inline-block rounded-full bg-amber/15 px-2 py-0.5 align-middle text-[11px] font-medium text-amber">{labels.draft === 'Drafts' ? 'Draft' : labels.draft}</span>;
  const seoPill = (x) => (scores[x._id] ? <Link href={`/admin/${resource}/${x._id}#seo`} title={scores[x._id].fix.length ? `To improve: ${scores[x._id].fix.join('; ')}` : 'All checks pass'} className={`inline-block min-w-10 rounded-full px-2.5 py-0.5 text-center text-xs font-semibold tabular-nums ${{ good: 'bg-good/15 text-good', ok: 'bg-amber/15 text-amber', bad: 'bg-bad/15 text-bad' }[scores[x._id].tone]}`}>SEO {scores[x._id].score}</Link> : null);
  const quickEdit = (x) => (
    <div className="rounded-2xl border border-signal/30 bg-signal/5 p-4">
      <p className="mb-3 text-sm font-semibold text-ink">Quick edit</p>
      <div className="grid gap-3 md:grid-cols-4">
        {titleKey && <label className="text-xs font-medium text-muted md:col-span-2">Title<input value={qe.title} onChange={(e) => setQe({ ...qe, title: e.target.value })} className="field mt-1 w-full" /></label>}
        {titleKey && resource !== 'popups' && !x.builtin && <label className="text-xs font-medium text-muted md:col-span-2">Slug (URL)<input value={qe.slug} onChange={(e) => setQe({ ...qe, slug: e.target.value })} className="field mt-1 w-full font-mono" /></label>}
        {status && x.builtin !== 'home' && <label className="text-xs font-medium text-muted">Status<select value={qe.live ? 'live' : 'draft'} onChange={(e) => setQe({ ...qe, live: e.target.value === 'live' })} className="field mt-1 w-full"><option value="live">{labels.live === 'Published' ? 'Published' : 'On'}</option><option value="draft">{labels.live === 'Published' ? 'Draft' : 'Off'}</option></select></label>}
        {NOINDEXABLE.includes(resource) && <label className="text-xs font-medium text-muted">Search engines<select value={qe.noindex ? 'no' : 'yes'} onChange={(e) => setQe({ ...qe, noindex: e.target.value === 'no' })} className="field mt-1 w-full"><option value="yes">Index (show in Google)</option><option value="no">Noindex (hide from Google)</option></select></label>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button disabled={qeBusy} onClick={saveQe} className="btn-primary btn-sm">{qeBusy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}Update</button>
        <button onClick={() => setQe(null)} className="btn-ghost btn-sm">Cancel</button>
        {!x.builtin && <button onClick={() => { setQe(null); setDlg({ kind: 'one', x }); }} className="ml-auto text-xs font-medium text-bad hover:underline">Trash or delete</button>}
      </div>
    </div>
  );
  const pick = (x) => setSel(sel.includes(x._id) ? sel.filter((i) => i !== x._id) : [...sel, x._id]);
  const thumbCol = conf.columns[0] && ['thumb', 'swatch'].includes(conf.columns[0].type) ? conf.columns[0] : null;
  const mainCol = conf.columns[first];
  const restCols = conf.columns.filter((c, i) => i !== first && c !== thumbCol);

  return (
    <div>
      <div className="admin-head mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2">{conf.label}<InfoTip size={16} text={SECTION_INFO[resource]} /></h1>
          <p className="mt-1 text-sm text-muted">{items ? `${list.length}${q ? ` of ${items.length}` : ''} ${list.length === 1 ? conf.singular : plural(conf.singular)}` : 'Loading…'}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <label className="relative w-full sm:w-56"><Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${conf.label.toLowerCase()}`} className="field w-full rounded-full py-2.5 pl-10" aria-label="Search" /></label>
          {hasListAi(resource) && !ro && <ListAi resource={resource} onDone={load} />}
          {resource === 'pages' && !ro && <TargetPages onDone={load} />}
          {resource === 'service-areas' && !ro && <AreaPages onDone={load} />}
          <Link href={`/admin/${resource}/new`} className="btn-primary btn-sm"><Plus size={15} />Add {conf.singular}</Link>
        </div>
      </div>
      {resource === 'forms' && <p className="mb-4 flex flex-wrap gap-x-4 text-sm text-muted"><Link href="/admin/entries" className="font-medium text-signal hover:underline">See all answers</Link></p>}
      {tabs.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div role="tablist" className="admin-tabs">
            {tabs.map(([k, l, n]) => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className="admin-tab">{l}{n != null && <span className="n">{n}</span>}</button>)}
          </div>
          {view === 'trash' && counts?.trash > 0 && <button onClick={() => setDlg({ kind: 'empty' })} className="ml-auto text-sm font-medium text-bad hover:underline">Empty Trash</button>}
        </div>
      )}
      {view === 'trash' && <p className="mb-4 text-sm text-muted">Items here are hidden from your site. {trashDays ? `They are deleted for good after ${trashDays} days.` : 'They stay until you delete them.'}</p>}
      {ro && <Notice>Showing the built-in starter content. Connect MongoDB and run the seed script to edit and save.</Notice>}
      {err && <Notice bad>{err}</Notice>}
      {flash && <p className="pp-fade mb-3 inline-flex items-center gap-1.5 rounded-full bg-good/15 px-3 py-1 text-sm font-medium text-good"><Check size={14} />{flash}</p>}
      {sel.length > 0 && (
        <div className="pp-fade sticky top-[calc(4.5rem+env(safe-area-inset-top))] z-20 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-signal/30 bg-surface/95 px-4 py-2.5 text-sm shadow-[var(--shadow-soft)] backdrop-blur">
          <span className="font-semibold text-ink">{sel.length} selected</span>
          {view === 'trash' ? <>
            <button className="btn-ghost btn-sm" onClick={() => bulk('restore')}><RotateCcw size={14} />Restore</button>
            <button className="btn-ghost btn-sm text-bad" onClick={() => setDlg({ kind: 'bulkPermanent' })}><Trash2 size={14} />Delete permanently</button>
          </> : <>
            {status && <button className="btn-ghost btn-sm" onClick={() => bulk('publish')}><Eye size={14} />{labels.live === 'Published' ? 'Publish' : 'Switch on'}</button>}
            {status && <button className="btn-ghost btn-sm" onClick={() => bulk('draft')}><FileEdit size={14} />{labels.live === 'Published' ? 'Draft' : 'Switch off'}</button>}
            {canDup && <button className="btn-ghost btn-sm" onClick={() => bulk('duplicate')}><Copy size={14} />Duplicate</button>}
            {canTrash && <button className="btn-ghost btn-sm text-bad" onClick={() => bulk('trash')}><Trash2 size={14} />Move to Trash</button>}
          </>}
          <button className="ml-auto text-xs font-medium text-muted hover:text-ink" onClick={() => setSel([])}>Clear</button>
        </div>
      )}

      {items === null && <div className="panel grid h-48 place-items-center text-muted"><Loader2 className="animate-spin" /></div>}
      {items && !list.length && (
        <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-signal/10 text-signal"><Inbox size={24} /></span>
          <p className="font-semibold text-ink">{view === 'trash' ? 'The Trash is empty.' : q ? `Nothing matches “${q}”.` : `No ${conf.label.toLowerCase()} yet`}</p>
          {view !== 'trash' && !q && <Link href={`/admin/${resource}/new`} className="btn-primary btn-sm"><Plus size={15} />Add your first {conf.singular}</Link>}
        </div>
      )}

      {/* Computers and tablets: a table */}
      {items && list.length > 0 && (
        <div className="panel hidden overflow-x-auto p-2 md:block">
          <table className="admin-table min-w-[640px]">
            <thead><tr>
              {canTrash && <th className="w-10"><input type="checkbox" aria-label="Select all" checked={allSel} onChange={() => setSel(allSel ? [] : list.map((x) => x._id))} /></th>}
              {conf.columns.map((c) => <th key={c.key}>{c.label || ''}</th>)}{seoCfg && <th>SEO</th>}{canTrash && <th className="text-right">Actions</th>}
            </tr></thead>
            <tbody>
              {list.map((x) => (
                <Fragment key={x._id}>
                  <tr className={`group ${sel.includes(x._id) ? 'bg-signal/5' : ''}`}>
                    {canTrash && <td><input type="checkbox" aria-label="Select" checked={sel.includes(x._id)} onChange={() => pick(x)} /></td>}
                    {conf.columns.map((c, i) => (
                      <td key={c.key} className={i === first ? 'max-w-[22rem]' : 'text-body'}>
                        {i === first ? <Link href={`/admin/${resource}/${x._id}`} className="font-semibold text-ink transition hover:text-signal">{cell(c, x)}{isDraft(x) && draftTag}</Link> : cell(c, x)}
                      </td>
                    ))}
                    {seoCfg && <td>{seoPill(x)}</td>}
                    {canTrash && <td className="whitespace-nowrap text-right"><span className="inline-flex gap-0.5 opacity-50 transition group-hover:opacity-100">{rowActions(x)}</span></td>}
                  </tr>
                  {qe?.id === x._id && <tr><td colSpan={conf.columns.length + 2 + (seoCfg ? 1 : 0)} className="!border-0 !px-2 !py-3">{quickEdit(x)}</td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Phones: one card per item, tap the title to edit */}
      {items && list.length > 0 && (
        <ul className="space-y-3 md:hidden">
          {list.map((x) => (
            <li key={x._id} className={`panel overflow-hidden p-4 transition ${sel.includes(x._id) ? 'ring-2 ring-signal/40' : ''}`}>
              <div className="flex gap-3">
                {thumbCol && <Link href={`/admin/${resource}/${x._id}`} className="shrink-0">{cell(thumbCol, x)}</Link>}
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/${resource}/${x._id}`} className="block font-semibold leading-snug text-ink active:text-signal">{cell(mainCol, x)}{isDraft(x) && draftTag}</Link>
                  {restCols.length > 0 && (
                    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {restCols.map((c) => { const v = cell(c, x); return v === '' || v == null ? null : <div key={c.key} className="flex items-center gap-1"><dt className="text-muted">{c.label}:</dt><dd className="font-medium text-body">{v}</dd></div>; })}
                    </dl>
                  )}
                </div>
                {canTrash && <input type="checkbox" aria-label="Select" checked={sel.includes(x._id)} onChange={() => pick(x)} className="mt-1 shrink-0" />}
              </div>
              {(seoCfg || canTrash) && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                  <span>{seoCfg && seoPill(x)}</span>
                  {canTrash && <span className="flex gap-1.5">{rowActions(x, true)}</span>}
                </div>
              )}
              {qe?.id === x._id && <div className="mt-3">{quickEdit(x)}</div>}
            </li>
          ))}
        </ul>
      )}

      <DeleteDialog open={dlg?.kind === 'one'} onClose={() => setDlg(null)} name={dlg?.x?.title || dlg?.x?.name || dlg?.x?.code || dlg?.x?.from} singular={conf.singular} canDraft={!!status} inTrash={!!dlg?.inTrash} trashDays={trashDays}
        onTrash={() => one(dlg.x, 'trash')} onDraft={() => one(dlg.x, 'draft')} onRestore={() => one(dlg.x, 'restore')} onPermanent={() => one(dlg.x, 'permanent')} />
      <DeleteDialog open={dlg?.kind === 'bulkPermanent'} onClose={() => setDlg(null)} singular={conf.singular} count={sel.length} inTrash onRestore={async () => { await bulk('restore'); setDlg(null); }} onPermanent={async () => { await bulk('delete'); setDlg(null); }} />
      <DeleteDialog open={dlg?.kind === 'empty'} onClose={() => setDlg(null)} singular={conf.singular} count={counts?.trash || 0} inTrash onRestore={async () => { await bulk('restore', (items || []).map((x) => x._id)); setDlg(null); }} onPermanent={async () => { await bulk('empty', []); setDlg(null); }} />
    </div>
  );
}
