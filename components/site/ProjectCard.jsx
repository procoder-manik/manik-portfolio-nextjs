import Link from 'next/link';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import ScrollShot from './ScrollShot';
import { btnInk } from '@/lib/btn-ink';
import { projectDuration } from '@/lib/utils';

export function platformLabel(p) {
  return p.platformType === 'custom' ? 'Custom code' : p.cms || 'CMS';
}

/* look: "plain" (picture with the text under it, no panel) or "card" (everything inside a panel). */
export default function ProjectCard({ project: p, priority, look = 'plain' }) {
  const card = look === 'card';
  const img = p.scrollImage || p.bannerImage;
  const tech = (p.technologies || []).slice(0, 4);
  const dur = projectDuration(p);
  return (
    <article className={card ? 'pcard group flex h-full flex-col p-2.5' : 'pplain group flex h-full flex-col'} style={/^#[0-9a-f]{6}$/i.test(p.accent || '') ? { '--ta': p.accent } : undefined}>
      <Link href={`/portfolio/${p.slug}`} className="block rounded-[20px]" aria-label={`${p.title}: view project`}>
        <ScrollShot src={img} alt={p.imageAlt || `${p.title} full-page screenshot`} url={p.liveUrl} direction={p.scrollDirection} accent={p.accent} eager={priority} />
      </Link>
      <div className={card ? 'flex flex-1 flex-col px-3.5 pb-3.5' : 'flex flex-1 flex-col px-1'}>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[1.35rem] font-semibold">
            <Link href={`/portfolio/${p.slug}`}>{p.title}</Link>
          </h3>
          <p className="mt-1 text-[0.95rem] text-muted">{p.industry}</p>
        </div>
        {p.liveUrl && (
          <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" style={btnInk(p.accent)} className="pbtn relative z-10 !h-11 !w-11 shrink-0 justify-center !p-0" aria-label={`Visit ${p.title} live site`}>
            <ArrowUpRight size={17} />
          </a>
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <span className="pbtn !px-3 !py-1.5 !text-xs" style={btnInk(p.accent)}>{platformLabel(p)}</span>
        {tech.map((t) => <span key={t} className="chip">{t}</span>)}
        {dur && <span className="chip"><Clock3 size={12} />{dur}</span>}
      </div>
      </div>
    </article>
  );
}
