'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Sparkles, Brain, Newspaper, HelpCircle, ClipboardList, MessageSquareText, Megaphone, ArrowRightLeft, SearchCheck, Unlink, UserCog, Bell, Trophy, Users, UserRoundCheck, TicketPercent, Handshake, Gift, AppWindow, Plug, PanelsTopLeft, MailCheck, LayoutDashboard, Briefcase, PenSquare, Tags, Layers, Package, ShoppingBag, Inbox, FileText, Image, Home, User, Settings, CreditCard, ScrollText, ExternalLink, X, MapPin, Globe2, Send, ShieldCheck, Rocket, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { can, areaForPath } from '@/lib/roles';

export const NAV = [
  ['Overview', [['/admin', 'Dashboard', LayoutDashboard]]],
  ['Content', [['/admin/projects', 'Portfolio', Briefcase], ['/admin/case-studies', 'Case studies', Trophy], ['/admin/service-areas', 'Service areas', MapPin], ['/admin/area-categories', 'Area locations', Globe2], ['/admin/posts', 'Blog posts', PenSquare], ['/admin/categories', 'Categories', Tags], ['/admin/pages', 'Pages', FileText], ['/admin/landings', 'Landing pages', Rocket], ['/admin/apps', 'Products', AppWindow], ['/admin/media', 'Media', Image]]],
  ['AI', [['/admin/ai-writer', 'AI writer', Sparkles], ['/admin/ai-news', 'AI news', Newspaper], ['/admin/ai-iq', 'AI IQ (chatbot brain)', Brain], ['/admin/knowledge', 'Taught answers', HelpCircle]]],
  ['Marketing', [['/admin/pitch-sites', 'Pitch websites', PanelsTopLeft], ['/admin/pitches', 'Pitches', Send], ['/admin/forms', 'Forms', ClipboardList], ['/admin/entries', 'Form answers', MessageSquareText], ['/admin/popups', 'Popups', Megaphone], ['/admin/settings/announcement', 'Announcement bar', Bell], ['/admin/redirects', 'Redirects', ArrowRightLeft], ['/admin/not-found-log', '404 log', Unlink]]],
  ['SEO', [['/admin/seo-overview', 'SEO overview', SearchCheck], ['/admin/settings/seo', 'SEO settings', Settings]]],
  ['Shop', [['/admin/services', 'Services', Layers], ['/admin/packages', 'Packages', Package], ['/admin/orders', 'Orders', ShoppingBag], ['/admin/customers', 'Customers', UserRoundCheck], ['/admin/coupons', 'Coupons', TicketPercent], ['/admin/affiliates', 'Referrals and affiliates', Handshake], ['/admin/messages', 'Messages', Inbox], ['/admin/crm', 'CRM', Users]]],
  ['Site', [['/admin/settings/home', 'Home page', Home], ['/admin/settings/resume', 'Resume', ScrollText], ['/admin/settings/site', 'Site and contact', Settings], ['/admin/settings/navigation', 'Header and footer', PanelsTopLeft], ['/admin/settings/popups', 'Popup rules', Megaphone], ['/admin/settings/payments', 'Payments', CreditCard], ['/admin/settings/referrals', 'Referral settings', Gift], ['/admin/settings/email', 'Emails', MailCheck], ['/admin/settings/integrations', 'Analytics and integrations', Plug], ['/admin/users', 'Users', UserCog], ['/admin/site-health', 'Site health', ShieldCheck], ['/admin/account', 'Account', User]]],
];

/* The admin menu: a deep navy panel in both light and dark mode. Each group folds away; the folded groups are
   remembered on this device, and the group holding the open page always stays open.
   mini (computers only): a slim rail of icons, the name shows beside an icon on hover. On phones the menu slides in. */
export default function Sidebar({ role = 'administrator', open = false, onClose, mini = false }) {
  const path = usePathname();
  const [shut, setShut] = useState({});
  useEffect(() => { try { setShut(JSON.parse(localStorage.getItem('admin-nav-shut') || '{}')); } catch {} }, []);
  const toggle = (g) => setShut((s) => { const n = { ...s, [g]: !s[g] }; try { localStorage.setItem('admin-nav-shut', JSON.stringify(n)); } catch {} return n; });
  const active = (h) => (h === '/admin' ? path === h : path === h || path.startsWith(`${h}/`));
  const hideOnMini = mini ? 'lg:hidden' : '';
  return (
    <>
      <div onClick={onClose} className={cn('fixed inset-0 z-40 bg-[#070c1e]/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} />
      <aside className={cn('admin-nav fixed inset-y-0 left-0 z-50 flex w-[284px] max-w-[86vw] flex-col pt-[env(safe-area-inset-top)] text-white/75 transition-[transform,width] duration-300 ease-out lg:max-w-none lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full', mini ? 'lg:w-[80px]' : 'lg:w-[268px]')}>
        <div className={cn('flex items-center justify-between px-5 pb-4 pt-5', mini && 'lg:justify-center lg:px-0')}>
          <Link href="/admin" onClick={onClose} className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#06b6d4] font-display text-sm font-bold text-white shadow-[0_10px_24px_-10px_#2563eb]">MH</span>
            <span className={hideOnMini}><span className="block font-display text-[1.05rem] font-semibold leading-tight text-white">Manik Hossain</span><span className="text-xs text-white/45">Admin panel</span></span>
          </Link>
          <button className="grid h-9 w-9 place-items-center rounded-xl text-white/60 hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className={cn('admin-scroll flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4', mini && 'no-scrollbar lg:px-3')}>
          {NAV.map(([g, all]) => {
            const items = all.filter(([h]) => can(role, areaForPath(h)));
            if (!items.length) return null;
            const here = items.some(([h]) => active(h));
            const closed = shut[g] && !here && g !== 'Overview';
            return (
              <div key={g} className="mb-2">
                {g !== 'Overview' && (<>
                  <button type="button" onClick={() => toggle(g)} aria-expanded={!closed} className={cn('flex w-full items-center justify-between rounded-lg px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40 hover:text-white/70', hideOnMini)}>
                    {g}<ChevronDown size={13} className={cn('transition-transform duration-300', closed && '-rotate-90')} />
                  </button>
                  {mini && <span className="mx-auto my-2 hidden h-px w-8 bg-white/10 lg:block" />}
                </>)}
                <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', closed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]', mini && 'lg:grid-rows-[1fr]')}>
                  <div className="overflow-hidden">
                    {items.map(([h, l, I]) => {
                      const on = active(h);
                      return (
                        <Link key={h} href={h} onClick={onClose} aria-current={on ? 'page' : undefined} aria-label={mini ? l : undefined} title={mini ? l : undefined}
                          className={cn('group/i relative mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2 text-[0.9rem] transition duration-200 active:scale-[.98]', mini && 'lg:justify-center lg:px-0 lg:py-2.5',
                            on ? 'bg-gradient-to-r from-[#2563eb] to-[#1d8fe8] font-medium text-white shadow-[0_10px_24px_-12px_#2563eb]' : 'hover:bg-white/[.07] hover:text-white')}>
                          <I size={mini ? 19 : 17} className={cn('shrink-0 transition', on ? 'text-white' : 'text-white/45 group-hover/i:text-white/80')} />
                          <span className={cn('truncate', hideOnMini)}>{l}</span>
                          
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <a href="/" target="_blank" rel="noopener" aria-label="View the website" className={cn('tex tex-blue flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold', mini && 'lg:justify-center lg:px-0')}>
            <span className={hideOnMini}><span className="block">View the website</span><span className="text-xs font-normal text-white/75">Opens in a new tab</span></span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 ring-1 ring-white/30"><ExternalLink size={15} /></span>
          </a>
        </div>
      </aside>
    </>
  );
}
