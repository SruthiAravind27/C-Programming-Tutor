'use client';

import type { ReactNode } from 'react';
import { CodePanel } from '@/components/CodePanel/CodePanel';
import type { SnippetId } from '@/lib/snippets';
import type { StepPlayer } from '@/hooks/useStepPlayer';
import { C } from '@/components/visualizations/svg';
import { PlaybackControls } from './PlaybackControls';
import { ExplanationPanel } from './ExplanationPanel';

interface AdtLayoutProps<S> {
  title: string;
  intro: ReactNode;
  player: StepPlayer<S>;
  /** Snippet to show before any action has run. */
  overviewOp: SnippetId;
  idleText: string;
  controls: ReactNode;
  legend: ReactNode;
  children: ReactNode;
}

/** Shared page layout for the three ADT labs: visualization + controls on the left, code + explanation on the right. */
export function AdtLayout<S>({ title, intro, player, overviewOp, idleText, controls, legend, children }: AdtLayoutProps<S>) {
  const op = player.run?.op ?? overviewOp;
  const marks = player.step?.marks ?? [];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-3 max-w-3xl leading-relaxed">{intro}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-label="Controls" className="card p-5">
            {controls}
            {player.error && (
              <p role="alert" className="mt-4 border-l-4 border-black pl-3 text-sm font-semibold">
                {player.error}
              </p>
            )}
          </section>

          <section aria-label="Visualization" className="card overflow-hidden">
            <div className="overflow-x-auto p-4 sm:p-6">{children}</div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black px-5 py-4">
              <PlaybackControls player={player} />
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">{legend}</div>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <CodePanel op={op} marks={marks} />
          <ExplanationPanel player={player} idleText={idleText} />
        </div>
      </div>
    </div>
  );
}

/** Legend swatch: an outlined pointer arrow, or a node box. */
export function LegendItem({ kind, label }: { kind: 'pointer' | 'danger' | 'node'; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="30" height="14" aria-hidden>
        {kind === 'node' ? (
          <rect x="4" y="1" width="22" height="12" rx="3" fill={C.node} stroke={C.ink} />
        ) : (
          <>
            <line x1="2" y1="7" x2="28" y2="7" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
            <line x1="2" y1="7" x2="28" y2="7" stroke={kind === 'danger' ? C.danger : C.pointer} strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
      </svg>
      {label}
    </span>
  );
}
