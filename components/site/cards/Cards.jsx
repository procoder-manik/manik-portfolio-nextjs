'use client';
import Link from 'next/link';
import { ArrowRight, Check, Quote } from 'lucide-react';
import CardLayout from './CardLayout';
import Icon from '../Icon';
import { cn } from '@/lib/utils';
import { SERVICE_ICONS } from '@/lib/options';

const ext = (h = '') => /^https?:/.test(h);
const MONO = 'font-mono text-[0.72rem] uppercase tracking-[0.18em]';
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const scope = (css = '') => String(css).replace(/(^|})\s*([^@{}]+)\{/g, (m, a, sel) => `${a}[data-cards] ${sel.split(',').map((x) => x.trim()).join(', [data-cards] ')}{`).replace(/<\/?style[^>]*>/gi, '');

function More({ it, label }) {
  const text = it.linkLabel === '-' ? '' : it.linkLabel || label;
  if (!text || !it.href) return null;
  return <Link href={it.href} target={ext(it.href) ? '_blank' : undefined} rel={ext(it.href) ? 'noopener noreferrer' : undefined} className={cn('group/more mt-7 inline-flex items-center gap-2 text-signal', MONO)}>{text}<ArrowRight size={14} className="transition-transform duration-300 group-hover/more:translate-x-1" /></Link>;
}

/* One card. i is the position (used for numbers and default icons). */
export function Card({ t, it, i = 0, link = 'Learn more' }) {
  const icon = it.icon || SERVICE_ICONS[i % SERVICE_ICONS.length];
  switch (t) {
    case 'numbered': return (
      <div className="card tex-soft group flex h-full flex-col p-8 transition duration-500 hover:-translate-y-1 hover:border-signal/40">
        <span className="font-display text-[4.2rem] font-bold leading-none tracking-tight text-transparent [-webkit-text-stroke:1.5px_rgb(var(--signal)/.75)]" aria-hidden>{String(it.number || i + 1).padStart(2, '0')}</span>
        <h3 className="mt-8 font-display text-xl font-bold text-ink">{it.title}</h3>
        <p className="mt-3 flex-1 text-[0.97rem] leading-relaxed text-muted">{it.body}</p>
        {it.meta && <p className={cn('mt-7 text-muted/80', MONO)}>{it.meta}</p>}
      </div>);
    case 'image': return (
      <div className="card group flex h-full flex-col overflow-hidden transition duration-500 hover:-translate-y-1 hover:border-signal/40">
        {it.image && <div className="aspect-[16/10] overflow-hidden bg-raised"><img src={it.image} alt={it.imageAlt || it.title || ''} loading="lazy" className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105" /></div>}
        <div className="flex flex-1 flex-col p-7">
          {it.tag && <span className={cn('mb-3 w-fit rounded-full bg-signal/10 px-3 py-1 text-signal', MONO)}>{it.tag}</span>}
          <h3 className="font-display text-xl font-bold text-ink">{it.title}</h3>
          <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-muted">{it.body}</p>
          <More it={it} label={link} />
        </div>
      </div>);
    case 'stat': return i === 0 ? ( // the first number is the textured highlight card, the rest are white
      <div className="tex tex-signal flex h-full flex-col rounded-[28px] p-8 text-center transition duration-500 hover:-translate-y-1">
        <span className="font-display text-6xl font-bold tracking-tight">{it.value}</span>
        <h3 className="mt-4 font-display text-lg font-bold">{it.title}</h3>
        {it.body && <p className="mt-2 text-sm text-white/80">{it.body}</p>}
      </div>) : (
      <div className="card tex-soft flex h-full flex-col p-8 text-center transition duration-500 hover:-translate-y-1 hover:border-signal/40">
        <span className="bg-gradient-to-br from-signal to-signal2 bg-clip-text font-display text-6xl font-bold tracking-tight text-transparent">{it.value}</span>
        <h3 className="mt-4 font-display text-lg font-bold text-ink">{it.title}</h3>
        {it.body && <p className="mt-2 text-sm text-muted">{it.body}</p>}
      </div>);
    case 'quote': return (
      <figure className="card flex h-full flex-col p-8">
        <Quote size={26} className="text-signal" />
        <blockquote className="mt-5 flex-1 text-[1.05rem] leading-relaxed text-ink">{it.body}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3 border-t border-line pt-5">
          {it.avatar && <img src={it.avatar} alt="" loading="lazy" className="h-11 w-11 rounded-full object-cover" />}
          <span><span className="block font-semibold text-ink">{it.name}</span><span className="text-sm text-muted">{it.role}</span></span>
        </figcaption>
      </figure>);
    case 'row': return (
      <div className="group flex h-full gap-4 rounded-2xl border border-line bg-surface/50 p-5 transition duration-500 hover:border-signal/40 hover:bg-surface">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-signal/12 text-signal transition group-hover:bg-signal group-hover:text-white"><Icon name={icon} size={19} /></span>
        <span><h3 className="font-display font-bold text-ink">{it.title}</h3><p className="mt-1 text-[0.92rem] leading-relaxed text-muted">{it.body}</p></span>
      </div>);
    case 'glass': return (
      <div className="group relative h-full rounded-[28px] bg-gradient-to-br from-signal/50 via-line to-signal2/40 p-px transition duration-500 hover:-translate-y-1">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[27px] bg-base p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-signal/20 blur-3xl transition duration-700 group-hover:bg-signal/35" />
          <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-signal to-signal2 text-white shadow-[0_12px_30px_-10px_rgb(var(--signal))]"><Icon name={icon} size={22} /></span>
          <h3 className="relative mt-6 font-display text-xl font-bold text-ink">{it.title}</h3>
          <p className="relative mt-3 flex-1 text-[0.96rem] leading-relaxed text-muted">{it.body}</p>
          <div className="relative"><More it={it} label={link} /></div>
        </div>
      </div>);
    case 'editorial': return (
      <div className="group flex h-full flex-col border-t border-ink/25 pt-6 transition duration-500 hover:border-signal">
        <span className={cn('text-muted', MONO)}>{String(i + 1).padStart(2, '0')}</span>
        <h3 className="mt-4 font-display text-2xl font-bold leading-tight text-ink">{it.title}</h3>
        <p className="mt-3 flex-1 text-[0.97rem] leading-relaxed text-muted">{it.body}</p>
        <More it={it} label={link} />
      </div>);
    case 'price': return ( // a plan with a tag ("Popular") is the textured highlight card
      <div className={cn('flex h-full flex-col p-8 transition duration-500 hover:-translate-y-1', it.tag ? 'tex tex-signal rounded-[28px]' : 'card tex-soft')}>
        {it.tag && <span className={cn('mb-4 w-fit rounded-full bg-white/95 px-3 py-1 text-signal', MONO)}>{it.tag}</span>}
        <h3 className={cn('font-display text-xl font-bold', it.tag ? 'text-white' : 'text-ink')}>{it.title}</h3>
        <p className="mt-3 flex items-baseline gap-2"><span className={cn('font-display text-5xl font-bold tracking-tight', it.tag ? 'text-white' : 'text-ink')}>{it.value}</span>{it.meta && <span className={cn('text-sm', it.tag ? 'text-white/80' : 'text-muted')}>{it.meta}</span>}</p>
        {it.body && <p className={cn('mt-3 text-sm', it.tag ? 'text-white/80' : 'text-muted')}>{it.body}</p>}
        <ul className="mt-6 flex-1 space-y-2.5">{String(it.list || '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => <li key={x} className={cn('flex gap-2.5 text-[0.95rem]', it.tag ? 'text-white/95' : 'text-body')}><Check size={16} className={cn('mt-1 shrink-0', it.tag ? 'text-white' : 'text-good')} />{x}</li>)}</ul>
        {it.href && <Link href={it.href} className={cn('mt-7 justify-center', it.tag ? 'btn bg-white text-[#0f1b3d] hover:bg-white/90' : 'btn-primary')}>{it.linkLabel || 'Choose plan'}</Link>}
      </div>);
    default: return ( // service
      <div className="card tex-soft group flex h-full flex-col p-8 transition duration-500 hover:-translate-y-1 hover:border-signal/40 hover:shadow-[0_24px_60px_-30px_rgb(var(--signal)/.5)]">
        <span className="grid h-[60px] w-[60px] place-items-center rounded-full bg-gradient-to-br from-signal to-signal2 text-white shadow-[0_12px_26px_-12px_rgb(var(--signal))] transition duration-500 group-hover:scale-105"><Icon name={icon} size={22} /></span>
        <h3 className="mt-7 font-display text-[1.35rem] font-bold leading-snug tracking-tight text-ink">{it.title}</h3>
        <p className="mt-3 flex-1 text-[1rem] leading-relaxed text-muted">{it.body}</p>
        <More it={it} label={link} />
      </div>);
  }
}

function Custom({ it, i, html, css }) {
  const out = String(html || '').replace(/\{(\w+)\}/g, (_, k) => (k === 'link' ? esc(it.href || '#') : k === 'number' ? String(i + 1).padStart(2, '0') : esc(it[k] ?? '')))
    .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+=("[^"]*"|'[^']*')/gi, '');
  return <div data-cards="" className="h-full"><style dangerouslySetInnerHTML={{ __html: scope(css) }} /><div className="h-full" dangerouslySetInnerHTML={{ __html: out }} /></div>;
}

/* A set of cards as a grid or a carousel. cfg: { template, layout, columns, autoplay, interval, items, linkLabel, html, css }. */
export default function Cards({ cfg }) {
  const items = (cfg.items || []).filter((x) => x && (x.title || x.body || x.value));
  const t = cfg.template || 'service';
  const render = (it, i) => (t === 'custom' ? <Custom key={i} it={it} i={i} html={cfg.html} css={cfg.css} /> : <Card key={i} t={t} it={it} i={i} link={cfg.linkLabel || 'Learn more'} />);
  if (!items.length) return <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">No cards yet.</p>;
  return <CardLayout layout={cfg.layout} columns={cfg.columns} autoplay={cfg.autoplay} interval={cfg.interval}>{items.map((it, i) => <div key={i} data-reveal className="h-full">{render(it, i)}</div>)}</CardLayout>;
}
