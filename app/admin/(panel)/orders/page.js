'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, ShoppingBag, Wallet, Clock3, CheckCircle2, Package, ChevronRight } from 'lucide-react';
import { api } from '@/components/admin/api';
import Status from '@/components/admin/Status';
import { money, fmtDate, cn } from '@/lib/utils';
import { ORDER_STATUS, PAYMENT_METHODS } from '@/lib/options';
import InfoTip from '@/components/site/InfoTip';
import { SECTION_INFO } from '@/lib/field-info';

const OPEN = ['pending_payment', 'verifying', 'paid', 'in_progress'];
const PAID = ['paid', 'in_progress', 'completed'];

export default function Orders() {
  const [items, setItems] = useState(null); const [f, setF] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { api('/api/admin/orders').then((j) => setItems(j.items)).catch(() => setItems([])); }, []);
  const all = items || [];
  const counts = useMemo(() => all.reduce((m, o) => ({ ...m, [o.status]: (m[o.status] || 0) + 1 }), {}), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const earned = useMemo(() => { const by = {}; all.filter((o) => PAID.includes(o.status)).forEach((o) => { by[o.currency || 'USD'] = (by[o.currency || 'USD'] || 0) + (o.amount || 0); }); return Object.entries(by).sort((a, b) => b[1] - a[1]); }, [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = q.trim().toLowerCase();
  const list = all.filter((o) => (!f || (f === 'open' ? OPEN.includes(o.status) : o.status === f)) && (!t || [o.number, o.customer?.name, o.customer?.email, o.package?.name, o.payment?.transactionId].join(' ').toLowerCase().includes(t)));
  const tabs = [['', 'All', all.length], ['open', 'Open', all.filter((o) => OPEN.includes(o.status)).length], ...Object.entries(ORDER_STATUS).filter(([k]) => counts[k]).map(([k, v]) => [k, v.label, counts[k]])];
  const tiles = [
    { l: 'Earned', v: earned[0] ? money(earned[0][1], earned[0][0]) : money(0, 'USD'), h: earned.length > 1 ? `plus ${earned.slice(1).map(([c, n]) => money(n, c)).join(', ')}` : 'Paid, in progress and completed', I: Wallet, strong: true },
    { l: 'Open orders', v: tabs[1][2], h: 'Waiting on payment or work', I: ShoppingBag },
    { l: 'Check payment', v: counts.verifying || 0, h: 'Customers sent a payment', I: Clock3 },
    { l: 'Completed', v: counts.completed || 0, h: `${all.length} orders in total`, I: CheckCircle2 },
  ];
  const method = (o) => PAYMENT_METHODS.find((m) => m.id === o.method)?.name;
  return (
    <div>
      <div className="admin-head mb-5 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="flex items-center gap-2">Orders<InfoTip size={16} text={SECTION_INFO.orders} /></h1><p className="mt-1 text-sm text-muted">Every checkout, its payment and where the work stands.</p></div>
        <label className="relative w-full sm:w-64"><Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders" className="field w-full rounded-full py-2.5 pl-10" aria-label="Search orders" /></label>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.l} className={cn('rounded-3xl p-4 sm:p-5', x.strong ? 'tex tex-signal' : 'panel tex-soft')}>
            <p className={cn('flex items-center gap-2 text-xs font-medium sm:text-sm', x.strong ? 'text-white/85' : 'text-muted')}><span className={cn('grid h-8 w-8 place-items-center rounded-full', x.strong ? 'bg-white/20 ring-1 ring-white/30' : 'bg-[#0f1b3d] text-white dark:bg-raised')}><x.I size={15} /></span>{x.l}</p>
            <p className={cn('mt-3 font-display text-2xl font-bold tabular-nums sm:text-[1.7rem]', x.strong ? 'text-white' : 'text-ink')}>{items ? x.v : '…'}</p>
            <p className={cn('mt-1 truncate text-[11px] sm:text-xs', x.strong ? 'text-white/75' : 'text-muted')}>{x.h}</p>
          </div>
        ))}
      </div>

      <div role="tablist" className="admin-tabs mb-4">
        {tabs.map(([k, l, n]) => <button key={k || 'all'} role="tab" aria-selected={f === k} onClick={() => setF(k)} className="admin-tab">{l}<span className="n">{n}</span></button>)}
      </div>

      {items === null && <div className="panel grid h-48 place-items-center"><Loader2 className="animate-spin text-muted" /></div>}
      {items && !list.length && (
        <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-signal/10 text-signal"><ShoppingBag size={24} /></span>
          <p className="font-semibold text-ink">{all.length ? 'No orders match.' : 'No orders yet'}</p>
          <p className="max-w-sm text-sm text-muted">{all.length ? 'Try another status or search.' : 'They appear here as soon as someone checks out.'}</p>
        </div>
      )}

      {list.length > 0 && (
        <>
          <div className="panel hidden overflow-x-auto p-2 md:block">
            <table className="admin-table min-w-[760px]">
              <thead><tr><th>Order</th><th>Customer</th><th>Package</th><th>Amount</th><th>Method</th><th className="text-right">Status</th></tr></thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o._id}>
                    <td><Link href={`/admin/orders/${o._id}`} className="font-semibold text-ink hover:text-signal">#{o.number}</Link><p className="text-xs text-muted">{fmtDate(o.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</p></td>
                    <td><span className="text-ink">{o.customer?.name}</span><p className="text-xs text-muted">{o.customer?.email}</p></td>
                    <td className="text-body">{o.package?.name}</td>
                    <td className="font-semibold tabular-nums text-ink">{money(o.amount, o.currency)}</td>
                    <td className="text-body">{method(o)}{o.payment?.transactionId && <p className="font-mono text-xs text-muted">{o.payment.transactionId}</p>}</td>
                    <td className="text-right"><Status s={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {list.map((o) => (
              <li key={o._id}>
                <Link href={`/admin/orders/${o._id}`} className="panel flex items-center gap-3 p-4 transition active:scale-[.99]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-signal/10 text-signal"><Package size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold text-ink">{o.package?.name || 'Order'}</span><span className="shrink-0 font-semibold tabular-nums text-ink">{money(o.amount, o.currency)}</span></span>
                    <span className="mt-0.5 block truncate text-xs text-muted">#{o.number} · {o.customer?.name} · {fmtDate(o.createdAt, { month: 'short', day: 'numeric' })}</span>
                    <span className="mt-2 flex items-center justify-between gap-2"><Status s={o.status} /><span className="truncate text-xs text-muted">{method(o)}</span></span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
