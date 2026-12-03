'use client';
import { useEffect, useState } from 'react';
import ScrollTabs from './ScrollTabs';
import Link from 'next/link';
import { Check, ArrowRight, Clock3, BadgePercent } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, money, BILLING } from '@/lib/utils';
import { hasChoice, yearlyTotal, yearlySavings } from '@/lib/plans';
import CardLayout from './cards/CardLayout';

const autoCols = (n) => (n >= 4 ? 4 : n === 3 ? 3 : 2);

/* lay: { layout: 'grid' | 'carousel', columns, autoplay, interval } from the admin. */
export default function PricingTabs({ services: all = [], compact, lay = {} }) {
  const services = all.filter((s) => (s.packages || []).length > 0);
  const [sel, setSel] = useState(services[0]?.slug);
  // /pricing#<service-slug> opens that service's tab.
  useEffect(() => { const h = decodeURIComponent(window.location.hash.slice(1)); if (h && services.some((s) => s.slug === h)) setSel(h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const svc = services.find((s) => s.slug === sel) || services[0];
  if (!svc) return null;
  return (
    <div>
      <ScrollTabs items={services.map((s) => ({ key: s.slug, name: s.name }))} active={svc.slug} onChange={setSel} label="Services" pillId="svc-pill" className="mb-10" />
      {!compact && svc.summary && <p className="lede mb-8">{svc.summary}{svc.page !== false && <> <Link href={`/services/${svc.slug}`} className="whitespace-nowrap text-signal hover:underline">About this service</Link></>}</p>}
      <AnimatePresence mode="wait">
        <motion.div key={svc.slug} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .35, ease: [0.16, 1, 0.3, 1] }}>
          <PackageGrid packages={svc.packages} lay={lay} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* The package cards of one service: grid or carousel, with a Monthly / Yearly switch when any package offers both. */
export function PackageGrid({ packages = [], lay = {} }) {
  const [period, setPeriod] = useState('monthly');
  const choice = packages.filter(hasChoice);
  const best = Math.max(0, ...choice.map((p) => yearlySavings(p).percent));
  return (
    <div>
      {choice.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-3" role="group" aria-label="Billing period">
          <div className="inline-flex rounded-full border border-line bg-surface p-1">
            {[['monthly', 'Monthly'], ['yearly', 'Yearly']].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}
                className={cn('relative rounded-full px-5 py-2 text-sm font-semibold transition', period === k ? 'text-white' : 'text-body hover:text-ink')}>
                {period === k && <motion.span layoutId={`bill-${packages[0]?.slug}`} className="absolute inset-0 -z-0 rounded-full bg-signal" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
          {best > 0 && <span className="inline-flex items-center gap-1.5 rounded-full bg-good/15 px-3 py-1 text-sm font-medium text-good"><BadgePercent size={15} />Save up to {best}% with yearly</span>}
        </div>
      )}
      {/* Never more columns than cards, so three cards fill the whole row instead of leaving an empty space. */}
      <CardLayout layout={lay.layout || 'grid'} columns={Math.max(2, Math.min(Number(lay.columns) || autoCols(packages.length), packages.length))} autoplay={lay.autoplay} interval={lay.interval} label="Packages">
        {packages.map((p) => <PackageCard key={p.slug} p={p} period={period} />)}
      </CardLayout>
    </div>
  );
}

export function PackageCard({ p, period = 'monthly' }) {
  const quote = p.checkoutMode === 'quote';
  const choice = hasChoice(p); const yearly = choice && period === 'yearly';
  const sv = yearlySavings(p);
  const shown = yearly ? yearlyTotal(p) : p.price;
  const per = choice ? (yearly ? 'per year' : 'per month') : BILLING[p.billing] || p.billing;
  const href = quote ? `/contact?service=${encodeURIComponent(p.name)}` : `/checkout/${p.slug}${yearly ? '?period=yearly' : choice ? '?period=monthly' : ''}`;
  // The popular package is a textured card in the site colour (white text); the others are white cards with faint circles.
  const pop = !!p.popular;
  const soft = pop ? 'text-white/80' : 'text-muted';
  return (
    <div className={cn('relative flex h-full flex-col rounded-[24px] p-6 transition duration-500 hover:-translate-y-1',
      pop ? 'tex tex-signal' : 'tex-soft border border-line bg-surface shadow-[var(--shadow-soft)] hover:border-signal/40')}>
      {pop && <span className="mb-4 w-fit rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-signal shadow-sm">Most popular</span>}
      <h3 className={cn('text-xl font-semibold', pop && 'text-white')}>{p.name}</h3>
      {p.tagline && <p className={cn('mt-2 min-h-[3rem] text-[0.95rem]', soft)}>{p.tagline}</p>}
      <div className="mt-6">
        {p.priceMax && !choice ? <p className={cn('mb-1.5 text-sm', soft)}>Starts at</p> : null}
        <p className={cn('font-display text-[2.4rem] font-bold leading-none tracking-tight', pop ? 'text-white' : 'text-ink')}>{money(shown, p.currency)}</p>
        <p className={cn('mt-2 text-sm', soft)}>{p.priceMax && !choice ? `Up to ${money(p.priceMax, p.currency)}, ` : ''}{per}{p.unitNote ? `, ${p.unitNote}` : ''}</p>
        {yearly && sv.amount > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className={cn('rounded-full px-2.5 py-0.5 font-semibold', pop ? 'bg-white/20 text-white' : 'bg-good/15 text-good')}>You save {money(sv.amount, p.currency)}{sv.percent ? ` (${sv.percent}%)` : ''}</span>
            <span className={soft}>about {money(sv.perMonth, p.currency)} per month</span>
          </p>
        )}
        {choice && !yearly && sv.amount > 0 && <p className={cn('mt-3 text-sm', soft)}>Pay yearly and save {money(sv.amount, p.currency)}.</p>}
      </div>
      <ul className={cn('mt-6 flex-1 space-y-3 border-t pt-6 text-[0.95rem]', pop ? 'border-white/20 text-white/95' : 'border-line')}>
        {(p.features || []).map((f) => <li key={f} className="flex gap-3"><Check size={18} className={cn('mt-0.5 shrink-0', pop ? 'text-white' : 'text-signal')} /><span>{f}</span></li>)}
        {p.deliveryDays ? <li className={cn('flex gap-3', soft)}><Clock3 size={18} className="mt-0.5 shrink-0" />Delivery in about {p.deliveryDays} days</li> : null}
      </ul>
      <Link href={href} className={cn('mt-7 w-full', pop ? 'btn bg-white text-[#0f1b3d] shadow-[0_10px_24px_-10px_rgb(0_0_0/.45)] hover:bg-white/90' : 'btn-primary')}>
        {p.ctaLabel || (quote ? 'Request a quote' : 'Buy now')} <ArrowRight size={16} />
      </Link>
    </div>
  );
}
