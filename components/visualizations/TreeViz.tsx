'use client';

import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import type { Ptr, TreeNode, TreeState } from '@/lib/adt/bst';
import { Arrow, ArrowDefs, C, Ground, vCurve } from './svg';

const NW = 124;
const NH = 80;
/**
 * Horizontal step per in-order rank. Two nodes on the same level are always at
 * least two ranks apart (their common ancestor sits between them), so a step of
 * just over NW / 2 never makes same-level nodes overlap.
 */
const XS = 74;
const YS = 120;
const PAD = 24;
const VAR_Y = 12;
const VAR_W = 104;
const VAR_H = 44;
const VAR_GAP = 8;
const FLOAT_Y = 72;
const TREE_TOP = 176;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

const ptrText = (s: TreeState, p: Ptr) => (p === undefined ? '??' : p === null ? 'NULL' : s.nodes[p] ? hex(s.nodes[p].addr) : '??');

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
  const vars: { name: string; ptr: Ptr; local: boolean }[] = [
    { name: 'root', ptr: state.root, local: false },
    ...Object.entries(state.locals).map(([name, ptr]) => ({ name, ptr, local: true })),
  ];
  const varsWidth = PAD + vars.length * (VAR_W + VAR_GAP);
  const treeWidth = PAD * 2 + Math.max(placed.length - 1, 0) * XS + NW;
  const width = Math.max(treeWidth, varsWidth + NW + PAD + 20, 640);
  const maxDepth = Math.max(0, ...placed.map((n) => depth[n.id]));
  const height = TREE_TOP + maxDepth * YS + NH + 40;

  const pos: Record<string, { x: number; y: number }> = {};
  placed.forEach((n, i) => (pos[n.id] = { x: PAD + i * XS, y: TREE_TOP + depth[n.id] * YS }));
  floating.forEach((n, i) => (pos[n.id] = { x: width - PAD - NW - i * (NW + 16), y: FLOAT_Y }));

  const has = (k: string) => state.changed.includes(k);
  const isRisky = (target: string, local: boolean) => {
    const st = state.nodes[target]?.status;
    return st === 'freed' || (st === 'doomed' && !local);
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ minWidth: width * 0.7 }}
      className="h-auto w-full"
      role="img"
      aria-label={`Binary search tree with ${placed.length} nodes`}
    >
      <ArrowDefs />

      {/* left / right child pointers */}
      {all.map((n) => {
        const p = pos[n.id];
        if (!p || n.status === 'freed') return null;
        return (['left', 'right'] as const).map((side) => {
          const target = n[side];
          if (!target || !pos[target]) return null;
          const q = pos[target];
          const sx = p.x + (side === 'left' ? NW / 4 : (3 * NW) / 4);
          return (
            <Arrow
              key={`${n.id}-${side}`}
              d={vCurve(sx, p.y + NH, q.x + NW / 2, q.y - 2)}
              tone={isRisky(target, false) ? 'red' : 'yellow'}
              emphasized={has(`${n.id}.${side}`)}
            />
          );
        });
      })}

      {/* variables: root (in the Tree struct) and the function's locals */}
      <text x={PAD} y={VAR_Y - 2} fontSize={10} fill={C.muted}>
        pointer variables
      </text>
      {vars.map((v, i) => {
        const x = PAD + i * (VAR_W + VAR_GAP);
        const key = v.local ? `local:${v.name}` : v.name;
        const target = v.ptr && pos[v.ptr] ? v.ptr : null;
        const risky = target ? isRisky(target, v.local) : false;
        const changed = has(key);
        const color = risky ? C.red : v.local ? C.lemon : C.yellow;
        const value = ptrText(state, v.ptr);
        let d: string | null = null;
        if (target) {
          const q = pos[target];
          d = q.y > VAR_Y + VAR_H + 10
            ? vCurve(x + VAR_W / 2, VAR_Y + VAR_H, q.x + NW / 2, q.y - 2)
            : `M ${x + VAR_W} ${VAR_Y + VAR_H / 2} C ${x + VAR_W + 60} ${VAR_Y + VAR_H / 2}, ${q.x - 60} ${q.y + NH / 2}, ${q.x - 2} ${q.y + NH / 2}`;
        }
        return (
          <g key={v.name}>
            {d && <Arrow d={d} tone={risky ? 'red' : 'yellow'} dashed={v.local} emphasized={changed} />}
            <rect x={x} y={VAR_Y} width={VAR_W} height={VAR_H} rx={8} fill={changed ? '#3B3511' : C.navy} stroke={color} strokeWidth={changed || risky ? 2 : 1} />
            <text x={x + VAR_W / 2} y={VAR_Y + 17} fontSize={12} textAnchor="middle" fontFamily={MONO} fill={C.text}>
              {v.name}
            </text>
            <text x={x + VAR_W / 2} y={VAR_Y + 35} fontSize={12} textAnchor="middle" fontFamily={MONO} fontWeight={600} fill={value === 'NULL' || value === '??' ? C.muted : color}>
              {value}
            </text>
          </g>
        );
      })}

      <AnimatePresence>
        {all.map((n) =>
          pos[n.id] ? <TreeNodeBox key={n.id} node={n} {...pos[n.id]} state={state} floating={floating.includes(n)} /> : null,
        )}
      </AnimatePresence>

      {placed.length === 0 && floating.length === 0 && (
        <text x={PAD} y={TREE_TOP + 30} fill={C.muted} fontSize={14}>
          The tree is empty: root is NULL.
        </text>
      )}
    </svg>
  );
}

function TreeNodeBox({ node, x, y, state, floating }: { node: TreeNode; x: number; y: number; state: TreeState; floating: boolean }) {
  const has = (k: string) => state.changed.includes(k);
  const fresh = has(node.id);
  const stroke = node.status === 'live' ? (fresh ? C.yellow : C.sky) : C.red;

  const cell = (side: 'left' | 'right') => {
    const cx = side === 'left' ? 0 : NW / 2;
    const v = ptrText(state, node[side]);
    const changed = has(`${node.id}.${side}`);
    return (
      <g key={side}>
        {changed && <rect x={cx + 3} y={48} width={NW / 2 - 6} height={29} rx={4} fill={C.yellow} opacity={0.22} />}
        <text x={cx + NW / 4} y={59} textAnchor="middle" fontSize={10} fill={C.muted}>
          {side}
        </text>
        <text x={cx + NW / 4} y={73} textAnchor="middle" fontSize={10.5} fontFamily={MONO} fontWeight={600} fill={v === 'NULL' || v === '??' ? C.muted : C.yellow}>
          {v}
        </text>
        {node[side] === null && node.status !== 'freed' && <Ground x={cx + NW / 4} y={NH + 1} />}
      </g>
    );
  };

  return (
    <motion.g
      initial={{ opacity: 0, x, y: y - 20 }}
      animate={{ opacity: node.status === 'freed' ? 0.35 : 1, x, y }}
      exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.45 } }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
    >
      <rect width={NW} height={NH} rx={10} fill={C.blue} stroke={stroke} strokeWidth={fresh || node.status !== 'live' ? 3 : 1.5} strokeDasharray={node.status === 'freed' || floating ? '6 4' : undefined} />
      <rect width={NW} height={20} rx={10} fill={C.navy} opacity={0.45} />
      <text x={NW / 2} y={14} textAnchor="middle" fontSize={11} fontFamily={MONO} fill={fresh ? C.yellow : C.skyLight}>
        {hex(node.addr)}
        {node.status === 'freed' ? ' (freed)' : ''}
      </text>
      {has(`${node.id}.data`) && <rect x={NW / 2 - 26} y={23} width={52} height={22} rx={4} fill={C.yellow} opacity={0.22} />}
      <text x={NW / 2} y={40} textAnchor="middle" fontSize={17} fontWeight={700} fill={node.data === undefined ? C.dim : C.text}>
        {node.data ?? '??'}
      </text>
      <line x1={0} y1={47} x2={NW} y2={47} stroke={C.sky} strokeOpacity={0.5} />
      <line x1={NW / 2} y1={47} x2={NW / 2} y2={NH} stroke={C.sky} strokeOpacity={0.5} />
      {cell('left')}
      {cell('right')}
    </motion.g>
  );
}
