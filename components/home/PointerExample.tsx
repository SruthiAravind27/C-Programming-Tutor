'use client';

import { useState } from 'react';
import { PointerLoop } from '@/components/visualizations/PointerLoop';
import { StackMemory } from '@/components/visualizations/StackMemory';

/** The pointer loop and the stack/heap view, sharing which array element is being looked at. */
export function PointerExample() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<number | null>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-labelledby="loop-heading" className="card p-6">
        <h2 id="loop-heading" className="mb-4 text-2xl font-bold">
          Example:
        </h2>
        <PointerLoop
          index={index}
          step={step}
          onChange={(i, s) => {
            setIndex(i);
            setStep(s);
          }}
        />
      </section>

      <aside aria-labelledby="stack-heading" className="card p-6">
        <h2 id="stack-heading" className="text-lg font-bold">
          Stack &amp; heap
        </h2>
        <p className="mb-4 text-sm">Push and pop function frames, then free the heap block.</p>
        <StackMemory highlight={step === null ? null : { index, step }} />
      </aside>
    </div>
  );
}
