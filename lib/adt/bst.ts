import { createHeap, heapAlloc, heapFree, hex, type Heap } from '../addresses';
import { Tracer, unwrap, type Operation, type OpResult } from '../trace';
import type { Ptr, Status } from './linkedList';

export type { Ptr, Status };

export interface TreeNode {
  id: string;
  addr: number;
  data: number | undefined;
  left: Ptr;
  right: Ptr;
  status: Status;
}

export interface TreeState {
  nodes: Record<string, TreeNode>;
  root: string | null;
  locals: Record<string, Ptr>;
  changed: string[];
  heap: Heap;
  seq: number;
}

export const TREE_NODE_SIZE = 24;
export const MAX_TREE_NODES = 12;

export const emptyTree = (): TreeState => ({
  nodes: {},
  root: null,
  locals: {},
  changed: [],
  heap: createHeap(0x55a2c0),
  seq: 0,
});

export function initialTree(): TreeState {
  let s = emptyTree();
  // 60 gets a single child (65) so all three delete cases are available from the start.
  for (const v of [50, 30, 70, 20, 40, 60, 80, 65]) s = unwrap(insert(s, v));
  return s;
}

export const treeSize = (s: TreeState) => Object.keys(s.nodes).length;

export function contains(s: TreeState, value: number): boolean {
  let cur = s.root;
  while (cur) {
    const n = s.nodes[cur];
    if (n.data === value) return true;
    cur = (value < (n.data ?? 0) ? n.left : n.right) ?? null;
  }
  return false;
}

// ---------------------------------------------------------------------------

const at = (s: TreeState, id: string | null | undefined) => (id ? hex(s.nodes[id].addr) : 'NULL');
const desc = (s: TreeState, id: string) => `node ${s.nodes[id].data} (${at(s, id)})`;

function begin(s0: TreeState): Tracer<TreeState> {
  const s = structuredClone(s0);
  s.locals = {};
  s.changed = [];
  return new Tracer(s);
}

function finish(t: Tracer<TreeState>, op: 'bst-insert' | 'bst-delete', title: string): Operation<TreeState> {
  const final = structuredClone(t.s);
  for (const n of Object.values(final.nodes)) {
    if (n.status === 'freed') delete final.nodes[n.id];
    else n.status = 'live';
  }
  final.locals = {};
  final.changed = [];
  return { op, title, steps: t.steps, final };
}

// ---------------------------------------------------------------------------

export function insert(s0: TreeState, value: number): OpResult<TreeState> {
  if (treeSize(s0) >= MAX_TREE_NODES) return { error: `This demo caps the tree at ${MAX_TREE_NODES} nodes. Delete one first.` };
  if (contains(s0, value)) return { error: `${value} is already in the tree. This BST stores unique keys.` };

  const t = begin(s0);
  const s = t.s;
  const { addr, reused } = heapAlloc(s.heap, TREE_NODE_SIZE);
  const id = `t${++s.seq}`;
  const n: TreeNode = { id, addr, data: undefined, left: undefined, right: undefined, status: 'live' };
  s.nodes[id] = n;
  s.locals.newNode = id;
  t.step(
    'malloc',
    `malloc(sizeof(Node)) reserved ${TREE_NODE_SIZE} bytes on the heap at ${hex(addr)}${reused ? ' (reusing a freed chunk)' : ''}. ` +
      'It floats on its own for now: nothing in the tree points to it yet, only the local newNode.',
    [id, 'local:newNode'],
  );

  n.data = value;
  t.step('data', `newNode->data = ${value}.`, [`${id}.data`]);

  n.left = null;
  n.right = null;
  t.step('nulls', 'newNode->left = newNode->right = NULL: a new node always starts as a leaf.', [`${id}.left`, `${id}.right`]);

  if (!s.root) {
    s.root = id;
    t.step('empty', `The tree was empty, so t->root = newNode (${hex(addr)}).`, ['root']);
    return finish(t, 'bst-insert', `insert(t, ${value})`);
  }

  let cur = s.root;
  s.locals.cur = cur;
  t.step('start', `cur = t->root: begin at ${desc(s, cur)} and walk down, comparing as we go.`, ['local:cur']);

  for (;;) {
    const c = s.nodes[cur];
    const goLeft = value < (c.data ?? 0);
    const side = goLeft ? 'left' : 'right';
    const cmp = goLeft ? `${value} < ${c.data}` : `${value} > ${c.data}`;
    const child = c[side];
    if (!child) {
      c[side] = id;
      t.step(
        ['cmp', goLeft ? 'linkLeft' : 'linkRight'],
        `${cmp} and cur->${side} is NULL, so cur->${side} = newNode. ${desc(s, cur)} now stores ${hex(addr)}, and the new node is part of the tree.`,
        [`${cur}.${side}`],
      );
      break;
    }
    cur = child;
    s.locals.cur = cur;
    t.step(['cmp', goLeft ? 'goLeft' : 'goRight'], `${cmp}, so go ${side}: cur = cur->${side} (${desc(s, cur)}).`, ['local:cur']);
  }
  return finish(t, 'bst-insert', `insert(t, ${value})`);
}

export function remove(s0: TreeState, value: number): OpResult<TreeState> {
  const t = begin(s0);
  const s = t.s;
  let parent: string | null = null;
  let cur: string | null = s.root;
  s.locals.parent = null;
  s.locals.cur = cur;
  t.step('start', `parent = NULL, cur = t->root${cur ? ` (${desc(s, cur)})` : ' (NULL: empty tree)'}. We track parent so we can rewire its pointer later.`, ['local:cur', 'local:parent']);

  while (cur !== null && s.nodes[cur].data !== value) {
    const c: TreeNode = s.nodes[cur];
    const side = value < (c.data ?? 0) ? 'left' : 'right';
    parent = cur;
    cur = c[side] ?? null;
    s.locals.parent = parent;
    s.locals.cur = cur;
    t.step(
      ['search', 'descend'],
      `${value} ${side === 'left' ? '<' : '>'} ${c.data}: parent = cur, cur = cur->${side}${cur ? ` (${desc(s, cur)})` : ' (NULL)'}.`,
      ['local:cur', 'local:parent'],
    );
  }

  if (cur === null) {
    t.step('notFound', `cur is NULL, so ${value} is not in the tree. Nothing to free.`);
    return finish(t, 'bst-delete', `delete(t, ${value})`);
  }

  const target = s.nodes[cur];
  const kids = (target.left ? 1 : 0) + (target.right ? 1 : 0);
  const caseText = kids === 0 ? 'Case 1: it is a leaf (no children).' : kids === 1 ? 'Case 2: it has exactly one child.' : 'Case 3: it has two children.';
  t.step('search', `Found ${value} at ${hex(target.addr)}. ${caseText}`, [cur]);

  if (kids === 2) {
    let succParent = cur;
    let succ = target.right!;
    s.locals.succParent = succParent;
    s.locals.succ = succ;
    t.step(
      ['twoKids', 'succStart'],
      'We cannot unlink a node with two children directly. Instead, find its in-order successor (the smallest key in the right subtree): start with succ = cur->right.',
      ['local:succ', 'local:succParent'],
    );
    while (s.nodes[succ].left) {
      succParent = succ;
      succ = s.nodes[succ].left!;
      s.locals.succParent = succParent;
      s.locals.succ = succ;
      t.step('succWalk', `succ->left is not NULL, so keep going left: succ = ${desc(s, succ)}.`, ['local:succ', 'local:succParent']);
    }
    target.data = s.nodes[succ].data;
    t.step(
      'copy',
      `cur->data = succ->data: copy ${target.data} into the node at ${hex(target.addr)}. The tree is still a valid BST, but ${target.data} now appears twice.`,
      [`${cur}.data`],
    );
    parent = succParent;
    cur = succ;
    s.locals.parent = parent;
    s.locals.cur = cur;
    t.step(
      'retarget',
      `Now delete the successor node instead: parent = succParent, cur = succ (${desc(s, cur)}). The successor has no left child, so it falls into case 1 or 2.`,
      ['local:cur', 'local:parent'],
    );
  }

  const victim = s.nodes[cur];
  const child = victim.left ?? victim.right ?? null;
  s.locals.child = child;
  t.step(
    'child',
    child ? `child = ${desc(s, child)}: the only subtree we must keep.` : 'child = NULL: the node is a leaf, so there is nothing to keep.',
    ['local:child'],
  );

  victim.status = 'doomed';
  const holder = parent === null ? 't->root' : s.nodes[parent].left === cur ? 'parent->left' : 'parent->right';
  t.step(
    'free',
    `What if we called free(cur) right now? ${holder} would still hold ${hex(victim.addr)}: a dangling pointer (red) into freed memory. ` +
      'So first we redirect it to child.',
  );

  if (parent === null) {
    s.root = child;
    t.step('rootLink', `cur was the root, so t->root = child (${at(s, child)}).`, ['root']);
  } else if (s.nodes[parent].left === cur) {
    s.nodes[parent].left = child;
    t.step('parentLeft', `parent->left = child: ${desc(s, parent)} now points to ${at(s, child)}, bypassing the node.`, [`${parent}.left`]);
  } else {
    s.nodes[parent].right = child;
    t.step('parentRight', `parent->right = child: ${desc(s, parent)} now points to ${at(s, child)}, bypassing the node.`, [`${parent}.right`]);
  }

  victim.status = 'freed';
  heapFree(s.heap, victim.addr);
  const alsoSucc = s.locals.succ === cur ? ' succ also holds the same address, so it is dangling too.' : '';
  t.step(
    'free',
    `free(cur) gave the ${TREE_NODE_SIZE} bytes at ${hex(victim.addr)} back to the heap. The tree no longer refers to it, but cur still does: cur is dangling.${alsoSucc}`,
    ['local:cur'],
  );

  s.locals.cur = null;
  // Keep the faded node on screen while another local (succ) still dangles at it.
  if (!alsoSucc) delete s.nodes[victim.id];
  t.step(
    'null',
    `cur = NULL.${alsoSucc ? ' (succ goes out of scope when the function returns, so it can never be used again.)' : ''} The node is gone.`,
    ['local:cur'],
  );

  return finish(t, 'bst-delete', `delete(t, ${value})`);
}
