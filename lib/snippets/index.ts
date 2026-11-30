import { SNIPPET_SOURCES, type SnippetId } from './data';

export type { SnippetId };

export interface Snippet {
  id: SnippetId;
  title: string;
  code: string;
  /** Marker name -> 1-based line numbers in `code`. */
  marks: Record<string, number[]>;
}

const MARKER = /\s*⟦([\w,]+)⟧\s*$/;

export function parseSnippet(id: SnippetId): Snippet {
  const { title, source } = SNIPPET_SOURCES[id];
  const marks: Record<string, number[]> = {};
  const lines = source
    .replace(/^\n+/, '')
    .replace(/\s+$/, '')
    .split('\n')
    .map((line, i) =>
      line.replace(MARKER, (_, names: string) => {
        for (const name of names.split(',')) (marks[name] ??= []).push(i + 1);
        return '';
      }),
    );
  return { id, title, code: lines.join('\n'), marks };
}

export const SNIPPET_IDS = Object.keys(SNIPPET_SOURCES) as SnippetId[];

export const isSnippetId = (id: string): id is SnippetId => id in SNIPPET_SOURCES;
