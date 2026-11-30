'use client';

import { useState } from 'react';
import { deleteValue, emptyList, initialList, insertAt, insertHead, insertTail, MAX_LIST_NODES, type ListState } from '@/lib/adt/linkedList';
import { useStepPlayer } from '@/hooks/useStepPlayer';
import { LinkedListViz } from '@/components/visualizations/LinkedListViz';
import { AdtLayout, LegendItem } from './AdtLayout';
import { parseIntInput } from './parseInput';

type Where = 'head' | 'tail' | 'index';

export function LinkedListLab() {
  const player = useStepPlayer<ListState>(initialList);
  const { committed } = player;
  const [value, setValue] = useState('25');
  const [where, setWhere] = useState<Where>('tail');
  const [index, setIndex] = useState('1');
  const len = committed.order.length;

  const add = () => {
    const v = parseIntInput(value);
    if (v === null) return player.setError('Enter a whole number between -999 and 999.');
    if (where === 'head') player.perform(insertHead(committed, v));
    else if (where === 'tail') player.perform(insertTail(committed, v));
    else {
      const i = parseIntInput(index);
      if (i === null || i < 0) return player.setError('Index must be a non-negative whole number.');
      player.perform(insertAt(committed, i, v));
    }
  };

  const remove = () => {
    const v = parseIntInput(value);
    if (v === null) return player.setError('Enter the value of the node to delete.');
    player.perform(deleteValue(committed, v));
  };

  const values = committed.order.map((id) => committed.nodes[id].data);

  return (
    <AdtLayout
      title="Doubly Linked List"
      intro={
        <>
          Each node is a separate <code className="font-mono">malloc</code>’d block on the heap holding a value and two pointers:{' '}
          <strong>next</strong> (arrows along the top) and <strong>prev</strong> (arrows along the bottom). The list itself only
          stores pointers to the first and last nodes.
        </>
      }
      player={player}
      overviewOp="dll-overview"
      idleText="Add or remove a node to watch every pointer change step by step. The C line responsible for each change is highlighted in the code panel."
      legend={
        <>
          <LegendItem kind="node" label="node" />
          <LegendItem kind="pointer" label="pointer (next on top, prev below)" />
          <LegendItem kind="danger" label="dangling" />
        </>
      }
      controls={
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Value
            <input className="field w-24" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Insert at
            <select className="field" value={where} onChange={(e) => setWhere(e.target.value as Where)}>
              <option value="head">Head</option>
              <option value="tail">Tail</option>
              <option value="index">Index…</option>
            </select>
          </label>
          {where === 'index' && (
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Index (0–{len})
              <input className="field w-20" inputMode="numeric" value={index} onChange={(e) => setIndex(e.target.value)} />
            </label>
          )}
          <button type="submit" className="btn-primary" disabled={len >= MAX_LIST_NODES}>
            Add Node
          </button>
          <button type="button" className="btn-secondary" onClick={remove} disabled={len === 0}>
            Remove Node
          </button>
          <button type="button" className="btn-secondary" onClick={() => player.reset(initialList())}>
            Reset
          </button>
          <button type="button" className="btn-secondary" onClick={() => player.reset(emptyList())}>
            Clear
          </button>
          <p className="basis-full text-xs">
            Remove Node deletes the first node whose value equals Value. Current list: {values.length ? values.join(' ⇄ ') : '(empty)'}
          </p>
        </form>
      }
    >
      <LinkedListViz state={player.view} />
    </AdtLayout>
  );
}
