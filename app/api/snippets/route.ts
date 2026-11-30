import { NextResponse } from 'next/server';
import { SNIPPET_IDS, parseSnippet } from '@/lib/snippets';

export const dynamic = 'force-static';

/** GET /api/snippets: list every available operation snippet. */
export function GET() {
  return NextResponse.json(SNIPPET_IDS.map((id) => ({ id, title: parseSnippet(id).title, url: `/api/snippets/${id}` })));
}
