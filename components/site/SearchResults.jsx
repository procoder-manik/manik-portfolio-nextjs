import Link from 'next/link';
import { ArrowUpRight, Search, Briefcase, BookOpen, Layers, FileText, AppWindow, Sparkles } from 'lucide-react';

const ICON = { Project: Briefcase, 'Case study': Sparkles, Service: Layers, Article: BookOpen, Page: FileText, App: AppWindow };

/* The search box as a plain form: works without JavaScript and is used on /search and the 404 page. */
export function SearchForm({ q = '', autoFocus = false, big = false }) {
  return (
    <form action="/search" method="get" role="search" className={`flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5 shadow-[0_20px_50px_-30px_rgba(15,27,61,.5)] focus-within:border-signal ${big ? 'max-w-2xl' : 'max-w-xl'}`}>
      <Search size={18} className="shrink-0 text-muted" />
      <input name="q" defaultValue={q} autoFocus={autoFocus} type="search" required minLength={2} maxLength={120} placeholder="Search projects, services, case studies…" aria-label="Search the site"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-muted" />
      <button className="btn-primary btn-sm shrink-0">Search</button>
    </form>
  );
}

export function ResultList({ results }) {
  return (
    <ul className="grid gap-3">
      {results.map((r) => {
        const I = ICON[r.type] || FileText;
        return (
          <li key={r.url + r.title}>
            <Link href={r.url} className="group flex items-start gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-signal sm:p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-signal/10 text-signal"><I size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="text-xs font-medium uppercase tracking-wider text-muted">{r.type}</span>
                <span className="mt-0.5 block font-semibold text-ink group-hover:text-signal">{r.title}</span>
                {r.text && <span className="mt-1 block text-sm text-muted">{r.text}</span>}
              </span>
              <ArrowUpRight size={17} className="mt-1 shrink-0 text-muted transition group-hover:text-signal" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export const POPULAR = [
  ['Portfolio', '/portfolio', Briefcase, 'Websites and apps I have built'],
  ['Case studies', '/case-studies', Sparkles, 'How real projects went'],
  ['Services', '/services', Layers, 'What I can build or fix for you'],
  ['Blog', '/blog', BookOpen, 'Articles on websites and SEO'],
];

export function PopularLinks() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {POPULAR.map(([label, href, I, text]) => (
        <Link key={href} href={href} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-signal">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-signal/10 text-signal"><I size={19} /></span>
          <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{label}</span><span className="block text-sm text-muted">{text}</span></span>
          <ArrowUpRight size={17} className="text-muted transition group-hover:text-signal" />
        </Link>
      ))}
    </div>
  );
}
