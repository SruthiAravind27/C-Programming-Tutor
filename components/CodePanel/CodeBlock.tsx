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

/** Black-and-white C code; the executing line is shown inverted (white on black). */
export const CodeBlock = forwardRef<HTMLPreElement, CodeBlockProps>(function CodeBlock(
  { code, activeLines, lineNumbers = true, className = '' },
  ref,
) {
  const lines = useMemo(() => tokenize(code), [code]);
  return (
    <pre ref={ref} className={`relative overflow-auto bg-white font-mono text-[12.5px] leading-6 text-black ${className}`}>
      <code className="block min-w-max">
        {lines.map((tokens, i) => {
          const n = i + 1;
          const active = activeLines?.has(n) ?? false;
          return (
            <span
              key={n}
              data-line={n}
              data-active={active || undefined}
              className={`flex pr-4 ${active ? 'bg-black text-white' : ''}`}
            >
              {lineNumbers && (
                <span aria-hidden className="w-10 shrink-0 select-none pr-3 text-right opacity-60">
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
