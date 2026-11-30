'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import type { ListNode, ListState, Ptr } from '@/lib/adt/linkedList';
import { Arrow, ArrowDefs, C, Ground, hCurve, vCurve } from './svg';

const W = 172;
const H = 98;
const GAP = 70;
const PAD = 28;
const TOP = 126;
const LIFT = 140;
const ROW_DATA = 42;
const ROW_NEXT = 64;
const ROW_PREV = 87;
const PILL_H = 24;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

type Var = { name: string; ptr: Ptr; local: boolean };

const ptrText = (s: ListState, p: Ptr) => (p === undefined ? '??' : p === null ? 'NULL' : s.nodes[p] ? hex(s.nodes[p].addr) : '??');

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

  const n = state.order.length;
  const nullX = PAD + n * (W + GAP);
  const width = Math.max(nullX + (unpointed.length ? 170 : 0), 640);
  const height = TOP + LIFT + H + 70;

  const varKey = (v: Var) => (v.local ? `local:${v.name}` : v.name);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ minWidth: width * 0.7 }}
      className="h-auto w-full"
      role="img"
      aria-label={`Doubly linked list with ${n} node${n === 1 ? '' : 's'}: ${state.order.map((id) => state.nodes[id].data ?? '?').join(', ')}`}
    >
      <ArrowDefs />

      {/* next / prev arrows (drawn under the nodes) */}
      {state.order.map((id) => {
        const node = state.nodes[id];
        if (node.status === 'freed') return null;
        const p = pos(id);
        return (['next', 'prev'] as const).map((field) => {
          const target = node[field];
          const rowY = field === 'next' ? ROW_NEXT : ROW_PREV;
          if (!target || !state.nodes[target]) return null;
          const q = pos(target);
          const right = q.x > p.x;
          const x1 = right ? p.x + W : p.x;
          const x2 = right ? q.x : q.x + W;
          // Only arcs that skip over a node in the same row need to bend around it.
          const skips = p.y === q.y && Math.abs(q.x - p.x) > W + GAP;
          const bend = skips ? (field === 'next' ? -60 : 60) : 0;
          return (
            <Arrow
              key={`${id}-${field}`}
              d={hCurve(x1, p.y + rowY, x2, q.y + rowY, bend)}
              tone={isRisky(target, false) ? 'red' : field === 'next' ? 'yellow' : 'lemon'}
              dashed={field === 'prev'}
              emphasized={has(`${id}.${field}`)}
            />
          );
        });
      })}

      {/* pointer variables (head, tail, newNode, cur) */}
      <AnimatePresence>
        {[...byTarget.entries()].map(([target, group]) => {
          const p = pos(target);
          const below = state.nodes[target].lifted;
          const stackH = group.length * PILL_H;
          const gx = p.x + 10;
          const gy = below ? p.y + H + 22 : p.y - 18 - stackH;
          const tipY = below ? p.y + H + 2 : p.y - 2;
          const fromY = below ? gy : gy + stackH;
          const risky = group.some((v) => isRisky(target, v.local));
          return (
            <motion.g key={`vars-${target}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Arrow d={vCurve(p.x + W / 2, fromY, p.x + W / 2, tipY)} tone={risky ? 'red' : 'yellow'} emphasized={group.some((v) => has(varKey(v)))} />
              <motion.g initial={false} animate={{ x: gx, y: gy }} transition={{ duration: 0.5 }}>
                {group.map((v, k) => (
                  <PointerPill key={v.name} y={k * PILL_H} width={W - 20} v={v} value={ptrText(state, v.ptr)} risky={isRisky(target, v.local)} changed={has(varKey(v))} />
                ))}
              </motion.g>
            </motion.g>
          );
        })}
      </AnimatePresence>

      {/* pointer variables that are NULL or garbage */}
      {unpointed.map((v, k) => (
        <PointerPill key={`null-${v.name}`} x={nullX} y={TOP + k * (PILL_H + 6)} width={150} v={v} value={ptrText(state, v.ptr)} risky={false} changed={has(varKey(v))} />
      ))}

      {/* nodes */}
      <AnimatePresence>
        {state.order.map((id) => (
          <NodeBox key={id} node={state.nodes[id]} {...pos(id)} state={state} />
        ))}
      </AnimatePresence>

      {n === 0 && (
        <text x={PAD} y={TOP + 40} fill={C.muted} fontSize={14}>
          The list is empty: head and tail are both NULL.
        </text>
      )}
    </svg>
  );
}

function NodeBox({ node, x, y, state }: { node: ListNode; x: number; y: number; state: ListState }) {
  const has = (k: string) => state.changed.includes(k);
  const fresh = has(node.id);
  const stroke = node.status === 'live' ? (fresh ? C.yellow : C.sky) : C.red;
  const row = (label: string, value: string, rowY: number, key: string, isPtr: boolean) => {
    const changed = has(key);
    return (
      <g>
        {changed && <rect x={6} y={rowY - 13} width={W - 12} height={19} rx={4} fill={C.yellow} opacity={0.22} />}
        <text x={12} y={rowY} fontSize={12} fill={C.muted}>
          {label}
        </text>
        <text x={W - 12} y={rowY} fontSize={12.5} textAnchor="end" fontFamily={MONO} fontWeight={600} fill={value === '??' ? C.dim : isPtr && value !== 'NULL' ? C.yellow : C.text}>
          {value}
        </text>
      </g>
    );
  };

  return (
    <motion.g
      initial={{ opacity: 0, x, y: y + 30 }}
      animate={{ opacity: node.status === 'freed' ? 0.35 : 1, x, y }}
      exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.45 } }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
    >
      <rect width={W} height={H} rx={10} fill={C.blue} stroke={stroke} strokeWidth={fresh || node.status !== 'live' ? 3 : 1.5} strokeDasharray={node.status === 'freed' ? '6 4' : undefined} />
      <rect width={W} height={22} rx={10} fill={C.navy} opacity={0.45} />
      <text x={W / 2} y={15} textAnchor="middle" fontSize={11.5} fontFamily={MONO} fill={fresh ? C.yellow : C.skyLight}>
        {hex(node.addr)}
        {node.status === 'freed' ? '  (freed)' : ''}
      </text>
      {row('data', node.data === undefined ? '??' : String(node.data), ROW_DATA, `${node.id}.data`, false)}
      {row('next', ptrText(state, node.next), ROW_NEXT, `${node.id}.next`, true)}
      {row('prev', ptrText(state, node.prev), ROW_PREV, `${node.id}.prev`, true)}
      {node.next === null && (
        <g>
          <line x1={W} y1={ROW_NEXT - 4} x2={W + 14} y2={ROW_NEXT - 4} stroke={C.muted} strokeWidth={1.75} />
          <Ground x={W + 14} y={ROW_NEXT - 4} />
        </g>
      )}
      {node.prev === null && (
        <g>
          <line x1={0} y1={ROW_PREV - 4} x2={-14} y2={ROW_PREV - 4} stroke={C.muted} strokeWidth={1.75} />
          <Ground x={-14} y={ROW_PREV - 4} />
        </g>
      )}
    </motion.g>
  );
}

function PointerPill({
  x = 0,
  y,
  width,
  v,
  value,
  risky,
  changed,
}: {
  x?: number;
  y: number;
  width: number;
  v: Var;
  value: string;
  risky: boolean;
  changed: boolean;
}) {
  const color = risky ? C.red : changed ? C.yellow : v.local ? C.lemon : C.yellow;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height={PILL_H - 3} rx={6} fill={changed ? '#3B3511' : C.navy} stroke={color} strokeWidth={changed || risky ? 2 : 1} />
      <text x={8} y={15} fontSize={12} fontFamily={MONO} fill={C.text}>
        {v.name}
      </text>
      <text x={width - 8} y={15} fontSize={12} fontFamily={MONO} textAnchor="end" fill={value === 'NULL' || value === '??' ? C.muted : color}>
        {value}
      </text>
    </g>
  );
}
