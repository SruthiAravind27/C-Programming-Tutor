'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { chain, edgeKey, MAX_VERTICES, slotAddr, type AdjNode, type GraphState, type Loc } from '@/lib/adt/graph';
import { Arrow, ArrowDefs, C, Ground, hCurve } from './svg';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function GraphViz({ state }: { state: GraphState }) {
  return (
    <div className="flex flex-col gap-4">
      <figure className="mx-auto w-full max-w-[300px]">
        <figcaption className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-300">The graph</figcaption>
        <GraphDrawing state={state} />
      </figure>
      <figure className="min-w-0">
        <figcaption className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-300">
          What’s in memory: <span className="font-mono normal-case text-sky-300">AdjNode *adj[{MAX_VERTICES}]</span>
        </figcaption>
        <div className="overflow-x-auto">
          <AdjacencyList state={state} />
        </div>
      </figure>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Conceptual drawing

const GW = 320;
const GH = 300;
const vpos = (v: number) => {
  const a = (-90 + (360 / MAX_VERTICES) * v) * (Math.PI / 180);
  return { x: GW / 2 + 112 * Math.cos(a), y: GH / 2 + 112 * Math.sin(a) };
};

function GraphDrawing({ state }: { state: GraphState }) {
  // Directed half-edges currently reachable in memory.
  const dir = new Set<string>();
  state.exists.forEach((_, u) =>
    chain(state, u).forEach((id) => {
      const n = state.nodes[id];
      if (n.status !== 'freed' && n.vertex !== undefined) dir.add(`${u}>${n.vertex}`);
    }),
  );
  const pairs = new Map<string, { u: number; v: number; both: boolean }>();
  dir.forEach((k) => {
    const [u, v] = k.split('>').map(Number);
    const key = edgeKey(u, v);
    const existing = pairs.get(key);
    pairs.set(key, existing ? { ...existing, both: true } : { u, v, both: dir.has(`${v}>${u}`) });
  });
  const has = (k: string) => state.changed.includes(k);

  return (
    <svg viewBox={`0 0 ${GW} ${GH}`} className="mx-auto h-auto w-full max-w-[360px]" role="img" aria-label={`Graph with vertices ${state.exists.flatMap((e, i) => (e ? [i] : [])).join(', ')}`}>
      <ArrowDefs />
      {[...pairs.entries()].map(([key, { u, v, both }]) => {
        const a = vpos(u);
        const b = vpos(v);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        const d = `M ${(a.x + ux * 24).toFixed(1)} ${(a.y + uy * 24).toFixed(1)} L ${(b.x - ux * 26).toFixed(1)} ${(b.y - uy * 26).toFixed(1)}`;
        if (!both) return <Arrow key={key} d={d} tone="yellow" dashed emphasized />;
        return (
          <motion.path
            key={key}
            d={d}
            stroke={has(key) ? C.yellow : C.skyLight}
            strokeWidth={has(key) ? 4 : 2.5}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        );
      })}
      <AnimatePresence>
        {state.exists.map((e, v) => {
          if (!e) return null;
          const { x, y } = vpos(v);
          const hl = has(`vertex:${v}`) || has(`slot:${v}`);
          return (
            <motion.g key={v} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} style={{ originX: `${x}px`, originY: `${y}px` }}>
              <circle cx={x} cy={y} r={22} fill={C.blue} stroke={hl ? C.yellow : C.sky} strokeWidth={hl ? 3.5 : 2} />
              <text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill={C.text}>
                {v}
              </text>
            </motion.g>
          );
        })}
      </AnimatePresence>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Adjacency list in memory

const PAD = 14;
const LOCALS_H = 34;
const RH = 80;
const SW = 148;
const SH = 44;
const NX0 = PAD + SW + 48;
const NW = 112;
const NH = 44;
const NG = 40;
const VCELL = 36;

const rowY = (v: number) => LOCALS_H + v * RH;
const nodeX = (col: number) => NX0 + col * (NW + NG);

function locText(s: GraphState, l: Loc): string {
  if (!l) return 'NULL';
  if (l.kind === 'slot') return hex(slotAddr(l.v));
  const n = s.nodes[l.id];
  if (!n) return '??';
  return hex(l.kind === 'field' ? n.addr + 8 : n.addr);
}

function AdjacencyList({ state }: { state: GraphState }) {
  const nodes = Object.values(state.nodes);
  const maxCols = Math.max(1, ...nodes.map((n) => n.col + 1));
  const width = Math.max(NX0 + maxCols * (NW + NG) + 20, 560);
  const height = LOCALS_H + MAX_VERTICES * RH;
  const has = (k: string) => state.changed.includes(k);
  const risky = (id: string | null | undefined) => {
    const st = id ? state.nodes[id]?.status : undefined;
    return st === 'doomed' || st === 'freed';
  };
  const npos = (n: AdjNode) => ({ x: nodeX(n.col), y: rowY(n.owner) + 16 });

  // Tags for local variables, grouped by where they point.
  const tags = new Map<string, { names: string[]; red: boolean }>();
  for (const [name, l] of Object.entries(state.locals)) {
    if (!l) continue;
    const key = l.kind === 'slot' ? `slot:${l.v}` : `${l.kind}:${l.id}`;
    const red = l.kind !== 'slot' && state.nodes[l.id]?.status === 'freed';
    const t = tags.get(key) ?? { names: [], red: false };
    tags.set(key, { names: [...t.names, name], red: t.red || red });
  }
  const tagAt = (key: string, x: number, y: number) => {
    const t = tags.get(key);
    if (!t) return null;
    return (
      <text x={x} y={y} fontSize={11} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={t.red ? C.red : C.lemon}>
        ▲ {t.names.join(', ')}
      </text>
    );
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: width * 0.7 }} className="h-auto w-full" role="img" aria-label="Adjacency list: an array of linked lists">
      <ArrowDefs />

      {/* locals strip */}
      <text x={PAD} y={20} fontSize={11} fill={C.muted}>
        locals:
      </text>
      {Object.entries(state.locals).map(([name, l], i) => {
        const v = locText(state, l);
        const red = l && l.kind !== 'slot' && state.nodes[l.id]?.status === 'freed';
        const changed = has(`local:${name}`);
        return (
          <g key={name} transform={`translate(${PAD + 52 + i * 150} 4)`}>
            <rect width={140} height={23} rx={6} fill={changed ? '#3B3511' : C.navy} stroke={red ? C.red : C.lemon} strokeWidth={changed || red ? 2 : 1} />
            <text x={8} y={16} fontSize={12} fontFamily={MONO} fill={C.text}>
              {name}
            </text>
            <text x={132} y={16} fontSize={12} fontFamily={MONO} textAnchor="end" fill={red ? C.red : v === 'NULL' ? C.muted : C.lemon}>
              {v}
            </text>
          </g>
        );
      })}

      {/* adj[] slots */}
      {state.exists.map((exists, v) => {
        const y = rowY(v) + 16;
        const head = state.adj[v];
        const changed = has(`slot:${v}`);
        const headNode = head ? state.nodes[head] : undefined;
        const red = risky(head);
        return (
          <g key={`slot-${v}`} opacity={exists || changed ? 1 : 0.35}>
            <text x={PAD + 4} y={y - 4} fontSize={10} fontFamily={MONO} fill={C.muted}>
              {hex(slotAddr(v))}
            </text>
            <rect x={PAD} y={y} width={SW} height={SH} rx={8} fill={exists ? C.blue : C.navy} stroke={changed ? C.yellow : C.sky} strokeWidth={changed ? 3 : 1.5} />
            <line x1={PAD + 58} y1={y} x2={PAD + 58} y2={y + SH} stroke={C.sky} strokeOpacity={0.5} />
            <text x={PAD + 29} y={y + 27} textAnchor="middle" fontSize={12.5} fontFamily={MONO} fill={C.text}>
              adj[{v}]
            </text>
            <text x={PAD + 58 + (SW - 58) / 2} y={y + 27} textAnchor="middle" fontSize={12} fontFamily={MONO} fontWeight={600} fill={!exists ? C.dim : red ? C.red : head ? C.yellow : C.muted}>
              {!exists && !head ? 'unused' : headNode ? hex(headNode.addr) : 'NULL'}
            </text>
            {exists && !head && <Ground x={PAD + SW + 12} y={y + SH / 2} />}
            {exists && !head && <line x1={PAD + SW} y1={y + SH / 2} x2={PAD + SW + 12} y2={y + SH / 2} stroke={C.muted} strokeWidth={1.75} />}
            {headNode && (
              <Arrow
                d={hCurve(PAD + SW, y + SH / 2, npos(headNode).x - 2, npos(headNode).y + NH / 2, headNode.col > 0 ? -34 : 0)}
                tone={red ? 'red' : 'yellow'}
                emphasized={changed}
              />
            )}
            {tagAt(`slot:${v}`, PAD + SW / 2, y + SH + 14)}
          </g>
        );
      })}

      {/* next pointers between nodes */}
      {nodes.map((n) => {
        if (n.status === 'freed' || !n.next || !state.nodes[n.next]) return null;
        const t = state.nodes[n.next];
        const a = npos(n);
        const b = npos(t);
        return (
          <Arrow
            key={`${n.id}-next`}
            d={hCurve(a.x + NW, a.y + NH / 2, b.x - 2, b.y + NH / 2, t.col - n.col > 1 ? -34 : 0)}
            tone={risky(n.next) ? 'red' : 'yellow'}
            emphasized={has(`${n.id}.next`)}
          />
        );
      })}

      {/* nodes */}
      <AnimatePresence>
        {nodes.map((n) => {
          const { x, y } = npos(n);
          const fresh = has(n.id);
          const stroke = n.status === 'live' ? (fresh ? C.yellow : C.sky) : C.red;
          const nextText = n.next === undefined ? '??' : n.next === null ? 'NULL' : state.nodes[n.next] ? hex(state.nodes[n.next].addr) : '??';
          return (
            <motion.g
              key={n.id}
              initial={{ opacity: 0, x, y: y - 16 }}
              animate={{ opacity: n.status === 'freed' ? 0.35 : 1, x, y }}
              exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.4 } }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
            >
              <text x={4} y={-4} fontSize={10} fontFamily={MONO} fill={fresh ? C.yellow : C.muted}>
                {hex(n.addr)}
                {n.status === 'freed' ? ' (freed)' : ''}
              </text>
              <rect width={NW} height={NH} rx={8} fill={C.blue} stroke={stroke} strokeWidth={fresh || n.status !== 'live' ? 3 : 1.5} strokeDasharray={n.status === 'freed' || n.lifted ? '6 4' : undefined} />
              <line x1={VCELL} y1={0} x2={VCELL} y2={NH} stroke={C.sky} strokeOpacity={0.5} />
              <text x={VCELL / 2} y={28} textAnchor="middle" fontSize={16} fontWeight={700} fill={C.text}>
                {n.vertex ?? '?'}
              </text>
              {has(`${n.id}.next`) && <rect x={VCELL + 3} y={6} width={NW - VCELL - 6} height={NH - 12} rx={4} fill={C.yellow} opacity={0.22} />}
              <text x={VCELL + (NW - VCELL) / 2} y={27} textAnchor="middle" fontSize={11.5} fontFamily={MONO} fontWeight={600} fill={nextText === 'NULL' || nextText === '??' ? C.muted : C.yellow}>
                {nextText}
              </text>
              {n.next === null && n.status !== 'freed' && (
                <>
                  <line x1={NW} y1={NH / 2} x2={NW + 12} y2={NH / 2} stroke={C.muted} strokeWidth={1.75} />
                  <Ground x={NW + 12} y={NH / 2} />
                </>
              )}
              {tagAt(`node:${n.id}`, NW / 2, NH + 14)}
              {tagAt(`field:${n.id}`, VCELL + (NW - VCELL) / 2, NH + 14)}
            </motion.g>
          );
        })}
      </AnimatePresence>
    </svg>
  );
}
