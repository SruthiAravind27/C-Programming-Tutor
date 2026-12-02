'use client';

import { motion } from 'framer-motion';

/**
 * Colours used inside the visualizations. Everything else is black on white.
 * - node:    blue fill for every node / memory cell
 * - pointer: yellow for every pointer arrow
 * - danger:  red, used only to flag dangling pointers
 * ink/paper/node come from CSS variables in app/globals.css, so they flip in dark mode.
 * Blue and yellow are the Okabe-Ito colour-blind-safe shades (sky blue, yellow).
 * Arrows get a thin black outline so the yellow stays visible on white.
 */
export const C = {
  node: 'var(--node-color)',
  pointer: '#F0E442',
  danger: '#DC2626',
  ink: 'var(--ink-color)',
  paper: 'var(--paper-color)',
} as const;

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/** Arrowhead markers. Render once inside each <svg>. */
export function ArrowDefs() {
  return (
    <defs>
      {([
        ['ah', C.pointer, 17],
        ['ah-danger', C.danger, 17],
        ['ah-bold', C.pointer, 26],
      ] as const).map(([id, fill, size]) => (
        <marker
          key={id}
          id={id}
          viewBox="0 0 12 12"
          refX="10.5"
          refY="6"
          markerWidth={size}
          markerHeight={size}
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path d="M1,1 L11,6 L1,11 z" fill={fill} stroke={C.ink} strokeWidth="1" strokeLinejoin="round" />
        </marker>
      ))}
    </defs>
  );
}

interface ArrowProps {
  d: string;
  /** Points at freed (or about-to-be-freed) memory: drawn red and pulsing. */
  danger?: boolean;
  /** Changed in this step: drawn in from its source, slightly thicker. */
  changed?: boolean;
  dashed?: boolean;
  /** The arrow being used right now: drawn extra thick with a bigger head. */
  bold?: boolean;
  /** Draw an arrowhead (false for undirected graph edges). */
  head?: boolean;
  label?: string;
}

/**
 * A pointer arrow: a thick yellow stroke with a thin black outline.
 * Give the element a `key` that includes `changed` so that a newly changed
 * pointer re-mounts and visibly draws itself from source to target.
 */
export function Arrow({ d, danger, changed, dashed, bold, head = true, label }: ArrowProps) {
  const draw = changed && !dashed;
  // Changed pointers draw themselves in from the source (native pathLength=1 lets
  // a 1-unit dash cover the whole path); others simply fade in.
  const anim = draw
    ? {
        pathLength: 1,
        strokeDasharray: '1 1',
        initial: { d, strokeDashoffset: 1, opacity: 1 },
        animate: { d, strokeDashoffset: 0, opacity: 1 },
      }
    : {
        strokeDasharray: dashed ? '11 7' : undefined,
        initial: { d, opacity: 0 },
        animate: { d, opacity: 1 },
      };
  const transition = {
    d: { duration: 0.55, ease: 'easeInOut' as const },
    strokeDashoffset: { duration: 0.6, ease: 'easeOut' as const },
    opacity: { duration: 0.3 },
  };
  return (
    <motion.g
      aria-label={label}
      animate={{ opacity: danger ? [1, 0.35, 1] : 1 }}
      transition={danger ? { duration: 0.9, repeat: Infinity } : { duration: 0.2 }}
    >
      <motion.path {...anim} transition={transition} fill="none" stroke={C.ink} strokeWidth={bold ? 12 : changed ? 7.5 : 6} strokeLinecap="butt" />
      <motion.path
        {...anim}
        transition={transition}
        fill="none"
        stroke={danger ? C.danger : C.pointer}
        strokeWidth={bold ? 8 : changed ? 4.5 : 3.5}
        strokeLinecap="butt"
        markerEnd={head ? `url(#${danger ? 'ah-danger' : bold ? 'ah-bold' : 'ah'})` : undefined}
      />
    </motion.g>
  );
}

/** A NULL pointer: a short arrow that ends in the word "NULL". */
export function NullArrow({ x, y, dx, dy, changed }: { x: number; y: number; dx: number; dy: number; changed?: boolean }) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const ex = x + dx;
  const ey = y + dy;
  const anchor = ux > 0.4 ? 'start' : ux < -0.4 ? 'end' : 'middle';
  const tx = ex + ux * 6;
  const ty = ey + (Math.abs(uy) > 0.6 ? uy * 14 + 4 : 4.5);
  return (
    <g>
      <Arrow key={changed ? 'c' : 's'} d={`M ${x} ${y} L ${ex.toFixed(1)} ${ey.toFixed(1)}`} changed={changed} />
      <text x={tx} y={ty} textAnchor={anchor} fontSize={12} fontWeight={700} fontFamily={MONO} fill={C.ink}>
        NULL
      </text>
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
