'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Loader2, Save, Trash2, CheckCircle2, AlertTriangle, RotateCcw, Sparkles, X } from 'lucide-react';
import { ProjectAiWizard } from './ProjectAi';
import { AiCtx, PageAiWizard, CaseStudyAiWizard, AreaPageAiWizard } from './AiAssist';
import { PitchLinkButton } from './PitchFields';
import { DeleteDialog } from './Dialog';
import { STATUS, TRASHABLE } from '@/lib/trash';
import { FieldList, InfoScope, PopupPreviewBox, PopupFullPreview } from './Fields';
import { SEO_RES } from '@/lib/admin-schema';
import { analyzeDoc } from '@/lib/seo-analysis';
import { getSeoTpl } from './seoTpl';
import { api } from './api';
import { RESOURCES, SETTINGS } from '@/lib/admin-schema';
import InfoTip from '@/components/site/InfoTip';
import { SECTION_INFO } from '@/lib/field-info';

export default function Editor({ resource, id, settingsKey }) {
  const router = useRouter();
  const conf = settingsKey ? SETTINGS[settingsKey] : RESOURCES[resource];
  const isNew = id === 'new';
  const endpoint = settingsKey ? `/api/admin/settings/${settingsKey}` : isNew ? `/api/admin/${resource}` : `/api/admin/${resource}/${id}`;
  const [doc, setDoc] = useState(isNew ? { ...(conf.defaults || {}) } : null);
  const [readOnly, setReadOnly] = useState(false);
  const [status, setStatus] = useState({ t: '', msg: '' });
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState(0);
  const [dlg, setDlg] = useState(false); const [trashDays, setTrashDays] = useState(30);
  const aiProject = resource === 'projects' && !settingsKey;
  const [aiOpen, setAiOpen] = useState(aiProject && isNew); // a new project starts by asking what kind of work it was
  const [aiNote, setAiNote] = useState('');
  const aiPage = resource === 'pages' && !settingsKey; const aiCase = resource === 'case-studies' && !settingsKey;
  const aiSa = resource === 'service-areas' && !settingsKey; const [saAi, setSaAi] = useState(aiSa && isNew);
  const [pageAi, setPageAi] = useState(false); const [caseAi, setCaseAi] = useState(aiCase && isNew);
  const [projList, setProjList] = useState([]);
  useEffect(() => { if (aiCase) api('/api/admin/projects').then((j) => setProjList((j.items || []).map((p) => ({ slug: p.slug, title: p.title })))).catch(() => {}); }, [aiCase]);
  const docRef = useRef(null);
  useEffect(() => { if (typeof window !== 'undefined' && window.location.hash === '#seo' && conf?.sections) { const i = conf.sections.filter((x) => !x.showIf || x.showIf(doc || {})).findIndex((x) => x.title === 'SEO'); if (i >= 0) setTab(i); } }, [doc ? 1 : 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!settingsKey) api('/api/admin/settings/site').then((j) => setTrashDays(j.item?.features?.trashDays ?? 30)).catch(() => {}); }, [settingsKey]);

  useEffect(() => { if (!isNew) api(endpoint).then((j) => { setDoc(j.item); setReadOnly(!!j.readOnly); }).catch((e) => setStatus({ t: 'err', msg: e.message })); }, [endpoint, isNew]);
  useEffect(() => { const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);

  const save = useCallback(async () => {
    setStatus({ t: 'saving', msg: '' });
    try {
      const j = await api(endpoint, { method: isNew ? 'POST' : 'PUT', body: doc });
      setDoc(j.item); setDirty(false);
      let msg = 'Saved';
      const sc = SEO_RES[resource];
      if (sc && !settingsKey) { try { const r = analyzeDoc(j.item, { path: sc.path(j.item), titleFrom: sc.titleFrom, descFrom: sc.descFrom, template: await getSeoTpl(), contentAware: sc.contentAware !== false }); const weak = r.checks.filter((c) => c.status !== 'good')[0]; msg = `Saved. SEO score ${r.score}/100${weak ? `. Next: ${weak.label}` : '. All checks pass'}`; } catch {} }
      setStatus({ t: 'ok', msg });
      if (isNew) router.replace(`/admin/${resource}/${j.item._id}`);
      setTimeout(() => setStatus((s) => (s.t === 'ok' ? { t: '', msg: '' } : s)), 7000);
    } catch (e) { setStatus({ t: 'err', msg: e.message }); }
  }, [doc, endpoint, isNew, resource, router]);

  useEffect(() => { const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [save]);

  const done = () => { setDirty(false); router.push(`/admin/${resource}`); };
  const del = async (mode) => { try { await api(`${endpoint}?mode=${mode}`, { method: 'DELETE' }); done(); } catch (e) { setStatus({ t: 'err', msg: e.message }); setDlg(false); } };
  const patch = async (action) => { try { const j = await api(endpoint, { method: 'PATCH', body: { action } }); setDoc(j.item); setDlg(false); setStatus({ t: 'ok', msg: 'Done' }); setTimeout(() => setStatus({ t: '', msg: '' }), 2000); } catch (e) { setStatus({ t: 'err', msg: e.message }); setDlg(false); } };

  docRef.current = doc;
  if (!doc) return <div className="grid h-64 place-items-center text-muted">{status.msg || <Loader2 className="animate-spin" />}</div>;
  const title = settingsKey ? conf.label : isNew ? `New ${conf.singular}` : doc.title || doc.name || conf.singular;
  const sections = conf.sections.filter((s) => !s.showIf || s.showIf(doc));
  const preview = !settingsKey && !isNew && conf.preview?.(doc);

  return (
    <InfoScope.Provider value={settingsKey || resource}>
    <AiCtx.Provider value={{ scope: settingsKey || resource, getDoc: () => docRef.current }}>
    <div>
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-base/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          {!settingsKey && <Link href={`/admin/${resource}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line hover:bg-raised" aria-label="Back"><ArrowLeft size={16} /></Link>}
          <h1 className="flex min-w-0 items-center gap-2 text-xl font-semibold"><span className="truncate">{title}</span><InfoTip size={15} text={SECTION_INFO[settingsKey || resource]} /></h1>
          {dirty && <span className="shrink-0 rounded-full bg-amber/15 px-2 py-0.5 text-xs text-amber">Unsaved</span>}
        </div>
        <div className="flex items-center gap-2">
          {status.t === 'ok' && <span className="inline-flex items-center gap-1.5 text-sm text-good"><CheckCircle2 size={15} />Saved</span>}
          {resource === 'service-areas' && !isNew && doc?.slug && !readOnly && <PitchLinkButton slug={doc.slug} />}
          {aiSa && !readOnly && <button onClick={() => setSaAi(true)} className="btn-ghost btn-sm"><Sparkles size={14} className="text-signal" />Write with AI</button>}
          {(aiPage || aiCase) && !readOnly && <button onClick={() => (aiPage ? setPageAi(true) : setCaseAi(true))} className="btn-ghost btn-sm"><Sparkles size={14} className="text-signal" />Write with AI</button>}
          {aiProject && !readOnly && <button onClick={() => setAiOpen(true)} className="btn-ghost btn-sm"><Sparkles size={14} className="text-signal" />Write with AI</button>}
          {resource === 'popups' && !settingsKey && <PopupFullPreview doc={doc} />}
          {preview && <a href={preview} target="_blank" className="btn-ghost btn-sm"><ExternalLink size={14} />View</a>}
          {!settingsKey && !isNew && !doc.builtin && <button onClick={() => setDlg(true)} className="btn-ghost btn-sm text-bad"><Trash2 size={14} />{doc.trashedAt ? 'Trash options' : 'Delete'}</button>}
          <button onClick={save} disabled={status.t === 'saving' || readOnly} className="btn-primary btn-sm">{status.t === 'saving' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{isNew ? 'Create' : 'Save changes'}</button>
        </div>
      </div>
      {doc.trashedAt && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-body"><span className="flex items-center gap-2"><AlertTriangle size={16} className="text-amber" />This {conf.singular} is in the Trash and hidden from your site.</span><button onClick={() => patch('restore')} className="btn-ghost btn-sm"><RotateCcw size={14} />Restore</button></div>}
      {readOnly && <Notice>Showing the built-in starter content. Connect MongoDB and run the seed script to edit and save.</Notice>}
      {status.t === 'err' && <Notice bad>{status.msg}</Notice>}
      {aiNote && <p className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-good/40 bg-good/10 px-4 py-3 text-sm text-body"><span className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-good" />{aiNote}</span><button onClick={() => setAiNote('')} aria-label="Close" className="text-muted hover:text-ink"><X size={15} /></button></p>}

      {sections.length > 3 && (
        <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
          {sections.map((s, i) => <button key={s.title} onClick={() => setTab(i)} className={`shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${tab === i ? 'border-signal text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{s.title}</button>)}
        </div>
      )}
      <div className="grid gap-6">
        {sections.map((s, i) => (sections.length <= 3 || tab === i) && (
          resource === 'popups' && !settingsKey && ['Content', 'Design'].includes(s.title) ? (
            // Popups: the live preview stays beside the fields while you edit.
            <div key={s.title} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
              <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
                <h2 className="mb-6 text-lg font-semibold">{s.title}</h2>
                <FieldList fields={s.fields} value={doc} slugFrom={conf.slugFrom} onChange={(v) => { setDoc(v); setDirty(true); }} />
              </section>
              <aside className="rounded-2xl border border-line bg-surface p-4 xl:sticky xl:top-24"><PopupPreviewBox doc={doc} compact /></aside>
            </div>
          ) : (
          <section key={s.title} className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
            <h2 className="mb-6 text-lg font-semibold">{s.title}</h2>
            <FieldList fields={s.fields} value={doc} slugFrom={conf.slugFrom} onChange={(v) => { setDoc(v); setDirty(true); }} />
          </section>
          )
        ))}
      </div>
      {sections.length > 3 && (
        <div className="mt-6 flex justify-between">
          <button disabled={tab === 0} onClick={() => setTab(tab - 1)} className="btn-ghost btn-sm">Previous section</button>
          {tab < sections.length - 1 ? <button onClick={() => setTab(tab + 1)} className="btn-ghost btn-sm">Next: {sections[tab + 1].title}</button> : <button onClick={save} className="btn-primary btn-sm"><Save size={14} />{isNew ? 'Create' : 'Save changes'}</button>}
        </div>
      )}
      {aiSa && <AreaPageAiWizard open={saAi} onClose={() => setSaAi(false)} doc={doc} isNew={isNew} onApply={(fn, via) => { setDoc(fn); setDirty(true); setTab(0); setAiNote(`Written by AI${via ? ` (${via})` : ''}. Read each tab, pick the design, then press ${isNew ? 'Create' : 'Save changes'}.`); }} />}
      {aiPage && <PageAiWizard open={pageAi} onClose={() => setPageAi(false)} doc={doc} onApply={(fn, via) => { setDoc(fn); setDirty(true); setAiNote(`Written by AI${via ? ` (${via})` : ''}. Check the Sections and SEO tabs, change anything you like, then press ${isNew ? 'Create' : 'Save changes'}.`); }} />}
      {aiCase && <CaseStudyAiWizard open={caseAi} onClose={() => setCaseAi(false)} doc={doc} isNew={isNew} projects={projList} onApply={(fn, via) => { setDoc(fn); setDirty(true); setTab(0); setAiNote(`Written by AI${via ? ` (${via})` : ''}. Read each tab, add the images, then press ${isNew ? 'Create' : 'Save changes'}.`); }} />}
      {aiProject && <ProjectAiWizard open={aiOpen} onClose={() => setAiOpen(false)} doc={doc} isNew={isNew} onApply={(fn, via) => { setDoc(fn); setDirty(true); setTab(0); setAiNote(`Filled by AI${via ? ` (${via})` : ''}. Read each tab (Project, Images, What I did, SEO), change anything you like, then press ${isNew ? 'Create' : 'Save changes'}. Banner prompts are in the Images tab.`); }} />}
      {!settingsKey && <DeleteDialog open={dlg} onClose={() => setDlg(false)} name={title} singular={conf.singular} canDraft={!!STATUS[resource] && !doc.trashedAt} inTrash={!!doc.trashedAt} trashDays={trashDays}
        onTrash={() => (TRASHABLE.includes(resource) ? del('trash') : del('permanent'))} onDraft={() => patch('draft')} onRestore={() => patch('restore')} onPermanent={() => del('permanent')} />}
    </div>
    </AiCtx.Provider>
    </InfoScope.Provider>
  );
}

export function Notice({ children, bad }) {
  return <p className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${bad ? 'border-bad/40 bg-bad/10 text-bad' : 'border-amber/40 bg-amber/10 text-body'}`}><AlertTriangle size={16} className="mt-0.5 shrink-0" />{children}</p>;
}
