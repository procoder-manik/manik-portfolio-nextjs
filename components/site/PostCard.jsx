import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { fmtDate, readingTime } from '@/lib/utils';
import { sized } from '@/lib/img';

export default function PostCard({ post: p, cats = {}, large }) {
  const c = cats[p.category];
  return (
    <article className={`pcard group flex flex-col ${large ? 'self-start' : 'h-full'}`} style={/^#[0-9a-f]{6}$/i.test(c?.color || '') ? { '--ta': c.color } : undefined}>
      <Link href={`/blog/${p.slug}`} aria-label={p.title} className={`pframe block ${large ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}>
        {p.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sized(p.cover, large ? 1400 : 800)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]" />
        ) : (
          <div className="grid-paper grid h-full place-items-center p-8"><span className="font-display text-2xl font-semibold text-ink/80">{p.title}</span></div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        {c && <Link href={`/blog/category/${c.slug}`} className="relative z-10 inline-flex items-center gap-1.5 font-medium text-ink hover:text-signal"><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name}</Link>}
        <span>{fmtDate(p.publishedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        <span>{readingTime(p.content)} min read</span>
      </div>
      <h3 className={`mt-2 font-semibold ${large ? 'text-[1.9rem] sm:text-[2.3rem]' : 'text-[1.3rem]'}`}>
        <Link href={`/blog/${p.slug}`} className="transition group-hover:text-signal">{p.title}</Link>
      </h3>
      {p.excerpt && <p className="mt-2 line-clamp-3 text-muted">{p.excerpt}</p>}
      <span className="mt-auto pt-5"><Link href={`/blog/${p.slug}`} className="pbtn" aria-label={`Read ${p.title}`}>Read article <ArrowUpRight size={15} /></Link></span>
      </div>
    </article>
  );
}
