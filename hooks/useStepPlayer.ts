'use client';

import { useCallback, useEffect, useState } from 'react';
import { isError, type Operation, type OpResult } from '@/lib/trace';

const BASE_DELAY_MS = 1600;

/**
 * Plays an Operation's steps one at a time.
 *
 * `committed` is always the clean post-operation state, so a new action can
 * start immediately even if the previous animation is still playing.
 */
export function useStepPlayer<S>(initial: () => S) {
  const [committed, setCommitted] = useState<S>(initial);
  const [run, setRun] = useState<Operation<S> | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!run || !playing) return;
    if (index >= run.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex((i) => i + 1), BASE_DELAY_MS / speed);
    return () => clearTimeout(t);
  }, [run, playing, index, speed]);

  /** Run an operation computed from the committed state. */
  const perform = useCallback((result: OpResult<S>) => {
    if (isError(result)) {
      setError(result.error);
      return false;
    }
    setError(null);
    setRun(result);
    setIndex(0);
    setPlaying(true);
    setCommitted(result.final);
    return true;
  }, []);

  const reset = useCallback((s: S) => {
    setRun(null);
    setIndex(0);
    setPlaying(false);
    setError(null);
    setCommitted(s);
  }, []);

  const total = run?.steps.length ?? 0;
  const step = run ? run.steps[Math.min(index, total - 1)] : null;

  return {
    committed,
    view: step ? step.state : committed,
    run,
    step,
    index,
    total,
    playing,
    speed,
    error,
    setError,
    perform,
    reset,
    setSpeed,
    play: () => {
      if (run && index >= total - 1) setIndex(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    goTo: (i: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(total - 1, i)));
    },
  };
}

export type StepPlayer<S> = ReturnType<typeof useStepPlayer<S>>;
