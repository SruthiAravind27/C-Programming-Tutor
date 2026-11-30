'use client';

import { useState } from 'react';
import {
  addEdge,
  addVertex,
  emptyGraph,
  hasEdge,
  initialGraph,
  liveVertices,
  MAX_VERTICES,
  neighbours,
  removeEdge,
  removeVertex,
  type GraphState,
} from '@/lib/adt/graph';
import { useStepPlayer } from '@/hooks/useStepPlayer';
import { GraphViz } from '@/components/visualizations/GraphViz';
import { AdtLayout, LegendItem } from './AdtLayout';

export function GraphLab() {
  const player = useStepPlayer<GraphState>(initialGraph);
  const { committed } = player;
  const vertices = liveVertices(committed);
  const [a, setA] = useState(0);
  const [b, setB] = useState(3);

  // Keep the selections pointing at vertices that exist.
  const va = vertices.includes(a) ? a : (vertices[0] ?? -1);
  const vb = vertices.includes(b) && b !== va ? b : (vertices.find((v) => v !== va) ?? -1);
  const edgeExists = va >= 0 && vb >= 0 && hasEdge(committed, va, vb);

  const select = (label: string, value: number, onChange: (v: number) => void) => (
    <label className="flex flex-col gap-1 text-xs font-semibold">
      {label}
      <select className="field w-20" value={value} onChange={(e) => onChange(Number(e.target.value))} disabled={vertices.length === 0}>
        {vertices.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <AdtLayout
      title="Graph (Adjacency List)"
      intro={
        <>
          An undirected graph stored as an array of linked lists: <code className="font-mono">adj[v]</code> points to a chain of{' '}
          <code className="font-mono">AdjNode</code>s, one per neighbour of v. Each edge u–v is stored twice, once in u’s list
          and once in v’s. Removing a node uses a pointer to a pointer (<code className="font-mono">AdjNode **pp</code>).
        </>
      }
      player={player}
      overviewOp="graph-overview"
      idleText="Add or remove a vertex or edge. Watch the drawing and the linked lists in memory change together."
      legend={
        <>
          <LegendItem kind="node" label="vertex / list node" />
          <LegendItem kind="pointer" label="edge / pointer" />
          <LegendItem kind="danger" label="dangling" />
        </>
      }
      controls={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            {select('Vertex A', va, setA)}
            {select('Vertex B', vb, setB)}
            <button className="btn-primary" onClick={() => player.perform(addVertex(committed))} disabled={vertices.length >= MAX_VERTICES}>
              Add Vertex
            </button>
            <button className="btn-secondary" onClick={() => player.perform(removeVertex(committed, va))} disabled={va < 0}>
              Remove Vertex A
            </button>
            <button className="btn-primary" onClick={() => player.perform(addEdge(committed, va, vb))} disabled={va < 0 || vb < 0 || edgeExists}>
              Add Edge A–B
            </button>
            <button className="btn-secondary" onClick={() => player.perform(removeEdge(committed, va, vb))} disabled={!edgeExists}>
              Remove Edge A–B
            </button>
            <button className="btn-secondary" onClick={() => player.reset(initialGraph())}>
              Reset
            </button>
            <button className="btn-secondary" onClick={() => player.reset(emptyGraph())}>
              Clear
            </button>
          </div>
          <p className="text-xs">
            {vertices.length === 0
              ? 'No vertices yet. Click Add Vertex.'
              : vertices.map((v) => `${v}: [${neighbours(committed, v).join(', ')}]`).join('   ')}
          </p>
        </div>
      }
    >
      <GraphViz state={player.view} />
    </AdtLayout>
  );
}
