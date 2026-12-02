'use client';

import { motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { C } from './svg';

/** The example array A from the pointer loop. */
export const ARRAY_LETTERS = ['P', 'O', 'I', 'N', 'T', 'E', 'R', 'S'];

/** Address of A[0]. Each char is 1 byte, so A[i] is at ARRAY_ADDR + i. */
export const ARRAY_ADDR = 0x7ffe1b10;

export interface ArrayHighlight {
  index: number;
  /** Which box of the pointer loop is active: 0 value, 1 &, 2 address, 3 *. */
  step: number;
}

function messageFor(h: ArrayHighlight | null) {
  if (!h) return 'Each row is one box in memory. Step through the example to see which one is being used.';
  const ch = ARRAY_LETTERS[h.index];
  const addr = hex(ARRAY_ADDR + h.index);
  switch (h.step) {
    case 0:
      return `Using A[${h.index}]: the computer looks in its box and finds "${ch}".`;
    case 1:
      return `Asking for the address of A[${h.index}]: the answer is the box's address, ${addr}.`;
    case 2:
      return `${addr} points to exactly this box.`;
    default:
      return `Going to ${addr} and reading what is there gives "${ch}". Reading does not change the value.`;
  }
}

export function StackMemory({ highlight = null }: { highlight?: ArrayHighlight | null }) {
  const addrStep = highlight !== null && (highlight.step === 1 || highlight.step === 2);
  const valueStep = highlight !== null && !addrStep;

  return (
    <div className="flex flex-col gap-2 lg:min-h-0 lg:flex-1">
      <div className="grid grid-cols-[1fr_auto_auto] px-2 text-sm font-bold uppercase tracking-wide">
        <span>Address</span>
        <span className="w-16 text-center">Value</span>
        <span className="w-14 text-right">Name</span>
      </div>
      <ul className="flex flex-col lg:min-h-0 lg:flex-1">
        {ARRAY_LETTERS.map((ch, i) => {
          const active = highlight?.index === i;
          return (
            <motion.li
              key={i}
              animate={{ backgroundColor: active ? C.node : C.paper }}
              className={`grid grid-cols-[1fr_auto_auto] items-center border-ink px-2 py-0.5 lg:flex-1 lg:py-0 ${
                active ? 'relative z-10 border-[3px]' : 'border'
              } ${i > 0 ? '-mt-px' : ''}`}
            >
              <span className="font-mono text-base">
                <span className={active && addrStep ? 'bg-ink px-1 font-bold text-paper' : ''}>{hex(ARRAY_ADDR + i)}</span>
              </span>
              <span className="w-16 text-center font-mono text-lg font-bold leading-tight">
                <span className={active && valueStep ? 'bg-ink px-2 text-paper' : ''}>{ch}</span>
              </span>
              <span className="w-14 text-right font-mono text-base">A[{i}]</span>
            </motion.li>
          );
        })}
      </ul>
      <p aria-live="polite" className="min-h-[3rem] text-base leading-snug">
        {messageFor(highlight)}
      </p>
    </div>
  );
}
