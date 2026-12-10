import { NextResponse } from 'next/server';
import { siteSearch } from '@/lib/site-search';

export const dynamic = 'force-dynamic';

/* Live results for the search box in the header. Public, published content only. */
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 120);
  const results = q.trim().length < 2 ? [] : await siteSearch(q, 8).catch(() => []);
  return NextResponse.json({ results }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
