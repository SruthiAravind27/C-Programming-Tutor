'use client';

import type { StepPlayer } from '@/hooks/useStepPlayer';

/** Plain-English explanation of the current step, plus a clickable log of all steps. */
export function ExplanationPanel<S>({ player, idleText }: { player: StepPlayer<S>; idleText: string }) {
  const { run, step, index } = player;
  return (
    <section aria-label="What happened in memory" className="card p-5">
      <h2 className={`mb-3 text-sm font-bold ${run ? 'font-mono' : ''}`}>{run ? run.title : 'What happens in memory'}</h2>
      <p aria-live="polite" className="min-h-[4.5rem] text-sm leading-relaxed">
        {step ? step.text : idleText}
      </p>
      {run && run.steps.length > 1 && (
        <details className="mt-4 text-xs">
          <summary className="cursor-pointer select-none font-semibold">All steps</summary>
          <ol className="mt-2 space-y-1">
            {run.steps.map((s, i) => (
              <li key={i}>
                <button
                  onClick={() => player.goTo(i)}
                  className={`w-full rounded px-2 py-1 text-left leading-snug ${i === index ? 'bg-black text-white' : 'hover:underline'}`}
                >
                  <span className="mr-1 tabular-nums">{i + 1}.</span>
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
