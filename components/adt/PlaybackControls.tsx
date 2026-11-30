'use client';

import type { StepPlayer } from '@/hooks/useStepPlayer';

export function PlaybackControls<S>({ player }: { player: StepPlayer<S> }) {
  const { run, index, total, playing, speed } = player;
  const disabled = !run;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn-secondary px-2" onClick={() => player.goTo(index - 1)} disabled={disabled || index === 0} aria-label="Previous step">
        ◀
      </button>
      {playing ? (
        <button className="btn-secondary w-20" onClick={player.pause} disabled={disabled}>
          Pause
        </button>
      ) : (
        <button className="btn-secondary w-20" onClick={player.play} disabled={disabled}>
          {run && index >= total - 1 ? 'Replay' : 'Play'}
        </button>
      )}
      <button className="btn-secondary px-2" onClick={() => player.goTo(index + 1)} disabled={disabled || index >= total - 1} aria-label="Next step">
        ▶
      </button>
      <span className="min-w-[5.5rem] text-xs tabular-nums text-slate-300">{run ? `Step ${index + 1} / ${total}` : 'No steps yet'}</span>
      <label className="flex items-center gap-1 text-xs text-slate-300">
        Speed
        <select className="field py-1 text-xs" value={speed} onChange={(e) => player.setSpeed(Number(e.target.value))}>
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
        </select>
      </label>
    </div>
  );
}
