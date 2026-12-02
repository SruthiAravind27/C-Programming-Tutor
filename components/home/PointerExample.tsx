'use client';

import { useState } from 'react';
import { PointerLoop } from '@/components/visualizations/PointerLoop';
import { StackMemory } from '@/components/visualizations/StackMemory';

/** The pointer loop and the stack/heap view, sharing which array element is being looked at. */
export function PointerExample() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<number | null>(null);

  return (
    <section aria-labelledby="loop-heading" className="flex min-h-0 flex-col lg:flex-1">
      <h2 id="loop-heading" className="mb-2 text-2xl font-bold">
        Example:
      </h2>
      <div className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)]">
        <div className="card p-4 lg:min-h-0">
          <PointerLoop
            index={index}
            step={step}
            onChange={(i, s) => {
              setIndex(i);
              setStep(s);
            }}
          />
        </div>

        <aside aria-labelledby="stack-heading" className="card flex flex-col p-4 lg:min-h-0">
          <h2 id="stack-heading" className="mb-2 text-2xl font-bold">
            Memory
          </h2>
          <StackMemory highlight={step === null ? null : { index, step }} />
        </aside>
      </div>
    </section>
  );
}
