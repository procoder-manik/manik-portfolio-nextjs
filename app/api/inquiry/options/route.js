import { NextResponse } from 'next/server';
import { getServicePages, getProjects, getPitchSites, getApps } from '@/lib/data';

export const dynamic = 'force-dynamic';

/* The projects, services, websites and products a visitor can pick in the quick contact form. Public names only.
   Open to other origins because pitch websites run sandboxed, with an origin of their own. */
export async function GET() {
  const [services, projects, pitch, apps] = await Promise.all([getServicePages(), getProjects(), getPitchSites({}), getApps({})].map((p) => p.catch(() => [])));
  const group = (type, label, items) => ({ type, label, items: items.filter((x) => x.name).slice(0, 60) });
  const groups = [
    group('service', 'Services', services.map((s) => ({ name: s.name, category: s.group || 'Service' }))),
    group('project', 'Portfolio projects', projects.map((p) => ({ name: p.title, category: p.industry || 'Project' }))),
    group('pitch', 'Websites for local businesses', pitch.map((p) => ({ name: p.client || p.name, category: p.category || 'Website' }))),
    group('product', 'Products', apps.map((a) => ({ name: a.name, category: a.category || 'Product' }))),
  ].filter((g) => g.items.length);
  return NextResponse.json({ groups }, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300' } });
}
