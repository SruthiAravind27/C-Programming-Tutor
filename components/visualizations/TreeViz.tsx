'use client';

import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Ptr, TreeNode, TreeState } from '@/lib/adt/bst';
import { Arrow, ArrowDefs, C, NullArrow, vCurve } from './svg';

const NW = 60;
const NH = 48;
/**
 * Horizontal step per in-order rank. Two nodes on the same level are always at
 * least two ranks apart (their common ancestor sits between them), so they never
 * overlap, and there is room for each leaf's two NULL arrows.
 */
const XS = 92;
const YS = 116;
/** Left margin leaves room for pointer-variable labels (root, cur, ...). */
const PAD = 120;
const TREE_TOP = 56;
/** Where left/right pointers leave a node, measured from its left edge. */
const LEFT_X = 14;
const RIGHT_X = NW - 14;

type Var = { name: string; ptr: Ptr; local: boolean };

export function TreeViz({ state }: { state: TreeState }) {
  // Remember each node's last depth so an unlinked (doomed/freed) node stays put while it fades out.
  const lastDepth = useRef<Record<string, number>>({});

  const depth: Record<string, number> = {};
  const visit = (id: Ptr, d: number) => {
    if (!id || !state.nodes[id] || id in depth) return;
    depth[id] = d;
    visit(state.nodes[id].left, d + 1);
    visit(state.nodes[id].right, d + 1);
  };
  visit(state.root, 0);

  const all = Object.values(state.nodes);
  const floating = all.filter((n) => !(n.id in depth) && n.status === 'live');
  const placed = all.filter((n) => n.id in depth || (n.status !== 'live' && n.id in lastDepth.current));
  for (const n of placed) if (!(n.id in depth)) depth[n.id] = lastDepth.current[n.id];
  Object.assign(lastDepth.current, depth);

  // x = rank by key (= in-order position for a BST); ties broken by depth.
  placed.sort((a, b) => (a.data ?? 0) - (b.data ?? 0) || depth[a.id] - depth[b.id]);

  const pos: Record<string, { x: number; y: number }> = {};
  placed.forEach((n, i) => (pos[n.id] = { x: PAD + i * XS, y: TREE_TOP + depth[n.id] * YS }));
  const floatX = PAD + Math.max(placed.length, 1) * XS + 120;
  floating.forEach((n, i) => (pos[n.id] = { x: floatX + i * (NW + 140), y: TREE_TOP }));

  const maxDepth = Math.max(0, ...placed.map((n) => depth[n.id]));
  const width = Math.max(floating.length ? floatX + NW + 60 : PAD + Math.max(placed.length - 1, 0) * XS + NW + 60, 520);
  const height = TREE_TOP + maxDepth * YS + NH + 70;

  const has = (k: string) => state.changed.includes(k);
  const isRisky = (target: string, local: boolean) => {
    const st = state.nodes[target]?.status;
    return st === 'freed' || (st === 'doomed' && !local);
  };

  // Pointer variables: root (in the Tree struct) and the running function's locals.
  const vars: Var[] = [
    { name: 'root', ptr: state.root, local: false },
    ...Object.entries(state.locals).map(([name, ptr]) => ({ name, ptr, local: true })),
  ];
  const byTarget = new Map<string, Var[]>();
  const unpointed: Var[] = [];
  for (const v of vars) {
    if (v.ptr && pos[v.ptr]) byTarget.set(v.ptr, [...(byTarget.get(v.ptr) ?? []), v]);
    else unpointed.push(v);
  }
  const varKey = (v: Var) => (v.local ? `local:${v.name}` : v.name);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ minWidth: width * 0.7 }}
      className="h-auto w-full"
      role="img"
      aria-label={`Binary search tree with ${placed.length} nodes`}
    >
      <ArrowDefs />

      {/* left / right child pointers, and NULL arrows for empty children */}
      {all.map((n) => {
        const p = pos[n.id];
        if (!p || n.status === 'freed') return null;
        return (['left', 'right'] as const).map((side) => {
          const target = n[side];
          const sx = p.x + (side === 'left' ? LEFT_X : RIGHT_X);
          const changed = has(`${n.id}.${side}`);
          if (target === null) {
            return (
              <NullArrow
                key={`${n.id}-${side}-null-${changed}`}
                x={sx}
                y={p.y + NH}
                dx={side === 'left' ? -16 : 16}
                dy={26}
                changed={changed}
              />
            );
          }
          if (!target || !pos[target]) return null;
          const q = pos[target];
          return (
            <Arrow
              key={`${n.id}-${side}-${changed}`}
              d={vCurve(sx, p.y + NH, q.x + NW / 2, q.y - 2)}
              danger={isRisky(target, false)}
              changed={changed}
              label={`${side} pointer`}
            />
          );
        });
      })}

      {/* pointer variables: a label with a short arrow into the node's left side */}
      <AnimatePresence>
        {[...byTarget.entries()].map(([target, group]) => {
          const p = pos[target];
          const changed = group.some((v) => has(varKey(v)));
          const danger = group.some((v) => isRisky(target, v.local));
          const y = p.y + NH / 2;
          const d = `M ${p.x - 40} ${y} L ${p.x - 3} ${y}`;
          return (
            <motion.g key={`vars-${target}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Arrow key={`${d}-${changed}`} d={d} changed={changed} danger={danger} />
              <text x={p.x - 46} y={y + 5} textAnchor="end" fontSize={14} fontWeight={700} fill={C.ink}>
                {group.map((v) => v.name).join(', ')}
              </text>
            </motion.g>
          );
        })}
      </AnimatePresence>

      {unpointed.length > 0 && (
        <text x={8} y={20} fontSize={13} fontWeight={700} fill={C.ink}>
          {unpointed.map((v) => `${v.name} = ${v.ptr === null ? 'NULL' : '?'}`).join('   ')}
        </text>
      )}

      <AnimatePresence>
        {all.map((n) =>
          pos[n.id] ? (
            <TreeNodeBox key={n.id} node={n} {...pos[n.id]} fresh={has(n.id) || has(`${n.id}.data`)} floating={floating.includes(n)} />
          ) : null,
        )}
      </AnimatePresence>

      {placed.length === 0 && floating.length === 0 && (
        <text x={PAD} y={TREE_TOP + 30} fill={C.ink} fontSize={15}>
          The tree is empty: root is NULL.
        </text>
      )}
    </svg>
  );
}

function TreeNodeBox({ node, x, y, fresh, floating }: { node: TreeNode; x: number; y: number; fresh: boolean; floating: boolean }) {
  const dying = node.status !== 'live';
  return (
    <motion.g
      initial={{ opacity: 0, x, y: y - 20 }}
      animate={{ opacity: node.status === 'freed' ? 0.3 : 1, x, y }}
      exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.45 } }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
    >
      <rect
        width={NW}
        height={NH}
        rx={8}
        fill={C.node}
        stroke={C.ink}
        strokeWidth={fresh || dying ? 3.5 : 1.5}
        strokeDasharray={dying || floating ? '7 5' : undefined}
      />
      <text x={NW / 2} y={NH / 2 + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.ink}>
        {node.data ?? '?'}
      </text>
    </motion.g>
  );
}
