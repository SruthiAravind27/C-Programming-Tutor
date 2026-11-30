'use client';

import { forwardRef, useMemo } from 'react';
import { TOKEN_CLASS, tokenize } from '@/lib/highlight';

interface CodeBlockProps {
  code: string;
  /** 1-based line numbers to highlight as "currently executing". */
  activeLines?: ReadonlySet<number>;
  lineNumbers?: boolean;
  className?: string;
}

/** Syntax-highlighted C code with optional active-line highlighting. */
export const CodeBlock = forwardRef<HTMLPreElement, CodeBlockProps>(function CodeBlock(
  { code, activeLines, lineNumbers = true, className = '' },
  ref,
) {
  const lines = useMemo(() => tokenize(code), [code]);
  return (
    <pre ref={ref} className={`relative overflow-auto font-mono text-[12.5px] leading-6 ${className}`}>
      <code className="block min-w-max">
        {lines.map((tokens, i) => {
          const n = i + 1;
          const active = activeLines?.has(n) ?? false;
          return (
            <span
              key={n}
              data-line={n}
              data-active={active || undefined}
              className={`flex border-l-[3px] pr-4 transition-colors duration-300 ${
                active ? 'border-brand-yellow bg-brand-yellow/15' : 'border-transparent'
              }`}
            >
              {lineNumbers && (
                <span
                  aria-hidden
                  className={`w-9 shrink-0 select-none pr-3 text-right ${active ? 'text-brand-yellow' : 'text-slate-500'}`}
                >
                  {n}
                </span>
              )}
              <span className={lineNumbers ? '' : 'pl-3'}>
                {tokens.length === 0 ? ' ' : tokens.map((t, j) => (
                  <span key={j} className={TOKEN_CLASS[t.type]}>
                    {t.text}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </code>
    </pre>
  );
});
