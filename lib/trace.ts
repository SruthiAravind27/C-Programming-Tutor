import type { SnippetId } from './snippets/data';

/**
 * One frame of an animated operation: a full snapshot of the data structure,
 * the code lines (by marker name) that produced it, and an explanation.
 */
export interface Step<S> {
  marks: string[];
  text: string;
  state: S;
}

export interface Operation<S> {
  op: SnippetId;
  title: string;
  steps: Step<S>[];
  /** Clean state after the operation, used as the base for the next one. */
  final: S;
}

export type OpResult<S> = Operation<S> | { error: string };

export const isError = <S,>(r: OpResult<S>): r is { error: string } => 'error' in r;

export function unwrap<S>(r: OpResult<S>): S {
  if (isError(r)) throw new Error(r.error);
  return r.final;
}

/**
 * Records snapshots while ADT logic mutates a private working copy.
 * `changed` lists the element keys to highlight in yellow for this step
 * (e.g. "n3.next", "head", "local:cur").
 */
export class Tracer<S extends { changed: string[] }> {
  readonly steps: Step<S>[] = [];

  constructor(public readonly s: S) {}

  step(marks: string | string[], text: string, changed: string[] = []): void {
    this.s.changed = changed;
    this.steps.push({
      marks: Array.isArray(marks) ? marks : [marks],
      text,
      state: structuredClone(this.s),
    });
  }
}
