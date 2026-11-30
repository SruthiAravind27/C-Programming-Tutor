'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Snippet, SnippetId } from '@/lib/snippets';
import { CodeBlock } from './CodeBlock';

const cache = new Map<SnippetId, Promise<Snippet>>();

/** Fetch a snippet from the API route, memoised per operation id. */
function loadSnippet(id: SnippetId): Promise<Snippet> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/api/snippets/${id}`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load snippet (${r.status})`);
      return r.json() as Promise<Snippet>;
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

interface CodePanelProps {
  op: SnippetId;
  /** Marker names (from the snippet source) of the lines to highlight. */
  marks: string[];
}

export function CodePanel({ op, marks }: CodePanelProps) {
  const [snippet, setSnippet] = useState<Snippet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    loadSnippet(op)
      .then((s) => alive && setSnippet(s))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [op]);

  const current = snippet?.id === op ? snippet : null;
  const active = useMemo(() => new Set(marks.flatMap((m) => current?.marks[m] ?? [])), [marks, current]);

  // Scroll the first active line into view inside the panel (not the page).
  useEffect(() => {
    const pre = preRef.current;
    const first = pre?.querySelector<HTMLElement>('[data-active]');
    if (!pre || !first) return;
    const top = first.offsetTop - pre.clientHeight / 3;
    pre.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [active]);

  return (
    <section aria-label="C code" className="card flex min-h-0 flex-col overflow-hidden">
      <header className="border-b border-black px-4 py-2">
        <h2 className="font-mono text-sm font-bold">{current?.title ?? 'Loading…'}</h2>
      </header>
      {error ? (
        <p className="p-4 text-sm">Couldn’t load the code: {error}</p>
      ) : current ? (
        <CodeBlock ref={preRef} code={current.code} activeLines={active} className="max-h-[26rem] py-3 lg:max-h-[30rem]" />
      ) : (
        <p className="h-64 p-4 text-sm">Loading…</p>
      )}
    </section>
  );
}
