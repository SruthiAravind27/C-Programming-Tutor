'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { Arrow, ArrowDefs, hCurve } from './svg';

interface VarDef {
  name: string;
  type: string;
  size: number;
  value?: string;
  /** "frame.var" this pointer refers to. */
  pointsTo?: string;
  /** The pointer into the heap block. */
  heap?: boolean;
}

interface FrameDef {
  fn: string;
  call: string;
  vars: VarDef[];
}

const MAIN: FrameDef = {
  fn: 'main',
  call: 'main()',
  vars: [
    { name: 'x', type: 'int', size: 4, value: '5' },
    { name: 'px', type: 'int *', size: 8, pointsTo: 'main.x' },
    { name: 'arr', type: 'int *', size: 8, heap: true },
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

export function StackMemory() {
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
      setMessage(`free(arr) gave the 16 bytes back to the heap, but arr still holds ${hex(HEAP_ADDR)}: a dangling pointer.`);
    } else if (heap === 'freed') {
      setHeap('nulled');
      setMessage('arr = NULL: now we can safely test if (arr != NULL) before using it.');
    } else {
      setHeap('allocated');
      setMessage(`arr = malloc(4 * sizeof(int)) reserved 16 bytes on the heap at ${hex(HEAP_ADDR)}.`);
    }
  };

  const valueOf = (v: LaidOutVar) => {
    if (v.heap) return heap === 'nulled' ? 'NULL' : hex(HEAP_ADDR);
    if (v.pointsTo) return hex(addrs[v.pointsTo]);
    return v.value ?? '?';
  };

  return (
    <div className="flex flex-col gap-3">
      <div ref={boxRef} className="relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-6 text-xs">
        {/* Stack */}
        <div>
          <div className="mb-1 flex justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wide text-slate-300">Stack</span>
            <span>high addresses ↑</span>
          </div>
          <ul className="flex flex-col gap-1.5">
            <AnimatePresence initial={false}>
              {frames.map((f, fi) => (
                <motion.li
                  key={f.fn}
                  layout
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  transition={{ duration: 0.35 }}
                  className={`rounded-lg border bg-brand-blue/70 ${fi === frames.length - 1 ? 'border-brand-yellow' : 'border-brand-sky/60'}`}
                >
                  <div className="flex items-baseline justify-between border-b border-brand-sky/40 px-2 py-1">
                    <span className="font-mono font-semibold text-slate-100">{f.call}</span>
                    <span className="text-[10px] text-slate-300">frame</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    <span>return addr + saved rbp</span>
                    <span>{hex(f.top)}</span>
                  </div>
                  {f.vars.map((v) => {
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
                        className={`flex items-center justify-between gap-2 border-t border-brand-sky/20 px-2 py-1 ${targeted ? 'bg-brand-yellow/20 ring-1 ring-inset ring-brand-yellow' : ''}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-slate-100">
                            <span className="text-sky-300">{v.type}</span> {v.name}
                          </span>
                          <span className={`block font-mono text-[10px] ${targeted ? 'text-brand-lemon' : 'text-slate-400'}`}>{hex(v.addr)}</span>
                        </span>
                        <span
                          ref={v.heap ? arrRef : undefined}
                          className={`shrink-0 rounded px-1 font-mono ${dangling ? 'bg-red-500/20 text-red-300' : ptr ? 'text-brand-yellow' : 'text-slate-100'}`}
                        >
                          {valueOf(v)}
                        </span>
                      </div>
                    );
                  })}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <motion.div layout className="mt-1 flex items-center gap-1 font-mono text-[11px] text-brand-lemon">
            <span aria-hidden>▲</span> rsp = {hex(rsp)} <span className="text-slate-400">(grows ↓)</span>
          </motion.div>
        </div>

        {/* Heap */}
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-300">Heap</div>
          <motion.div
            ref={heapRef}
            animate={{ opacity: heap === 'allocated' ? 1 : 0.4 }}
            className={`rounded-lg border p-1.5 ${heap === 'allocated' ? 'border-brand-sky bg-brand-blue/70' : 'border-dashed border-red-400/70'}`}
          >
            <div className="mb-1 font-mono text-[10px] text-sky-200">{heap === 'allocated' ? 'malloc(16)' : 'freed'}</div>
            {[1, 2, 3, 4].map((val, i) => (
              <div key={i} className="flex justify-between border-t border-brand-sky/20 py-0.5 font-mono">
                <span className="text-[10px] text-slate-400">{hex(HEAP_ADDR + 4 * i)}</span>
                <span className="text-slate-100">{heap === 'allocated' ? val : '??'}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {arrow && heap !== 'nulled' && (
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={arrow.w} height={arrow.h} aria-hidden>
            <ArrowDefs />
            <Arrow d={hCurve(arrow.x1, arrow.y1, arrow.x2, arrow.y2)} tone={heap === 'freed' ? 'red' : 'yellow'} />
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
        <button className={heap === 'allocated' ? 'btn-danger' : 'btn-secondary'} onClick={cycleHeap}>
          {heap === 'allocated' ? 'free(arr)' : heap === 'freed' ? 'arr = NULL' : 'arr = malloc(16)'}
        </button>
      </div>
      <p aria-live="polite" className="rounded-lg bg-navy px-3 py-2 text-xs leading-relaxed text-slate-200">
        {message} <span className="text-slate-400">Hover a pointer to highlight what it points to.</span>
      </p>
    </div>
  );
}
