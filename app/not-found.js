import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowLeft, Home, MessageCircle } from 'lucide-react';
import { logNotFound } from '@/lib/log404';
import { siteSearch, wordsFromPath } from '@/lib/site-search';
import { SearchForm, ResultList, PopularLinks } from '@/components/site/SearchResults';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

/* 404: never a dead end. It reads the words in the broken address and suggests the closest pages,
   then offers search, the most useful sections and a way to ask. */
export default async function NotFound() {
  const h = await headers();
  const path = h.get('x-pathname') || '';
  await logNotFound(path, h.get('referer') || '', h.get('user-agent') || '');
  const guess = wordsFromPath(path);
  const near = guess.length > 2 ? await siteSearch(guess, 4).catch(() => []) : [];
  return (
    <main id="main" className="relative min-h-screen overflow-hidden px-5 pb-20 pt-20 sm:pt-28">
      <div className="grid-paper pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000,transparent)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-signal/20 blur-[140px]" />
      <div className="relative mx-auto max-w-3xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> manikhossain.in</Link>

        <div className="mt-10 text-center">
          <p aria-hidden="true" className="select-none bg-gradient-to-b from-signal to-signal/30 bg-clip-text font-display text-[clamp(6rem,22vw,11rem)] font-bold leading-none tracking-[-0.06em] text-transparent">404</p>
          <h1 className="mt-2 font-display text-[clamp(1.8rem,4.5vw,2.8rem)] font-bold tracking-tight text-ink">This page took a wrong turn</h1>
          <p className="mx-auto mt-3 max-w-xl text-muted">The link may be old or mistyped, or the page has moved. Here are the closest matches and a few good places to go next.</p>
          {path && path !== '/' && (
            <p className="mx-auto mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-mono text-xs text-muted">
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber" /><span className="truncate">{path.slice(0, 80)}</span>
            </p>
          )}
          <div className="mt-8 flex justify-center"><div className="w-full max-w-xl"><SearchForm q={guess.length > 2 ? guess : ''} /></div></div>
        </div>

        {near.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-4 text-sm font-medium text-muted">Were you looking for one of these?</h2>
            <ResultList results={near} />
          </section>
        )}

        <section className="mt-14">
          <h2 className="mb-4 text-sm font-medium text-muted">Popular places to start</h2>
          <PopularLinks />
        </section>

        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary"><Home size={16} /> Back to the home page</Link>
          <Link href="/contact" className="btn-ghost"><MessageCircle size={16} /> Ask me directly</Link>
        </div>
      </div>
    </main>
  );
}
