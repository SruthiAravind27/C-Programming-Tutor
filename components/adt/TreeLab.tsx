'use client';

import { useState } from 'react';
import { emptyTree, initialTree, insert, MAX_TREE_NODES, remove, treeSize, type TreeState } from '@/lib/adt/bst';
import { useStepPlayer } from '@/hooks/useStepPlayer';
import { TreeViz } from '@/components/visualizations/TreeViz';
import { C } from '@/components/visualizations/svg';
import { AdtLayout, LegendItem } from './AdtLayout';
import { parseIntInput } from './parseInput';

/** Pick one example key for each delete case from the current tree. */
function deleteExamples(s: TreeState) {
  const sorted = Object.values(s.nodes).sort((a, b) => (a.data ?? 0) - (b.data ?? 0));
  const kids = (id: string) => (s.nodes[id].left ? 1 : 0) + (s.nodes[id].right ? 1 : 0);
  return [
    { label: 'Leaf', hint: 'Case 1: no children', n: sorted.find((n) => kids(n.id) === 0) },
    { label: 'One child', hint: 'Case 2: splice the child up', n: sorted.find((n) => kids(n.id) === 1) },
    { label: 'Two children', hint: 'Case 3: copy in the successor', n: sorted.find((n) => kids(n.id) === 2) },
  ].flatMap(({ n, ...rest }) => (n?.data !== undefined ? [{ ...rest, value: n.data }] : []));
}

function inorder(s: TreeState, id: string | null | undefined, out: number[] = []): number[] {
  if (!id) return out;
  const n = s.nodes[id];
  inorder(s, n.left, out);
  out.push(n.data!);
  inorder(s, n.right, out);
  return out;
}

export function TreeLab() {
  const player = useStepPlayer<TreeState>(initialTree);
  const { committed } = player;
  const [value, setValue] = useState('45');
  const size = treeSize(committed);

  const run = (kind: 'insert' | 'delete', raw = value) => {
    const v = parseIntInput(raw);
    if (v === null) return player.setError('Enter a whole number between -999 and 999.');
    player.perform(kind === 'insert' ? insert(committed, v) : remove(committed, v));
  };

  return (
    <AdtLayout
      title="Binary Search Tree"
      intro={
        <>
          Every node stores a key plus <span className="text-brand-yellow">left</span> and{' '}
          <span className="text-brand-yellow">right</span> pointers. Smaller keys go left and larger keys go right, so a search
          follows one pointer per level. Deleting covers all three cases: a leaf, a node with one child, and a node with two
          children.
        </>
      }
      player={player}
      overviewOp="bst-overview"
      idleText="Insert a key to watch the new node walk down the tree, or delete one to see how parent pointers are rewired before free() runs."
      legend={
        <>
          <LegendItem color={C.yellow} label="child pointer" />
          <LegendItem color={C.yellow} dashed label="local variable" />
          <LegendItem color={C.red} label="dangling" />
        </>
      }
      controls={
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run('insert');
          }}
        >
          <label className="flex flex-col gap-1 text-xs text-slate-300">
            Value
            <input className="field w-24" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <button type="submit" className="btn-primary" disabled={size >= MAX_TREE_NODES}>
            Add Node
          </button>
          <button type="button" className="btn-danger" onClick={() => run('delete')} disabled={size === 0}>
            Remove Node
          </button>
          <span className="mx-1 hidden h-6 w-px bg-brand-blue sm:block" />
          <button type="button" className="btn-secondary" onClick={() => player.reset(initialTree())}>
            Reset
          </button>
          <button type="button" className="btn-secondary" onClick={() => player.reset(emptyTree())}>
            Clear
          </button>
          <div className="flex basis-full flex-wrap items-center gap-2 text-xs text-slate-400">
            Try deleting:
            {deleteExamples(committed).map((ex) => (
              <button
                key={ex.label}
                type="button"
                title={ex.hint}
                className="rounded-md border border-brand-sky/40 px-2 py-0.5 text-slate-200 hover:border-brand-yellow hover:text-brand-lemon"
                onClick={() => {
                  setValue(String(ex.value));
                  run('delete', String(ex.value));
                }}
              >
                {ex.label} ({ex.value})
              </button>
            ))}
            <span className="ml-auto">In-order: {inorder(committed, committed.root).join(', ') || '(empty)'}</span>
          </div>
        </form>
      }
    >
      <TreeViz state={player.view} />
    </AdtLayout>
  );
}
