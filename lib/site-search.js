import { getProjects, getCaseStudies, getPosts, getServicesWithPackages, getApps, getNavPages, getAllSettings, getHiddenPaths } from '@/lib/data';
import { caseStudiesOn } from '@/lib/features';

/* Front-end site search: projects, case studies, services, blog posts, pages and apps.
   The site is small (hundreds of items, not millions), so everything published is scored in memory:
   a word in the title counts most, every word must match somewhere, and if nothing matches every word
   the best partial matches are shown instead. */

const STATIC = [
  ['Portfolio', '/portfolio', 'Websites, apps and projects I have built', 'work projects websites portfolio'],
  ['Case studies', '/case-studies', 'How real projects went, step by step', 'case studies results stories'],
  ['Services', '/services', 'Everything I can build or fix for you', 'services hire web design development seo'],
  ['Resume', '/resume', 'Experience, skills and education, with a CV download', 'resume cv experience skills education download'],
  ['Pricing', '/pricing', 'Packages and prices', 'pricing price cost packages quote'],
  ['Blog', '/blog', 'Articles on websites, SEO and growth', 'blog articles posts'],
  ['Contact', '/contact', 'Start a project or ask a question', 'contact email whatsapp hire quote call'],
  ['FAQ', '/faq', 'Answers to common questions', 'faq questions help'],
  ['Apps', '/apps', 'Apps and tools I have made', 'apps tools software'],
];

const words = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s.+#-]/gu, ' ').split(/\s+/).filter((w) => w.length > 1).slice(0, 8);
const join = (...a) => a.flat(Infinity).filter(Boolean).join(' ');
const cut = (s, n = 150) => { const t = String(s || '').replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

async function index() {
  const [{ site }, projects, cases, posts, services, apps, pages, hidden] = await Promise.all([
    getAllSettings(), getProjects(), getCaseStudies(), getPosts(), getServicesWithPackages(), getApps(), getNavPages(), getHiddenPaths(),
  ]);
  const items = [
    ...projects.map((p) => ({ type: 'Project', title: p.title, url: `/portfolio/${p.slug}`, text: cut(p.summary), image: p.bannerImage || p.scrollImage, body: join(p.client, p.industry, p.summary, p.technologies, p.services, p.cms, p.keywords) })),
    ...(caseStudiesOn(site) ? cases : []).map((c) => ({ type: 'Case study', title: c.title, url: `/case-studies/${c.slug}`, text: cut(c.summary), image: c.cover, body: join(c.client, c.industry, c.summary, c.services, c.technologies, c.platform, c.keywords) })),
    ...services.filter((s) => s.page !== false).map((s) => ({ type: 'Service', title: s.name, url: `/services/${s.slug}`, text: cut(s.summary), body: join(s.summary, s.tagline, s.tools, s.idealFor, s.group, s.focusKeyword) })),
    ...posts.map((p) => ({ type: 'Article', title: p.title, url: `/blog/${p.slug}`, text: cut(p.excerpt), image: p.cover, body: join(p.excerpt, p.tags, p.category) })),
    ...pages.map((p) => ({ type: 'Page', title: p.title, url: `/${p.slug}`, text: '', body: '' })),
    ...apps.map((a) => ({ type: 'App', title: a.name, url: '/apps', text: cut(a.tagline || a.description), image: a.logo, body: join(a.tagline, a.description, a.category, a.tech) })),
    ...STATIC.map(([title, url, text, body]) => ({ type: 'Page', title, url, text, body })),
  ];
  const off = new Set(hidden || []);
  return items.filter((i) => i.title && !off.has(i.url));
}

export async function siteSearch(query, limit = 20) {
  const q = words(query); if (!q.length) return [];
  const items = await index();
  const scored = items.map((i) => {
    const t = i.title.toLowerCase(), b = `${i.type} ${i.text} ${i.body}`.toLowerCase();
    let score = 0, hits = 0;
    for (const w of q) { const inT = t.includes(w), inB = b.includes(w); if (inT || inB) hits++; score += inT ? (t.startsWith(w) ? 7 : 5) : inB ? 1 : 0; }
    if (t.includes(q.join(' '))) score += 6;
    return { ...i, score, hits };
  }).filter((i) => i.score > 0);
  const all = scored.filter((i) => i.hits === q.length);
  const list = (all.length ? all : scored).sort((a, b) => b.hits - a.hits || b.score - a.score);
  const seen = new Set();
  return list.filter((i) => !seen.has(i.url + i.title) && seen.add(i.url + i.title)).slice(0, limit).map(({ body, score, hits, ...i }) => i);
}

/* Words from a broken address, for the 404 page: "/portfolio/law-firm-site" -> "law firm site". */
export function wordsFromPath(path = '') {
  return String(path).split(/[?#]/)[0].split('/').pop().replace(/[-_.]+/g, ' ').replace(/\b(html?|php|aspx?)\b/g, '').trim();
}
