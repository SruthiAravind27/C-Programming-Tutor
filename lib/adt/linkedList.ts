import { createHeap, heapAlloc, heapFree, hex, type Heap } from '../addresses';
import { Tracer, unwrap, type Operation, type OpResult } from '../trace';
import type { SnippetId } from '../snippets/data';

/** string = node id, null = NULL, undefined = uninitialised garbage. */
export type Ptr = string | null | undefined;
/** doomed = about to be freed (pointers to it are shown as at-risk). */
export type Status = 'live' | 'doomed' | 'freed';

export interface ListNode {
  id: string;
  addr: number;
  data: number | undefined;
  prev: Ptr;
  next: Ptr;
  status: Status;
  /** Freshly malloc'd and not yet linked into the list. */
  lifted: boolean;
}

export interface ListState {
  nodes: Record<string, ListNode>;
  /** Left-to-right display order. */
  order: string[];
  head: string | null;
  tail: string | null;
  /** Local pointer variables of the running function (newNode, cur). */
  locals: Record<string, Ptr>;
  changed: string[];
  heap: Heap;
  seq: number;
}

export const LIST_NODE_SIZE = 24;
export const MAX_LIST_NODES = 8;

export const emptyList = (): ListState => ({
  nodes: {},
  order: [],
  head: null,
  tail: null,
  locals: {},
  changed: [],
  heap: createHeap(0x5581a0),
  seq: 0,
});

export function initialList(): ListState {
  let s = emptyList();
  for (const v of [10, 20, 30]) s = unwrap(insertTail(s, v));
  return s;
}

export const listLength = (s: ListState) => s.order.length;

// ---------------------------------------------------------------------------
// helpers

const at = (s: ListState, id: string) => hex(s.nodes[id].addr);
const desc = (s: ListState, id: string) => `node ${s.nodes[id].data} (${at(s, id)})`;

function begin(s0: ListState): Tracer<ListState> {
  const s = structuredClone(s0);
  s.locals = {};
  s.changed = [];
  return new Tracer(s);
}

function finish(t: Tracer<ListState>, op: SnippetId, title: string): Operation<ListState> {
  const final = structuredClone(t.s);
  for (const n of Object.values(final.nodes)) {
    if (n.status === 'freed') {
      delete final.nodes[n.id];
      final.order = final.order.filter((id) => id !== n.id);
    } else {
      n.status = 'live';
      n.lifted = false;
    }
  }
  final.locals = {};
  final.changed = [];
  return { op, title, steps: t.steps, final };
}

function mallocNode(t: Tracer<ListState>, index: number, note: string): ListNode {
  const s = t.s;
  const { addr, reused } = heapAlloc(s.heap, LIST_NODE_SIZE);
  const id = `n${++s.seq}`;
  const node: ListNode = { id, addr, data: undefined, prev: undefined, next: undefined, status: 'live', lifted: true };
  s.nodes[id] = node;
  s.order.splice(index, 0, id);
  s.locals.newNode = id;
  t.step(
    'malloc',
    `${note}malloc(sizeof(Node)) reserved ${LIST_NODE_SIZE} bytes on the heap at ${hex(addr)}` +
      `${reused ? ' (reusing a chunk that was freed earlier)' : ''}. ` +
      `newNode, a local variable on the stack, now holds that address. ` +
      `The node's fields are garbage (??) until we assign them.`,
    [id, 'local:newNode'],
  );
  return node;
}

const full = () => ({ error: `This demo caps the list at ${MAX_LIST_NODES} nodes. Remove one first.` });

// ---------------------------------------------------------------------------
// operations

export function insertHead(s0: ListState, value: number, note = ''): OpResult<ListState> {
  if (listLength(s0) >= MAX_LIST_NODES) return full();
  const t = begin(s0);
  const s = t.s;
  const n = mallocNode(t, 0, note);

  n.data = value;
  t.step('data', `newNode->data = ${value}: the value is written into the node's first 4 bytes.`, [`${n.id}.data`]);

  n.prev = null;
  t.step('prev', 'newNode->prev = NULL: the new head has nothing before it.', [`${n.id}.prev`]);

  n.next = s.head;
  t.step(
    'next',
    s.head
      ? `newNode->next = list->head, so newNode->next now stores ${at(s, s.head)}, the address of the current head.`
      : 'newNode->next = list->head, which is NULL because the list is empty.',
    [`${n.id}.next`],
  );

  if (s.head) {
    const old = s.head;
    s.nodes[old].prev = n.id;
    n.lifted = false;
    t.step(
      'fixPrev',
      `list->head->prev = newNode: the old head at ${at(s, old)} now points back to ${hex(n.addr)}.`,
      [`${old}.prev`],
    );
  } else {
    s.tail = n.id;
    n.lifted = false;
    t.step('tail', `The list was empty, so the new node is also the tail: list->tail = ${hex(n.addr)}.`, ['tail']);
  }

  s.head = n.id;
  t.step(
    'head',
    `list->head = newNode: head now stores ${hex(n.addr)}. Inserting at the head is O(1); no traversal needed. ` +
      'When the function returns, the local newNode disappears, but the heap node stays reachable through head.',
    ['head'],
  );
  return finish(t, 'dll-insert-head', `insertHead(list, ${value})`);
}

export function insertTail(s0: ListState, value: number, note = ''): OpResult<ListState> {
  if (listLength(s0) >= MAX_LIST_NODES) return full();
  const t = begin(s0);
  const s = t.s;
  const n = mallocNode(t, s.order.length, note);

  n.data = value;
  t.step('data', `newNode->data = ${value}: the value is written into the node's first 4 bytes.`, [`${n.id}.data`]);

  n.next = null;
  t.step('next', 'newNode->next = NULL: nothing will come after the new tail.', [`${n.id}.next`]);

  n.prev = s.tail;
  t.step(
    'prev',
    s.tail
      ? `newNode->prev = list->tail, so newNode->prev now holds ${at(s, s.tail)}, the old tail's address.`
      : 'newNode->prev = list->tail, which is NULL because the list is empty.',
    [`${n.id}.prev`],
  );

  if (s.tail) {
    const old = s.tail;
    s.nodes[old].next = n.id;
    n.lifted = false;
    t.step(
      'fixNext',
      `list->tail->next = newNode: the old tail at ${at(s, old)} now points forward to ${hex(n.addr)}.`,
      [`${old}.next`],
    );
  } else {
    s.head = n.id;
    n.lifted = false;
    t.step('head', `The list was empty, so the new node is also the head: list->head = ${hex(n.addr)}.`, ['head']);
  }

  s.tail = n.id;
  t.step(
    'tail',
    `list->tail = newNode: tail now stores ${hex(n.addr)}. Keeping a tail pointer makes appending O(1).`,
    ['tail'],
  );
  return finish(t, 'dll-insert-tail', `insertTail(list, ${value})`);
}

export function insertAt(s0: ListState, index: number, value: number): OpResult<ListState> {
  const len = listLength(s0);
  if (len >= MAX_LIST_NODES) return full();
  if (index <= 0 || len === 0) return insertHead(s0, value, `insertAt(list, ${index}, ${value}) with index 0 is just insertHead. `);
  if (index >= len) return insertTail(s0, value, `Index ${index} is at (or past) the end of a ${len}-node list, so insertAt calls insertTail. `);

  const t = begin(s0);
  const s = t.s;
  let cur = s.head!;
  s.locals.cur = cur;
  t.step('start', `cur = list->head: cur starts at ${desc(s, cur)}. We need the node at index ${index - 1}, just before the insert spot.`, ['local:cur']);

  for (let i = 0; i < index - 1; i++) {
    cur = s.nodes[cur].next!;
    s.locals.cur = cur;
    t.step('walk', `cur = cur->next: follow the next pointer to ${desc(s, cur)} (index ${i + 1}).`, ['local:cur']);
  }

  const after = s.nodes[cur].next!;
  const n = mallocNode(t, index, '');
  s.locals.cur = cur;

  n.data = value;
  t.step('data', `newNode->data = ${value}.`, [`${n.id}.data`]);

  n.prev = cur;
  t.step('prev', `newNode->prev = cur, so newNode->prev now holds ${at(s, cur)}.`, [`${n.id}.prev`]);

  n.next = after;
  t.step(
    'next',
    `newNode->next = cur->next, so newNode->next now holds ${at(s, after)}. The new node points at both neighbours, but neither points back to it yet.`,
    [`${n.id}.next`],
  );

  s.nodes[after].prev = n.id;
  t.step(
    'fixNextPrev',
    `cur->next->prev = newNode: ${desc(s, after)} now points back to ${hex(n.addr)}. Order matters: we still need cur->next to reach that node, so we fix its prev before overwriting cur->next.`,
    [`${after}.prev`],
  );

  s.nodes[cur].next = n.id;
  n.lifted = false;
  t.step('fixCurNext', `cur->next = newNode: ${desc(s, cur)} now points forward to ${hex(n.addr)}. Four pointers changed in total.`, [`${cur}.next`]);

  return finish(t, 'dll-insert-at', `insertAt(list, ${index}, ${value})`);
}

export function deleteValue(s0: ListState, value: number): OpResult<ListState> {
  const t = begin(s0);
  const s = t.s;
  let cur: string | null = s.head;
  s.locals.cur = cur;
  t.step(
    'start',
    cur ? `cur = list->head: start the search at ${desc(s, cur)}.` : 'cur = list->head, which is NULL because the list is empty.',
    ['local:cur'],
  );

  while (cur !== null && s.nodes[cur].data !== value) {
    const from: string = cur;
    cur = s.nodes[from].next ?? null;
    s.locals.cur = cur;
    t.step(
      ['check', 'walk'],
      `cur->data is ${s.nodes[from].data}, not ${value}, so cur = cur->next${cur ? ` (${desc(s, cur)})` : ' (NULL)'}.`,
      ['local:cur'],
    );
  }

  if (cur === null) {
    t.step('notFound', `cur is NULL: we walked off the end without finding ${value}. Nothing is freed and the list is unchanged.`);
    return finish(t, 'dll-delete', `deleteValue(list, ${value})`);
  }

  const n = s.nodes[cur];
  const prev = n.prev ?? null;
  const next = n.next ?? null;
  t.step('check', `Found ${value} at ${hex(n.addr)}.`, [cur]);

  n.status = 'doomed';
  const holders = [prev ? 'cur->prev->next' : 'list->head', next ? 'cur->next->prev' : 'list->tail'];
  t.step(
    'free',
    `What if we called free(cur) right now? ${holders.join(' and ')} would still hold ${hex(n.addr)}, an address we no longer own. ` +
      'Those are dangling pointers (red). So first we rewire them around the node.',
  );

  if (prev) {
    s.nodes[prev].next = next;
    t.step('fixPrevNext', `cur->prev->next = cur->next: ${desc(s, prev)} now skips ahead to ${next ? at(s, next) : 'NULL'}.`, [`${prev}.next`]);
  } else {
    s.head = next;
    t.step('head', `cur was the head, so list->head = cur->next (${next ? at(s, next) : 'NULL'}).`, ['head']);
  }

  if (next) {
    s.nodes[next].prev = prev;
    t.step('fixNextPrev', `cur->next->prev = cur->prev: ${desc(s, next)} now points back to ${prev ? at(s, prev) : 'NULL'}.`, [`${next}.prev`]);
  } else {
    s.tail = prev;
    t.step('tail', `cur was the tail, so list->tail = cur->prev (${prev ? at(s, prev) : 'NULL'}).`, ['tail']);
  }

  n.status = 'freed';
  heapFree(s.heap, n.addr);
  t.step(
    'free',
    `free(cur) returned the ${LIST_NODE_SIZE} bytes at ${hex(n.addr)} to the allocator. No list pointer refers to it any more, ` +
      `but cur itself still holds ${hex(n.addr)}: cur is now dangling. Reading cur->data would be undefined behaviour.`,
    ['local:cur'],
  );

  s.locals.cur = null;
  delete s.nodes[n.id];
  s.order = s.order.filter((id) => id !== n.id);
  t.step('null', 'cur = NULL: a NULL pointer is safe to test, while a dangling one is not. The memory is gone from the picture.', ['local:cur']);

  return finish(t, 'dll-delete', `deleteValue(list, ${value})`);
}
