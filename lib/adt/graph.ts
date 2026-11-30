import { createHeap, heapAlloc, heapFree, hex, type Heap } from '../addresses';
import { Tracer, unwrap, type Operation, type OpResult } from '../trace';
import type { SnippetId } from '../snippets/data';
import type { Ptr, Status } from './linkedList';

export const MAX_VERTICES = 8;
export const ADJ_NODE_SIZE = 16;
/** g is calloc'd at 0x55b290; bool exists[8] takes 8 bytes, so adj[] starts at +0x10. */
export const ADJ_ARRAY_ADDR = 0x55b2a0;
export const slotAddr = (v: number) => ADJ_ARRAY_ADDR + 8 * v;

/** Where a local pointer variable points: a slot of adj[], a node, or a node's next field. */
export type Loc = { kind: 'slot'; v: number } | { kind: 'node'; id: string } | { kind: 'field'; id: string } | null;

export interface AdjNode {
  id: string;
  addr: number;
  vertex: number | undefined;
  next: Ptr;
  status: Status;
  /** Which vertex's list this node belongs to (its display row). */
  owner: number;
  /** Display column within the row. */
  col: number;
  lifted: boolean;
}

export interface GraphState {
  exists: boolean[];
  /** adj[v]: node id of the list head, or null. May point at a freed node (dangling). */
  adj: (string | null)[];
  nodes: Record<string, AdjNode>;
  locals: Record<string, Loc>;
  changed: string[];
  heap: Heap;
  seq: number;
}

export const emptyGraph = (): GraphState => ({
  exists: Array(MAX_VERTICES).fill(false),
  adj: Array(MAX_VERTICES).fill(null),
  nodes: {},
  locals: {},
  changed: [],
  heap: createHeap(0x55b3e0),
  seq: 0,
});

export function initialGraph(): GraphState {
  let s = emptyGraph();
  for (let i = 0; i < 4; i++) s = unwrap(addVertex(s));
  for (const [u, v] of [[0, 1], [0, 2], [1, 2], [2, 3]]) s = unwrap(addEdge(s, u, v));
  return s;
}

// ---------------------------------------------------------------------------
// queries (also used by the renderer)

/** Node ids reachable from adj[u], in list order. */
export function chain(s: GraphState, u: number): string[] {
  const out: string[] = [];
  let cur: Ptr = s.adj[u];
  while (cur && s.nodes[cur] && !out.includes(cur)) {
    out.push(cur);
    cur = s.nodes[cur].next;
  }
  return out;
}

export const neighbours = (s: GraphState, u: number): number[] =>
  chain(s, u)
    .map((id) => s.nodes[id])
    .filter((n) => n.status !== 'freed')
    .map((n) => n.vertex!)
    .filter((v) => v !== undefined);

export const hasEdge = (s: GraphState, u: number, v: number) => neighbours(s, u).includes(v);

export const edgeKey = (u: number, v: number) => `edge:${Math.min(u, v)}-${Math.max(u, v)}`;

export const liveVertices = (s: GraphState) => s.exists.flatMap((e, i) => (e ? [i] : []));

// ---------------------------------------------------------------------------
// helpers

function begin(s0: GraphState): Tracer<GraphState> {
  const s = structuredClone(s0);
  s.locals = {};
  s.changed = [];
  return new Tracer(s);
}

function relayout(s: GraphState, row: number) {
  chain(s, row).forEach((id, i) => (s.nodes[id].col = i));
}

/** Drop freed nodes from the picture and re-pack the affected rows. */
function purgeFreed(s: GraphState) {
  const rows = new Set<number>();
  for (const n of Object.values(s.nodes)) {
    if (n.status === 'freed') {
      rows.add(n.owner);
      delete s.nodes[n.id];
    }
  }
  rows.forEach((r) => relayout(s, r));
}

function finish(t: Tracer<GraphState>, op: SnippetId, title: string): Operation<GraphState> {
  const final = structuredClone(t.s);
  purgeFreed(final);
  for (const n of Object.values(final.nodes)) {
    n.status = 'live';
    n.lifted = false;
  }
  final.locals = {};
  final.changed = [];
  return { op, title, steps: t.steps, final };
}

const nodeLoc = (id: string | null | undefined): Loc => (id ? { kind: 'node', id } : null);

// ---------------------------------------------------------------------------
// operations

export function addVertex(s0: GraphState): OpResult<GraphState> {
  const v = s0.exists.indexOf(false);
  if (v < 0) return { error: `The graph is full (MAX_VERTICES = ${MAX_VERTICES}).` };
  const t = begin(s0);
  const s = t.s;
  t.step(
    'scan',
    `Scan exists[] for an unused slot. exists[${v}] is false, so vertex ${v} gets slot ${v}. g->adj[${v}] lives at ${hex(slotAddr(v))}, inside the Graph struct.`,
    [`slot:${v}`],
  );
  s.exists[v] = true;
  t.step('mark', `g->exists[${v}] = true: vertex ${v} now exists and appears in the drawing.`, [`vertex:${v}`]);
  s.adj[v] = null;
  t.step(
    'null',
    `g->adj[${v}] = NULL: vertex ${v} starts with an empty neighbour list. No malloc yet; heap memory is only needed once it gets an edge.`,
    [`slot:${v}`],
  );
  return finish(t, 'graph-add-vertex', `addVertex(g) → ${v}`);
}

export function addEdge(s0: GraphState, u: number, v: number): OpResult<GraphState> {
  if (!s0.exists[u] || !s0.exists[v]) return { error: 'Both vertices must exist.' };
  if (u === v) return { error: 'Self-loops are not supported in this demo. Pick two different vertices.' };
  if (hasEdge(s0, u, v)) return { error: `Edge ${u}–${v} already exists.` };

  const t = begin(s0);
  const s = t.s;

  const half = (from: number, to: number, marks: [string, string, string], first: boolean) => {
    const { addr, reused } = heapAlloc(s.heap, ADJ_NODE_SIZE);
    const id = `a${++s.seq}`;
    for (const n of Object.values(s.nodes)) if (n.owner === from) n.col += 1;
    s.nodes[id] = { id, addr, vertex: to, next: null, status: 'live', owner: from, col: 0, lifted: true };
    s.locals.n = nodeLoc(id);
    t.step(
      [marks[0], 'helper'],
      `${first ? '' : 'Now the mirror direction. '}newAdjNode(${to}) mallocs ${ADJ_NODE_SIZE} bytes at ${hex(addr)}${reused ? ' (a reused chunk)' : ''}, ` +
        `sets vertex = ${to} and next = NULL, and returns the address into n.`,
      [id, 'local:n'],
    );

    const oldHead = s.adj[from];
    s.nodes[id].next = oldHead;
    t.step(
      marks[1],
      oldHead
        ? `n->next = g->adj[${from}]: the new node points at ${hex(s.nodes[oldHead].addr)}, the current first neighbour of ${from}. Nothing points to n yet.`
        : `g->adj[${from}] is NULL (vertex ${from} has no neighbours yet), so n->next stays NULL.`,
      [`${id}.next`],
    );

    s.adj[from] = id;
    s.nodes[id].lifted = false;
    t.step(
      marks[2],
      `g->adj[${from}] = n: the slot at ${hex(slotAddr(from))} now holds ${hex(addr)}. ${from}'s list now includes ${to}.`,
      [`slot:${from}`, edgeKey(u, v)],
    );
  };

  half(u, v, ['mallocV', 'linkV', 'headU'], true);
  half(v, u, ['mallocU', 'linkU', 'headV'], false);
  t.s.locals = {};
  t.step('headV', `Done. Undirected edge ${u}–${v} is stored twice: once in each list. Two mallocs, ${2 * ADJ_NODE_SIZE} bytes of payload.`, [edgeKey(u, v)]);
  return finish(t, 'graph-add-edge', `addEdge(g, ${u}, ${v})`);
}

/** Step-by-step trace of removeFromList(&g->adj[row], target). */
function traceRemoveFromList(t: Tracer<GraphState>, row: number, target: number, callMark: string) {
  const s = t.s;
  purgeFreed(s);
  let pp: Loc = { kind: 'slot', v: row };
  s.locals = { pp };
  t.step(
    callMark,
    `removeFromList(&g->adj[${row}], ${target}): pp = &g->adj[${row}] = ${hex(slotAddr(row))}. ` +
      'pp does not point to a node; it points to the pointer that leads to one (a pointer to a pointer).',
    ['local:pp'],
  );

  let cur = s.adj[row];
  while (cur && s.nodes[cur].vertex !== target) {
    const n = s.nodes[cur];
    pp = { kind: 'field', id: cur };
    s.locals.pp = pp;
    t.step(
      ['scan', 'advance'],
      `(*pp)->vertex is ${n.vertex}, not ${target}, so pp = &(*pp)->next. pp now holds ${hex(n.addr + 8)}: the address of that node's next field (8 bytes in).`,
      ['local:pp'],
    );
    cur = n.next ?? null;
  }
  if (!cur) return;

  const victim = s.nodes[cur];
  s.locals.victim = nodeLoc(cur);
  t.step('victim', `(*pp)->vertex == ${target}: found it. victim = *pp = ${hex(victim.addr)}.`, ['local:victim', cur]);

  const ppName = pp.kind === 'slot' ? `g->adj[${row}]` : `the next field at ${hex(s.nodes[pp.id].addr + 8)}`;
  victim.status = 'doomed';
  t.step('free', `What if we freed victim now? ${ppName} would still hold ${hex(victim.addr)}, a dangling pointer (red). So we unlink first.`);

  const next = victim.next ?? null;
  if (pp.kind === 'slot') s.adj[row] = next;
  else if (pp.kind === 'field') s.nodes[pp.id].next = next;
  t.step(
    'unlink',
    `*pp = victim->next: ${ppName} now holds ${next ? hex(s.nodes[next].addr) : 'NULL'}, skipping the victim. ` +
      'Because pp points at the pointer itself, this one line works for the first node and for middle nodes alike.',
    [pp.kind === 'slot' ? `slot:${row}` : `${pp.id}.next`],
  );

  victim.status = 'freed';
  heapFree(s.heap, victim.addr);
  t.step(
    'free',
    `free(victim) released ${ADJ_NODE_SIZE} bytes at ${hex(victim.addr)}. Nothing in the graph points there now; only the local victim does, and it disappears when the function returns.`,
    ['local:victim'],
  );
}

export function removeEdge(s0: GraphState, u: number, v: number): OpResult<GraphState> {
  if (u === v || !hasEdge(s0, u, v)) return { error: `There is no edge ${u}–${v} to remove.` };
  const t = begin(s0);
  traceRemoveFromList(t, u, v, 'callU');
  traceRemoveFromList(t, v, u, 'callV');
  purgeFreed(t.s);
  t.s.locals = {};
  t.step('callV', `Edge ${u}–${v} is gone from both lists, and both nodes were freed.`, [`vertex:${u}`, `vertex:${v}`]);
  return finish(t, 'graph-remove-edge', `removeEdge(g, ${u}, ${v})`);
}

export function removeVertex(s0: GraphState, v: number): OpResult<GraphState> {
  if (!s0.exists[v]) return { error: `Vertex ${v} does not exist.` };
  const t = begin(s0);
  const s = t.s;

  let cur = s.adj[v];
  s.locals.cur = nodeLoc(cur);
  t.step(
    'start',
    cur
      ? `cur = g->adj[${v}]: start at the first node of ${v}'s neighbour list (${hex(s.nodes[cur].addr)}). Every node in this list must be freed.`
      : `g->adj[${v}] is NULL: vertex ${v} has no edges, so there is nothing to free.`,
    ['local:cur'],
  );

  let first = true;
  while (cur) {
    const node = s.nodes[cur];
    const w = node.vertex!;
    // Mirror edge w -> v: unlink it from w's list and free it.
    const mirrorId = chain(s, w).find((id) => s.nodes[id].vertex === v);
    if (mirrorId) {
      const mirror = s.nodes[mirrorId];
      if (s.adj[w] === mirrorId) s.adj[w] = mirror.next ?? null;
      else {
        const pred = chain(s, w).find((id) => s.nodes[id].next === mirrorId)!;
        s.nodes[pred].next = mirror.next;
      }
      mirror.status = 'freed';
      heapFree(s.heap, mirror.addr);
      t.step(
        'other',
        `removeFromList(&g->adj[${w}], ${v}) deletes the mirror edge: the node for ${v} in ${w}'s list (${hex(mirror.addr)}) is unlinked and freed.`,
        [`slot:${w}`, edgeKey(v, w)],
      );
      delete s.nodes[mirrorId];
      relayout(s, w);
    }

    const next = node.next ?? null;
    s.locals.next = nodeLoc(next);
    t.step(
      'saveNext',
      `next = cur->next${next ? ` (${hex(s.nodes[next].addr)})` : ' (NULL)'}. We must save it now: after free(cur), reading cur->next would be a use-after-free.`,
      ['local:next'],
    );

    node.status = 'freed';
    heapFree(s.heap, node.addr);
    t.step(
      'freeCur',
      `free(cur) released ${hex(node.addr)}.` +
        (first ? ` g->adj[${v}] still holds this address, so it is now a dangling pointer (red). We fix that after the loop.` : ''),
      ['local:cur'],
    );

    cur = next;
    s.locals.cur = nodeLoc(cur);
    t.step('advanceCur', cur ? `cur = next: move on to ${hex(s.nodes[cur].addr)}.` : 'cur = next, which is NULL: every node in the list has been freed.', ['local:cur']);
    first = false;
  }

  s.adj[v] = null;
  purgeFreed(s);
  t.step(
    'nullHead',
    `g->adj[${v}] = NULL. ${first ? 'The list was already empty.' : 'Without this line, the slot would keep pointing at freed memory.'}`,
    [`slot:${v}`],
  );

  s.exists[v] = false;
  s.locals = {};
  t.step('unmark', `g->exists[${v}] = false: slot ${v} is free for a future addVertex.`, [`slot:${v}`]);
  return finish(t, 'graph-remove-vertex', `removeVertex(g, ${v})`);
}
