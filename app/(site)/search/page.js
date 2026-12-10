import Link from 'next/link';
import { siteSearch } from '@/lib/site-search';
import { SearchForm, ResultList, PopularLinks } from '@/components/site/SearchResults';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const q = String((await searchParams)?.q || '').slice(0, 80);
  // Search results are not pages Google should index.
  return { title: q ? `Search: ${q}` : 'Search', robots: { index: false, follow: true }, alternates: { canonical: '/search' } };
}

export default async function SearchPage({ searchParams }) {
  const q = String((await searchParams)?.q || '').slice(0, 120).trim();
  const results = q.length >= 2 ? await siteSearch(q, 30).catch(() => []) : [];
  return (
    <section className="relative overflow-hidden pb-24 pt-32 sm:pt-40">
      <div className="grid-paper pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_70%_at_30%_0%,#000,transparent)]" />
      <div className="shell relative max-w-3xl">
        <p className="text-sm font-medium text-signal">Search</p>
        <h1 className="mt-2 h-section">{q ? <>Results for “{q}”</> : 'What are you looking for?'}</h1>
        <div className="mt-8"><SearchForm q={q} autoFocus={!q} big /></div>
        <div className="mt-10">
          {q && results.length > 0 && <><p className="mb-4 text-sm text-muted">{results.length} result{results.length === 1 ? '' : 's'}</p><ResultList results={results} /></>}
          {q && !results.length && (
            <div className="rounded-3xl border border-dashed border-line p-8 text-center">
              <p className="font-semibold text-ink">Nothing matched “{q}”.</p>
              <p className="mt-2 text-muted">Try a shorter word, like “WordPress”, “SEO” or “dental”, or <Link href="/contact" className="font-medium text-signal hover:underline">ask me directly</Link>.</p>
            </div>
          )}
          <div className={q ? 'mt-12' : ''}>
            <p className="mb-4 text-sm font-medium text-muted">{q ? 'Or browse' : 'Popular places to start'}</p>
            <PopularLinks />
          </div>
        </div>
      </div>
    </section>
  );
}
