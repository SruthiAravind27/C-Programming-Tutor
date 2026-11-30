'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { chain, edgeKey, MAX_VERTICES, type AdjNode, type GraphState } from '@/lib/adt/graph';
import { Arrow, ArrowDefs, C, hCurve, MONO, NullArrow } from './svg';

export function GraphViz({ state }: { state: GraphState }) {
  return (
    <div className="flex flex-col gap-8">
      <figure className="mx-auto w-full max-w-[320px]">
        <figcaption className="mb-2 text-sm font-semibold">The graph</figcaption>
        <GraphDrawing state={state} />
      </figure>
      <figure className="min-w-0">
        <figcaption className="mb-2 text-sm font-semibold">
          In memory: <span className="font-mono">AdjNode *adj[{MAX_VERTICES}]</span>, an array of linked lists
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
const VR = 22;
const vpos = (v: number) => {
  const a = (-90 + (360 / MAX_VERTICES) * v) * (Math.PI / 180);
  return { x: GW / 2 + 118 * Math.cos(a), y: GH / 2 + 118 * Math.sin(a) };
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
    if (!pairs.has(key)) pairs.set(key, { u, v, both: dir.has(`${v}>${u}`) });
  });
  const has = (k: string) => state.changed.includes(k);

  return (
    <svg
      viewBox={`0 0 ${GW} ${GH}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Graph with vertices ${state.exists.flatMap((e, i) => (e ? [i] : [])).join(', ')}`}
    >
      <ArrowDefs />
      {[...pairs.entries()].map(([key, { u, v, both }]) => {
        const a = vpos(u);
        const b = vpos(v);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        const d = `M ${(a.x + ux * (VR + 3)).toFixed(1)} ${(a.y + uy * (VR + 3)).toFixed(1)} L ${(b.x - ux * (VR + 4)).toFixed(1)} ${(b.y - uy * (VR + 4)).toFixed(1)}`;
        const changed = has(key);
        // Half-built (stored in only one list so far): dashed with a head showing the direction.
        return both ? (
          <Arrow key={`${key}-${changed}`} d={d} head={false} changed={changed} label={`edge ${u}–${v}`} />
        ) : (
          <Arrow key={`${key}-half`} d={d} dashed label={`half edge ${u} to ${v}`} />
        );
      })}
      <AnimatePresence>
        {state.exists.map((e, v) => {
          if (!e) return null;
          const { x, y } = vpos(v);
          const hl = has(`vertex:${v}`) || has(`slot:${v}`);
          return (
            <motion.g
              key={v}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4 }}
              style={{ originX: `${x}px`, originY: `${y}px` }}
            >
              <circle cx={x} cy={y} r={VR} fill={C.node} stroke={C.ink} strokeWidth={hl ? 3.5 : 1.5} />
              <text x={x} y={y + 7} textAnchor="middle" fontSize={19} fontWeight={700} fill={C.ink}>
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

const PAD = 12;
const TOP = 8;
const RH = 70;
const SW = 78;
const SH = 40;
const NX0 = PAD + SW + 64;
const NW = 52;
const NH = 40;
const NG = 72;

const rowY = (v: number) => TOP + v * RH;
const nodeX = (col: number) => NX0 + col * (NW + NG);

function AdjacencyList({ state }: { state: GraphState }) {
  const nodes = Object.values(state.nodes);
  const maxCols = Math.max(1, ...nodes.map((n) => n.col + 1));
  const width = Math.max(nodeX(maxCols) + 40, 520);
  const height = TOP + MAX_VERTICES * RH;
  const has = (k: string) => state.changed.includes(k);
  const risky = (id: string | null | undefined) => {
    const st = id ? state.nodes[id]?.status : undefined;
    return st === 'doomed' || st === 'freed';
  };
  const npos = (n: AdjNode) => ({ x: nodeX(n.col), y: rowY(n.owner) });

  // Labels for local variables (n, pp, victim, cur, next), shown under what they point to.
  const tags = new Map<string, string[]>();
  for (const [name, l] of Object.entries(state.locals)) {
    if (!l) continue;
    const key = l.kind === 'slot' ? `slot:${l.v}` : `node:${l.id}`;
    const label = l.kind === 'field' ? `${name} (→ next)` : l.kind === 'node' && state.nodes[l.id]?.status === 'freed' ? `${name} (dangling)` : name;
    tags.set(key, [...(tags.get(key) ?? []), label]);
  }
  const tagAt = (key: string, x: number, y: number) => {
    const t = tags.get(key);
    return t ? (
      <text x={x} y={y} fontSize={12} fontWeight={700} textAnchor="middle" fill={C.ink}>
        ↑ {t.join(', ')}
      </text>
    ) : null;
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ minWidth: width * 0.7 }}
      className="h-auto w-full"
      role="img"
      aria-label="Adjacency list: an array of linked lists"
    >
      <ArrowDefs />

      {/* adj[] slots: pointers stored in the Graph struct */}
      {state.exists.map((exists, v) => {
        const y = rowY(v);
        const head = state.adj[v];
        const headNode = head ? state.nodes[head] : undefined;
        const changed = has(`slot:${v}`);
        const mid = y + SH / 2;
        return (
          <g key={`slot-${v}`}>
            <rect
              x={PAD}
              y={y}
              width={SW}
              height={SH}
              rx={6}
              fill={C.paper}
              stroke={C.ink}
              strokeWidth={changed ? 3 : 1.5}
              strokeDasharray={exists || head ? undefined : '5 4'}
            />
            <text x={PAD + SW / 2} y={mid + 5} textAnchor="middle" fontSize={14} fontFamily={MONO} fontWeight={exists ? 700 : 400} fill={C.ink} opacity={exists || head ? 1 : 0.45}>
              adj[{v}]
            </text>
            {headNode ? (
              <Arrow
                key={`slot-${v}-${headNode.id}-${changed}`}
                d={hCurve(PAD + SW, mid, npos(headNode).x - 2, npos(headNode).y + NH / 2, headNode.col > 0 ? -34 : 0)}
                danger={risky(head)}
                changed={changed}
              />
            ) : exists ? (
              <NullArrow key={`slot-${v}-null-${changed}`} x={PAD + SW} y={mid} dx={40} dy={0} changed={changed} />
            ) : null}
            {tagAt(`slot:${v}`, PAD + SW / 2, y + SH + 18)}
          </g>
        );
      })}

      {/* next pointers between nodes */}
      {nodes.map((n) => {
        if (n.status === 'freed') return null;
        const a = npos(n);
        const changed = has(`${n.id}.next`);
        if (n.next === null) {
          // Short enough that "NULL" never reaches the next column (a fresh node can sit left of an existing one).
          return <NullArrow key={`${n.id}-null-${changed}`} x={a.x + NW} y={a.y + NH / 2} dx={26} dy={0} changed={changed} />;
        }
        if (!n.next || !state.nodes[n.next]) return null;
        const t = state.nodes[n.next];
        const b = npos(t);
        return (
          <Arrow
            key={`${n.id}-next-${changed}`}
            d={hCurve(a.x + NW, a.y + NH / 2, b.x - 2, b.y + NH / 2, t.col - n.col > 1 ? -34 : 0)}
            danger={risky(n.next)}
            changed={changed}
          />
        );
      })}

      {/* neighbour nodes */}
      <AnimatePresence>
        {nodes.map((n) => {
          const { x, y } = npos(n);
          const fresh = has(n.id);
          const dying = n.status !== 'live';
          return (
            <motion.g
              key={n.id}
              initial={{ opacity: 0, x, y: y - 16 }}
              animate={{ opacity: n.status === 'freed' ? 0.3 : 1, x, y }}
              exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.4 } }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
            >
              <rect
                width={NW}
                height={NH}
                rx={6}
                fill={C.node}
                stroke={C.ink}
                strokeWidth={fresh || dying ? 3.5 : 1.5}
                strokeDasharray={dying || n.lifted ? '7 5' : undefined}
              />
              <text x={NW / 2} y={NH / 2 + 7} textAnchor="middle" fontSize={19} fontWeight={700} fill={C.ink}>
                {n.vertex ?? '?'}
              </text>
              {tagAt(`node:${n.id}`, NW / 2, NH + 18)}
            </motion.g>
          );
        })}
      </AnimatePresence>
    </svg>
  );
}
