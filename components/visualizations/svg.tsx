'use client';

import { motion } from 'framer-motion';

/** Theme colours used inside SVG (Tailwind classes don't reach SVG attributes). */
export const C = {
  navy: '#0F172A',
  blue: '#1E3A8A',
  sky: '#3B82F6',
  skyLight: '#93C5FD',
  yellow: '#FACC15',
  lemon: '#FDE047',
  red: '#F87171',
  text: '#E2E8F0',
  muted: '#94A3B8',
  dim: '#64748B',
} as const;

export type Tone = 'yellow' | 'lemon' | 'red' | 'sky';
const TONE: Record<Tone, string> = { yellow: C.yellow, lemon: C.lemon, red: C.red, sky: C.skyLight };

/** Arrowhead markers. Render once inside each <svg>. */
export function ArrowDefs() {
  return (
    <defs>
      {(Object.keys(TONE) as Tone[]).map((t) => (
        <marker
          key={t}
          id={`ah-${t}`}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="10"
          markerHeight="10"
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill={TONE[t]} />
        </marker>
      ))}
    </defs>
  );
}

interface ArrowProps {
  d: string;
  tone?: Tone;
  dashed?: boolean;
  /** Just changed in this step: drawn thicker with a glow. */
  emphasized?: boolean;
  /** Animated "marching ants" flow. */
  flow?: boolean;
  label?: string;
}

/** An animated pointer arrow. Red arrows pulse to flag dangling pointers. */
export function Arrow({ d, tone = 'yellow', dashed, emphasized, flow, label }: ArrowProps) {
  const color = TONE[tone];
  const danger = tone === 'red';
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={emphasized || danger ? 3.25 : 2}
      strokeLinecap="round"
      strokeDasharray={dashed ? '7 5' : undefined}
      className={flow ? 'ptr-flow' : undefined}
      markerEnd={`url(#ah-${tone})`}
      initial={{ opacity: 0, d }}
      animate={{ d, opacity: danger ? [1, 0.25, 1] : 1 }}
      transition={{
        d: { duration: 0.55, ease: 'easeInOut' },
        opacity: danger ? { duration: 0.8, repeat: Infinity } : { duration: 0.35 },
      }}
      style={emphasized ? { filter: `drop-shadow(0 0 5px ${color})` } : undefined}
      aria-label={label}
    />
  );
}

/** The electrical "ground" symbol, used to draw NULL. (x, y) is the top of the stem. */
export function Ground({ x, y, color = C.muted }: { x: number; y: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={1.75} strokeLinecap="round" aria-label="NULL">
      <line x1={x} y1={y} x2={x} y2={y + 7} />
      <line x1={x - 8} y1={y + 7} x2={x + 8} y2={y + 7} />
      <line x1={x - 5} y1={y + 10.5} x2={x + 5} y2={y + 10.5} />
      <line x1={x - 2} y1={y + 14} x2={x + 2} y2={y + 14} />
    </g>
  );
}

const r = (n: number) => Math.round(n * 10) / 10;

/** Horizontal-ish cubic curve. `bend` pushes both control points up (-) or down (+). */
export function hCurve(x1: number, y1: number, x2: number, y2: number, bend = 0): string {
  const dir = Math.sign(x2 - x1) || 1;
  const c = Math.max(24, Math.abs(x2 - x1) * 0.35);
  return `M ${r(x1)} ${r(y1)} C ${r(x1 + dir * c)} ${r(y1 + bend)}, ${r(x2 - dir * c)} ${r(y2 + bend)}, ${r(x2)} ${r(y2)}`;
}

/** Vertical-ish cubic curve (top to bottom). */
export function vCurve(x1: number, y1: number, x2: number, y2: number): string {
  const c = Math.max(20, Math.abs(y2 - y1) * 0.45);
  const dir = Math.sign(y2 - y1) || 1;
  return `M ${r(x1)} ${r(y1)} C ${r(x1)} ${r(y1 + dir * c)}, ${r(x2)} ${r(y2 - dir * c)}, ${r(x2)} ${r(y2)}`;
}
