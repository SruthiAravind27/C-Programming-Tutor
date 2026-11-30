'use client';

import type { ReactNode } from 'react';
import { CodePanel } from '@/components/CodePanel/CodePanel';
import type { SnippetId } from '@/lib/snippets';
import type { StepPlayer } from '@/hooks/useStepPlayer';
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
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">{intro}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="Controls" className="card p-4">
            {controls}
            {player.error && (
              <p role="alert" className="mt-3 rounded-md border border-brand-danger/50 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {player.error}
              </p>
            )}
          </section>

          <section aria-label="Visualization" className="card overflow-hidden">
            <div className="overflow-x-auto p-3 sm:p-4">{children}</div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-blue px-4 py-3">
              <PlaybackControls player={player} />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">{legend}</div>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <CodePanel op={op} marks={marks} />
          <ExplanationPanel player={player} idleText={idleText} />
        </div>
      </div>
    </div>
  );
}

/** Small legend swatch for arrows. */
export function LegendItem({ color, dashed, label }: { color: string; dashed?: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="26" height="8" aria-hidden>
        <line x1="1" y1="4" x2="25" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '5 3' : undefined} />
      </svg>
      {label}
    </span>
  );
}
