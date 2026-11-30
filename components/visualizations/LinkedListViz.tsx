'use client';

import { AnimatePresence, motion } from 'framer-motion';
import type { ListNode, ListState, Ptr } from '@/lib/adt/linkedList';
import { Arrow, ArrowDefs, C, hCurve, NullArrow } from './svg';

const W = 96;
const H = 64;
const GAP = 120;
const PAD = 110;
const TOP = 100;
const LIFT = 140;
/** next arrows leave from the upper part of a node, prev arrows from the lower part. */
const ROW_NEXT = 20;
const ROW_PREV = 46;

type Var = { name: string; ptr: Ptr; local: boolean };

export function LinkedListViz({ state }: { state: ListState }) {
  const pos = (id: string) => {
    const i = state.order.indexOf(id);
    return { x: PAD + i * (W + GAP), y: TOP + (state.nodes[id].lifted ? LIFT : 0) };
  };
  const has = (k: string) => state.changed.includes(k);
  const isRisky = (target: string, local: boolean) => {
    const st = state.nodes[target]?.status;
    return st === 'freed' || (st === 'doomed' && !local);
  };

  // Group pointer variables by the node they point to.
  const vars: Var[] = [
    { name: 'head', ptr: state.head, local: false },
    { name: 'tail', ptr: state.tail, local: false },
    ...Object.entries(state.locals).map(([name, ptr]) => ({ name, ptr, local: true })),
  ];
  const byTarget = new Map<string, Var[]>();
  const unpointed: Var[] = [];
  for (const v of vars) {
    if (v.ptr && state.nodes[v.ptr]) byTarget.set(v.ptr, [...(byTarget.get(v.ptr) ?? []), v]);
    else unpointed.push(v);
  }
  const varKey = (v: Var) => (v.local ? `local:${v.name}` : v.name);

  const n = state.order.length;
  const endX = PAD + Math.max(n, 1) * (W + GAP) - GAP + 100;
  const width = Math.max(endX + (unpointed.length ? 150 : 0), 600);
  const height = TOP + LIFT + H + 80;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ minWidth: width * 0.7 }}
      className="h-auto w-full"
      role="img"
      aria-label={`Doubly linked list with ${n} node${n === 1 ? '' : 's'}: ${state.order.map((id) => state.nodes[id].data ?? '?').join(', ')}`}
    >
      <ArrowDefs />

      {/* next / prev pointers */}
      {state.order.map((id) => {
        const node = state.nodes[id];
        if (node.status === 'freed') return null;
        const p = pos(id);
        return (['next', 'prev'] as const).map((field) => {
          const target = node[field];
          const rowY = field === 'next' ? ROW_NEXT : ROW_PREV;
          const changed = has(`${id}.${field}`);
          if (target === null) {
            return field === 'next' ? (
              <NullArrow key={`${id}-${field}-null-${changed}`} x={p.x + W} y={p.y + rowY} dx={44} dy={0} changed={changed} />
            ) : (
              <NullArrow key={`${id}-${field}-null-${changed}`} x={p.x} y={p.y + rowY} dx={-44} dy={0} changed={changed} />
            );
          }
          if (!target || !state.nodes[target]) return null; // uninitialised: no arrow yet
          const q = pos(target);
          const right = q.x > p.x;
          const x1 = right ? p.x + W : p.x;
          const x2 = right ? q.x : q.x + W;
          // Only arcs that skip over a node in the same row bend around it.
          const skips = p.y === q.y && Math.abs(q.x - p.x) > W + GAP;
          const bend = skips ? (field === 'next' ? -70 : 70) : 0;
          return (
            <Arrow
              key={`${id}-${field}-${changed}`}
              d={hCurve(x1, p.y + rowY, x2 - (right ? 2 : -2), q.y + rowY, bend)}
              danger={isRisky(target, false)}
              changed={changed}
              label={`${field} pointer`}
            />
          );
        });
      })}

      {/* pointer variables (head, tail, newNode, cur) */}
      <AnimatePresence>
        {[...byTarget.entries()].map(([target, group]) => {
          const p = pos(target);
          const below = state.nodes[target].lifted;
          const changed = group.some((v) => has(varKey(v)));
          const danger = group.some((v) => isRisky(target, v.local));
          const cx = p.x + W / 2;
          const d = below ? `M ${cx} ${p.y + H + 42} L ${cx} ${p.y + H + 4}` : `M ${cx} ${p.y - 42} L ${cx} ${p.y - 4}`;
          return (
            <motion.g key={`vars-${target}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Arrow key={`${d}-${changed}`} d={d} changed={changed} danger={danger} />
              <motion.text
                initial={false}
                animate={{ x: cx, y: below ? p.y + H + 60 : p.y - 50 }}
                transition={{ duration: 0.5 }}
                textAnchor="middle"
                fontSize={15}
                fontWeight={700}
                fill={C.ink}
              >
                {group.map((v) => v.name).join(', ')}
              </motion.text>
            </motion.g>
          );
        })}
      </AnimatePresence>

      {/* pointer variables that are NULL (or not yet set) */}
      {unpointed.map((v, k) => (
        <text key={`null-${v.name}`} x={endX} y={TOP + 16 + k * 22} fontSize={14} fontWeight={700} fill={C.ink}>
          {v.name} = {v.ptr === null ? 'NULL' : '?'}
        </text>
      ))}

      {/* nodes */}
      <AnimatePresence>
        {state.order.map((id) => (
          <NodeBox key={id} node={state.nodes[id]} {...pos(id)} fresh={has(id) || has(`${id}.data`)} />
        ))}
      </AnimatePresence>

      {n === 0 && (
        <text x={PAD} y={TOP + 40} fill={C.ink} fontSize={15}>
          The list is empty: head and tail are both NULL.
        </text>
      )}
    </svg>
  );
}

function NodeBox({ node, x, y, fresh }: { node: ListNode; x: number; y: number; fresh: boolean }) {
  const dying = node.status !== 'live';
  return (
    <motion.g
      initial={{ opacity: 0, x, y: y + 30 }}
      animate={{ opacity: node.status === 'freed' ? 0.3 : 1, x, y }}
      exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.45 } }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
    >
      <rect
        width={W}
        height={H}
        rx={8}
        fill={C.node}
        stroke={C.ink}
        strokeWidth={fresh || dying ? 3.5 : 1.5}
        strokeDasharray={dying ? '7 5' : undefined}
      />
      <text x={W / 2} y={H / 2 + 8} textAnchor="middle" fontSize={24} fontWeight={700} fill={C.ink}>
        {node.data ?? '?'}
      </text>
    </motion.g>
  );
}
