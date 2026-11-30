import { NextResponse } from 'next/server';
import { SNIPPET_IDS, isSnippetId, parseSnippet } from '@/lib/snippets';

export const dynamicParams = false;

export function generateStaticParams() {
  return SNIPPET_IDS.map((op) => ({ op }));
}

/** GET /api/snippets/:op returns { id, title, code, marks } for one operation. */
export async function GET(_req: Request, { params }: { params: Promise<{ op: string }> }) {
  const { op } = await params;
  if (!isSnippetId(op)) {
    return NextResponse.json({ error: `Unknown snippet "${op}"` }, { status: 404 });
  }
  return NextResponse.json(parseSnippet(op));
}
