import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/* Plain links between related pages, with the page name as the link text: visitors find the next step and search
   engines learn how the pages relate. links: [{ href, label }] */
export default function RelatedServices({ title, links = [] }) {
  if (!links.length) return null;
  return (
    <nav className="shell border-t border-line py-12" aria-label={title}>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <ul className="mt-5 flex flex-wrap gap-2.5">
        {links.map((l) => <li key={l.href}><Link href={l.href} className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-medium text-body shadow-[var(--shadow-soft)] transition hover:border-signal hover:text-ink">{l.label}<ArrowRight size={14} className="text-signal transition group-hover:translate-x-0.5" /></Link></li>)}
      </ul>
    </nav>
  );
}
