'use client';

import { useState } from 'react';
import { deleteValue, emptyList, initialList, insertAt, insertHead, insertTail, MAX_LIST_NODES, type ListState } from '@/lib/adt/linkedList';
import { useStepPlayer } from '@/hooks/useStepPlayer';
import { LinkedListViz } from '@/components/visualizations/LinkedListViz';
import { C } from '@/components/visualizations/svg';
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
          Each node is a separate <code className="font-mono text-sky-300">malloc</code>’d block on the heap holding a value and two
          pointers: <span className="text-brand-yellow">next</span> (top arrows) and <span className="text-brand-lemon">prev</span>{' '}
          (dashed, bottom arrows). The list itself only stores the addresses of the first and last nodes.
        </>
      }
      player={player}
      overviewOp="dll-overview"
      idleText="Add or remove a node to watch every pointer change step by step. The C line responsible for each change lights up in the code panel."
      legend={
        <>
          <LegendItem color={C.yellow} label="next" />
          <LegendItem color={C.lemon} dashed label="prev" />
          <LegendItem color={C.red} label="dangling" />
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
          <label className="flex flex-col gap-1 text-xs text-slate-300">
            Value
            <input className="field w-24" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-300">
            Insert at
            <select className="field" value={where} onChange={(e) => setWhere(e.target.value as Where)}>
              <option value="head">Head</option>
              <option value="tail">Tail</option>
              <option value="index">Index…</option>
            </select>
          </label>
          {where === 'index' && (
            <label className="flex flex-col gap-1 text-xs text-slate-300">
              Index (0–{len})
              <input className="field w-20" inputMode="numeric" value={index} onChange={(e) => setIndex(e.target.value)} />
            </label>
          )}
          <button type="submit" className="btn-primary" disabled={len >= MAX_LIST_NODES}>
            Add Node
          </button>
          <button type="button" className="btn-danger" onClick={remove} disabled={len === 0}>
            Remove Node
          </button>
          <span className="mx-1 hidden h-6 w-px bg-brand-blue sm:block" />
          <button type="button" className="btn-secondary" onClick={() => player.reset(initialList())}>
            Reset
          </button>
          <button type="button" className="btn-secondary" onClick={() => player.reset(emptyList())}>
            Clear
          </button>
          <p className="basis-full text-xs text-slate-400">
            Remove Node deletes the first node whose data equals Value. Current list: {values.length ? values.join(' ⇄ ') : '(empty)'}
          </p>
        </form>
      }
    >
      <LinkedListViz state={player.view} />
    </AdtLayout>
  );
}
