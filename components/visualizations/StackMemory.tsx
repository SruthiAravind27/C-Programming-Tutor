'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { Arrow, ArrowDefs, C, hCurve } from './svg';

interface VarDef {
  name: string;
  type: string;
  size: number;
  value?: string;
  /** "frame.var" this pointer refers to. */
  pointsTo?: string;
  /** The pointer into the heap block. */
  heap?: boolean;
  /** A char array: drawn as a row of letters. */
  letters?: string[];
}

interface FrameDef {
  fn: string;
  call: string;
  vars: VarDef[];
}

/** The example array A from the pointer loop. It is a local variable of main(), so it lives on the stack. */
export const ARRAY_LETTERS = ['P', 'O', 'I', 'N', 'T', 'E', 'R', 'S'];

const MAIN: FrameDef = {
  fn: 'main',
  call: 'main()',
  vars: [
    { name: 'x', type: 'int', size: 4, value: '5' },
    { name: 'px', type: 'int *', size: 8, pointsTo: 'main.x' },
    { name: 'arr', type: 'int *', size: 8, heap: true },
    { name: 'A', type: 'char', size: ARRAY_LETTERS.length, letters: ARRAY_LETTERS },
  ],
};

const CALLS: FrameDef[] = [
  { fn: 'sumSquares', call: 'sumSquares(2)', vars: [{ name: 'n', type: 'int', size: 4, value: '2' }, { name: 'total', type: 'int', size: 4, value: '0' }] },
  { fn: 'square', call: 'square(2)', vars: [{ name: 'v', type: 'int', size: 4, value: '2' }, { name: 'r', type: 'int', size: 4, value: '4' }] },
  { fn: 'show', call: 'show(px)', vars: [{ name: 'p', type: 'int *', size: 8, pointsTo: 'main.x' }] },
];

const STACK_TOP = 0x7ffe1b40;
const HEAP_ADDR = 0x5581a0;

type HeapState = 'allocated' | 'freed' | 'nulled';

interface LaidOutVar extends VarDef {
  key: string;
  addr: number;
}

/** Assign addresses: each frame reserves 16 bytes (return address + saved rbp), then its locals, growing downward. */
function layout(frames: FrameDef[]) {
  let cursor = STACK_TOP;
  const addrs: Record<string, number> = {};
  const out = frames.map((f) => {
    cursor -= 16;
    const top = cursor; // address of the saved return address / rbp pair
    const vars: LaidOutVar[] = f.vars.map((v) => {
      cursor -= v.size;
      cursor -= cursor % v.size;
      const key = `${f.fn}.${v.name}`;
      addrs[key] = cursor;
      return { ...v, key, addr: cursor };
    });
    return { ...f, top, vars };
  });
  return { frames: out, addrs, rsp: cursor };
}

/** Address of A[0]. Each char is 1 byte, so A[i] is at ARRAY_ADDR + i. */
export const ARRAY_ADDR = layout([MAIN]).addrs['main.A'];

export interface ArrayHighlight {
  index: number;
  /** Which box of the pointer loop is active: 0 value, 1 &, 2 address, 3 *. */
  step: number;
}

export function StackMemory({ highlight = null }: { highlight?: ArrayHighlight | null }) {
  const [depth, setDepth] = useState(1);
  const [heap, setHeap] = useState<HeapState>('allocated');
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [message, setMessage] = useState('main() is running. Its local variables live in its stack frame.');

  const { frames, addrs, rsp } = layout([MAIN, ...CALLS.slice(0, depth - 1)]);

  // Measure positions for the arr -> heap arrow.
  const boxRef = useRef<HTMLDivElement>(null);
  const arrRef = useRef<HTMLSpanElement>(null);
  const heapRef = useRef<HTMLDivElement>(null);
  const [arrow, setArrow] = useState<{ x1: number; y1: number; x2: number; y2: number; w: number; h: number } | null>(null);

  const measure = useCallback(() => {
    const box = boxRef.current?.getBoundingClientRect();
    const a = arrRef.current?.getBoundingClientRect();
    const h = heapRef.current?.getBoundingClientRect();
    if (!box || !a || !h) return setArrow(null);
    setArrow({
      x1: a.right - box.left + 4,
      y1: a.top + a.height / 2 - box.top,
      x2: h.left - box.left - 2,
      y2: h.top + 24 - box.top,
      w: box.width,
      h: box.height,
    });
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [measure, depth, heap]);

  const push = () => {
    const f = CALLS[depth - 1];
    setDepth(depth + 1);
    setMessage(`Calling ${f.call}: a new frame is pushed below the caller. The stack grows toward lower addresses, so rsp moves down.`);
  };
  const pop = () => {
    const f = CALLS[depth - 2];
    setDepth(depth - 1);
    setMessage(`${f.fn}() returned: its frame is popped and its locals no longer exist. Any pointer to them would now dangle.`);
  };
  const cycleHeap = () => {
    if (heap === 'allocated') {
      setHeap('freed');
      setMessage(`free(arr) gave the 16 bytes back to the heap, but arr still holds ${hex(HEAP_ADDR)}: a dangling pointer (red arrow).`);
    } else if (heap === 'freed') {
      setHeap('nulled');
      setMessage('arr = NULL: now we can safely test if (arr != NULL) before using it.');
    } else {
      setHeap('allocated');
      setMessage(`arr = malloc(4 * sizeof(int)) reserved 16 bytes on the heap at ${hex(HEAP_ADDR)}.`);
    }
  };

  const exampleMessage = highlight
    ? `A is a local array inside main(), so it lives on the stack, not the heap. A[${highlight.index}] = '${ARRAY_LETTERS[highlight.index]}' is stored at ${hex(
        ARRAY_ADDR + highlight.index,
      )}.`
    : null;

  const valueOf = (v: LaidOutVar) => {
    if (v.heap) return heap === 'nulled' ? 'NULL' : hex(HEAP_ADDR);
    if (v.pointsTo) return hex(addrs[v.pointsTo]);
    return v.value ?? '?';
  };

  return (
    <div className="flex flex-col gap-4">
      <div ref={boxRef} className="relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-8 text-xs">
        {/* Stack */}
        <div>
          <div className="mb-2 flex justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wide">Stack</span>
            <span>high addresses ↑</span>
          </div>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {frames.map((f, fi) => (
                <motion.li
                  key={f.fn}
                  layout
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  transition={{ duration: 0.35 }}
                  className={`rounded-md border-black bg-white ${fi === frames.length - 1 ? 'border-2' : 'border'}`}
                >
                  <div className="border-b border-black px-2 py-1 font-mono font-bold">{f.call}</div>
                  <div className="flex justify-between px-2 py-0.5 font-mono text-[10px]">
                    <span>return addr + saved rbp</span>
                    <span>{hex(f.top)}</span>
                  </div>
                  {f.vars.map((v) => {
                    if (v.letters) {
                      const hi = highlight?.index ?? -1;
                      const showAddr = highlight !== null && (highlight.step === 1 || highlight.step === 2);
                      return (
                        <div key={v.key} className="border-t border-black px-2 py-1">
                          <div className="flex justify-between">
                            <span>
                              {v.type} <span className="font-bold">{v.name}</span>[{v.letters.length}]
                            </span>
                            <span className="font-mono text-[10px]">{hex(v.addr)}</span>
                          </div>
                          <div className="mt-1 grid grid-cols-8">
                            {v.letters.map((ch, i) => (
                              <span
                                key={i}
                                className={`border border-black py-0.5 text-center font-mono font-bold transition-colors ${
                                  i === hi ? 'text-black ring-2 ring-black ring-inset' : ''
                                } ${i > 0 ? '-ml-px' : ''}`}
                                style={i === hi ? { backgroundColor: C.node } : undefined}
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                          {highlight && (
                            <div className="mt-1 font-mono text-[10px]">
                              A[{hi}] at{' '}
                              <span className={showAddr ? 'bg-black px-1 font-bold text-white' : 'font-bold'}>{hex(v.addr + hi)}</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    const ptr = Boolean(v.pointsTo || v.heap);
                    const dangling = v.heap && heap === 'freed';
                    const targeted = hoverKey !== null && hoverKey === v.key;
                    return (
                      <div
                        key={v.key}
                        tabIndex={ptr ? 0 : -1}
                        onMouseEnter={() => v.pointsTo && setHoverKey(v.pointsTo)}
                        onMouseLeave={() => setHoverKey(null)}
                        onFocus={() => v.pointsTo && setHoverKey(v.pointsTo)}
                        onBlur={() => setHoverKey(null)}
                        className={`flex items-center justify-between gap-2 border-t border-black px-2 py-1 ${targeted ? 'bg-black text-white' : ''}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate">
                            {v.type} <span className="font-bold">{v.name}</span>
                          </span>
                          <span className="block font-mono text-[10px]">{hex(v.addr)}</span>
                        </span>
                        <span ref={v.heap ? arrRef : undefined} className={`shrink-0 text-right font-mono ${ptr ? 'font-bold' : ''}`}>
                          {valueOf(v)}
                          {dangling && <span className="block text-[10px] font-normal">dangling</span>}
                        </span>
                      </div>
                    );
                  })}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <motion.div layout className="mt-2 font-mono text-[11px]">
            ▲ rsp = {hex(rsp)} (grows ↓)
          </motion.div>
        </div>

        {/* Heap */}
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wide">Heap</div>
          <motion.div
            ref={heapRef}
            animate={{ opacity: heap === 'allocated' ? 1 : 0.35 }}
            style={{ backgroundColor: C.node }}
            className={`rounded-md border border-black p-1.5 text-black ${heap === 'allocated' ? '' : 'border-dashed'}`}
          >
            <div className="mb-1 font-mono text-[10px] font-bold">{heap === 'allocated' ? 'malloc(16)' : 'freed'}</div>
            {[1, 2, 3, 4].map((val, i) => (
              <div key={i} className="flex justify-between border-t border-black py-0.5 font-mono">
                <span className="text-[10px]">{hex(HEAP_ADDR + 4 * i)}</span>
                <span className="font-bold">{heap === 'allocated' ? val : '?'}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {arrow && heap !== 'nulled' && (
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={arrow.w} height={arrow.h} aria-hidden>
            <ArrowDefs />
            <Arrow key={heap} d={hCurve(arrow.x1, arrow.y1, arrow.x2, arrow.y2)} danger={heap === 'freed'} changed />
          </svg>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={push} disabled={depth > CALLS.length}>
          Push frame
        </button>
        <button className="btn-secondary" onClick={pop} disabled={depth === 1}>
          Pop frame
        </button>
        <button className="btn-secondary" onClick={cycleHeap}>
          {heap === 'allocated' ? 'free(arr)' : heap === 'freed' ? 'arr = NULL' : 'arr = malloc(16)'}
        </button>
      </div>
      <p aria-live="polite" className="text-xs leading-relaxed">
        {exampleMessage ?? `${message} Hover a pointer to highlight what it points to.`}
      </p>
    </div>
  );
}
