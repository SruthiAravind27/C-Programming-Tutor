'use client';

import type { StepPlayer } from '@/hooks/useStepPlayer';

/** Plain-English explanation of the current step, plus a clickable log of all steps. */
export function ExplanationPanel<S>({ player, idleText }: { player: StepPlayer<S>; idleText: string }) {
  const { run, step, index } = player;
  return (
    <section aria-label="What happened in memory" className="card p-4">
      <h2 className={`mb-2 text-sm font-semibold text-brand-lemon ${run ? 'font-mono' : 'uppercase tracking-wide'}`}>
        {run ? run.title : 'What happens in memory'}
      </h2>
      <p aria-live="polite" className="min-h-[4.5rem] text-sm leading-relaxed text-slate-100">
        {step ? step.text : idleText}
      </p>
      {run && run.steps.length > 1 && (
        <details className="mt-3 text-xs text-slate-300">
          <summary className="cursor-pointer select-none text-slate-400 hover:text-slate-200">All steps</summary>
          <ol className="mt-2 space-y-1">
            {run.steps.map((s, i) => (
              <li key={i}>
                <button
                  onClick={() => player.goTo(i)}
                  className={`w-full rounded px-2 py-1 text-left leading-snug ${
                    i === index ? 'bg-brand-yellow/15 text-brand-lemon' : 'hover:bg-navy-light'
                  }`}
                >
                  <span className="mr-1 tabular-nums text-slate-500">{i + 1}.</span>
                  {s.text}
                </button>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
