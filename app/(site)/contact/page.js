import { Mail, Phone, MessageCircle, Clock3, MapPin } from 'lucide-react';
import { seoMeta } from '@/lib/seo';
import { getAllSettings, getServicesWithPackages, getPageSeo, getSystemPage } from '@/lib/data';
import { notFound } from 'next/navigation';
import SystemSections from '@/components/site/SystemSections';
import { layoutOf, pageLive } from '@/lib/system-pages';

import ContactTabs from '@/components/site/ContactTabs';
import JsonLd from '@/components/site/JsonLd';
import { buildGraph, crumbs } from '@/lib/schema';
import { siteUrl } from '@/lib/utils';

export async function generateMetadata() {
  return seoMeta(await getPageSeo('contact'), { title: 'Contact', description: 'Tell me about your website project. I reply within one working day.', path: '/contact' , ogKind: 'page' });
}

export default async function ContactPage(props) {
  const searchParams = await props.searchParams;
  const [{ site }, services, sp] = await Promise.all([getAllSettings(), getServicesWithPackages(), getSystemPage('contact')]);
  if (!pageLive(sp)) notFound();
  const list = services.flatMap((s) => [s.name]);
  const ways = [
    [Mail, 'Email', site.email, `mailto:${site.email}`], [Phone, 'Phone', site.phone, `tel:${site.phoneTel}`],
    [MessageCircle, 'WhatsApp', 'Message me on WhatsApp', site.whatsapp],
  ].filter(([, , v, h]) => v && h);
  return (
    <>
      <JsonLd builtin="contact" data={buildGraph(site, [crumbs([['Home', '/'], ['Contact', '/contact']]), { '@type': 'ContactPage', url: `${siteUrl()}/contact`, about: { '@id': `${siteUrl()}/#business` } }])} />
      <SystemSections layout={layoutOf('contact', sp)} tops={['main']} parts={{
        main: (b) => (
            <section className="relative overflow-hidden pb-24 pt-36 sm:pt-44">
              <div className="grid-paper pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_80%_at_20%_0%,#000,transparent)]" />
              <div className="shell relative">
                <div className="mx-auto max-w-3xl text-center">
                  <h1 className="h-display">{b.heading || "Let's talk about your website"}</h1>
                  <p className="lede mx-auto mt-6">{b.text || 'Pick a time for a free call, or send me a message.'}</p>
                </div>
                <div className="mx-auto mt-12 max-w-6xl">
                  <ContactTabs calendly={site.calendly || ''} services={list} defaultService={searchParams?.service || ''} />
                  <ul className="mt-12 grid gap-4 md:grid-cols-3">
                    {ways.map(([I, k, v, h]) => (
                      <li key={k}>
                        <a href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-raised p-4 transition hover:border-signal">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-signal transition group-hover:bg-signal group-hover:text-white"><I size={18} /></span>
                          <span className="min-w-0"><span className="block text-sm text-muted">{k}</span><span className="block break-words text-sm font-medium text-ink">{v}</span></span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted">
                    <span className="inline-flex items-center gap-2"><Clock3 size={15} />Replies {site.replyTime.toLowerCase()}</span>
                    <span className="inline-flex items-center gap-2"><MapPin size={15} />{site.location}</span>
                  </div>
                </div>
              </div>
            </section>
        ),
      }} />
    </>
  );
}
