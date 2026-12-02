'use client';

import { motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { Arrow, ArrowDefs, C, MONO } from './svg';
import { ARRAY_ADDR, ARRAY_LETTERS } from './StackMemory';

// Array row at the top
const CELL = 56;
const ROW_Y = 34;
const BH = 90;
const G = 8; // gap between box edge and arrow

interface Geometry {
  W: number;
  H: number;
  BW: number;
  rowX: number;
  pos: { x: number; y: number }[];
  arrows: string[];
}

/** The four steps sit in a square, going clockwise. */
function squareLayout(): Geometry {
  const W = 560;
  const BW = 210;
  const L = 30;
  const R = W - 30 - BW;
  const T = ROW_Y + CELL + 48;
  const B = T + BH + 70;
  return {
    W,
    H: B + BH + 12,
    BW,
    rowX: (W - CELL * 8) / 2,
    pos: [
      { x: L, y: T },
      { x: R, y: T },
      { x: R, y: B },
      { x: L, y: B },
    ],
    arrows: [
      `M ${L + BW + G} ${T + BH / 2} L ${R - G} ${T + BH / 2}`,
      `M ${R + BW / 2} ${T + BH + G} L ${R + BW / 2} ${B - G}`,
      `M ${R - G} ${B + BH / 2} L ${L + BW + G} ${B + BH / 2}`,
      `M ${L + BW / 2} ${B - G} L ${L + BW / 2} ${T + BH + G}`,
    ],
  };
}

const SQUARE = squareLayout();

export const STEP_COUNT = 4;

/** The four boxes of the loop for element i. */
function stepsFor(i: number) {
  const ch = ARRAY_LETTERS[i];
  const addr = hex(ARRAY_ADDR + i);
  const amp = i === 0 ? '&A' : `&A[${i}]`;
  const star = i === 0 ? '*A' : `*(A + ${i})`;
  return [
    {
      label: `A[${i}]`,
      value: `"${ch}"`,
      text: `A[${i}] is box number ${i} of the array A. It holds "${ch}".`,
    },
    {
      label: amp,
      value: `where is A[${i}]?`,
      text: `${amp} asks "where is A[${i}] in memory?" The answer is an address.`,
    },
    {
      label: 'Memory address',
      value: addr,
      text:
        i === 0
          ? `A starts at memory address ${addr}. That is exactly where "${ch}" is stored.`
          : `Each letter takes 1 byte, so A[${i}] sits ${i} byte${i === 1 ? '' : 's'} after the start of A, at ${addr}.`,
    },
    {
      label: star,
      value: `"${ch}"`,
      text: `${star} goes to that address and reads what is there: "${ch}". That is A[${i}] again, so the loop closes.`,
    },
  ];
}

interface Props {
  index: number;
  step: number | null;
  onChange: (index: number, step: number | null) => void;
}

export function PointerLoop({ index, step, onChange }: Props) {
  const steps = stepsFor(index);
  const last = index === ARRAY_LETTERS.length - 1 && step === STEP_COUNT - 1;

  const next = () => {
    if (step === null) return onChange(index, 0);
    if (step < STEP_COUNT - 1) return onChange(index, step + 1);
    onChange((index + 1) % ARRAY_LETTERS.length, 0);
  };

  const diagramProps = { index, step, steps, onChange };

  return (
    <div className="flex flex-col gap-3 lg:h-full">
      <Diagram g={SQUARE} className="mx-auto w-full max-w-[560px] lg:min-h-0 lg:flex-1" {...diagramProps} />

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button className="btn-primary text-base" onClick={next}>
          {step === null ? 'Start' : last ? 'Start over' : step === STEP_COUNT - 1 ? `Next letter: A[${index + 1}]` : 'Next'}
        </button>
        <button className="btn-secondary text-base" onClick={() => onChange(0, null)} disabled={step === null && index === 0}>
          Reset
        </button>
      </div>
      <p aria-live="polite" className="min-h-[3.5rem] text-center text-base leading-snug xl:text-lg">
        {step === null
          ? 'Press Start, or click any letter or box, to walk through the whole array one step at a time.'
          : steps[step].text}
      </p>
    </div>
  );
}

interface DiagramProps extends Props {
  g: Geometry;
  steps: ReturnType<typeof stepsFor>;
  className: string;
}

function Diagram({ g, index, step, steps, onChange, className }: DiagramProps) {
  return (
    <svg
      viewBox={`0 0 ${g.W} ${g.H}`}
      className={className}
      role="img"
      aria-label={`Array A holds ${ARRAY_LETTERS.join(', ')}. A loop for A[${index}]: its value, its address, and reading the value back from that address.`}
    >
      <ArrowDefs />

      {/* The array A: click a letter to pick it */}
      <text x={g.rowX - 14} y={ROW_Y + CELL / 2 + 8} textAnchor="end" fontSize={24} fontWeight={700} fill={C.ink}>
        A =
      </text>
      {ARRAY_LETTERS.map((ch, i) => {
        const x = g.rowX + i * CELL;
        const current = i === index;
        return (
          <g
            key={i}
            tabIndex={0}
            role="button"
            aria-label={`Pick A[${i}], "${ch}"`}
            onClick={() => onChange(i, 0)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onChange(i, 0);
            }}
            className="cursor-pointer outline-none"
          >
            <motion.rect
              x={x}
              y={ROW_Y}
              width={CELL}
              height={CELL}
              fill={current ? C.node : C.paper}
              stroke={C.ink}
              animate={{ strokeWidth: current && step !== null ? 4 : 1.5 }}
            />
            <text x={x + CELL / 2} y={ROW_Y + CELL / 2 + 8} textAnchor="middle" fontSize={24} fontWeight={700} fontFamily={MONO} fill={C.ink}>
              {ch}
            </text>
            <text x={x + CELL / 2} y={ROW_Y + CELL + 22} textAnchor="middle" fontSize={15} fill={C.ink}>
              [{i}]
            </text>
          </g>
        );
      })}
      <text x={g.rowX} y={ROW_Y - 14} fontSize={15} fontFamily={MONO} fill={C.ink}>
        starts at {hex(ARRAY_ADDR)}
      </text>

      {/* The loop for the current element */}
      {g.arrows.map((d, i) => (
        <Arrow key={`${index}-${i}-${step === i}`} d={d} changed={step === i} bold={step === i} />
      ))}

      {steps.map((s, i) => {
        const { x, y } = g.pos[i];
        const active = step === i;
        return (
          <g
            key={i}
            tabIndex={0}
            role="button"
            aria-label={s.text}
            onClick={() => onChange(index, i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onChange(index, i);
            }}
            className="cursor-pointer outline-none"
          >
            <motion.rect x={x} y={y} width={g.BW} height={BH} rx={10} fill={C.node} stroke={C.ink} animate={{ strokeWidth: active ? 4 : 1.5 }} />
            <text x={x + g.BW / 2} y={y + 37} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.ink}>
              {s.label}
            </text>
            <text x={x + g.BW / 2} y={y + 70} textAnchor="middle" fontSize={20} fontFamily={MONO} fill={C.ink}>
              {s.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
