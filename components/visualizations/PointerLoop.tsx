'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { hex } from '@/lib/addresses';
import { Arrow, ArrowDefs, C, MONO } from './svg';

const N = 6;
const BASE = 0x7ffe1a20;
const SIZE = 500;
const CENTER = SIZE / 2;
const R = 188;
const CW = 118;
const CH = 70;

const cells = Array.from({ length: N }, (_, i) => {
  const angle = (-90 + (360 / N) * i) * (Math.PI / 180);
  return {
    i,
    addr: BASE + 8 * i,
    cx: CENTER + R * Math.cos(angle),
    cy: CENTER + R * Math.sin(angle),
  };
});
const nextOf = (i: number) => (i + 1) % N;

/** Point where the ray from a box centre toward (tx, ty) leaves the box (plus a small gap). */
function edgePoint(cx: number, cy: number, tx: number, ty: number, gap = 6) {
  const dx = tx - cx;
  const dy = ty - cy;
  const scale = Math.min((CW / 2 + gap) / Math.abs(dx || 1e-9), (CH / 2 + gap) / Math.abs(dy || 1e-9));
  return { x: cx + dx * scale, y: cy + dy * scale };
}

/** Curved arrow from cell a to cell b, bulging away from the ring centre. */
function loopPath(a: number, b: number) {
  const A = cells[a];
  const B = cells[b];
  const s = edgePoint(A.cx, A.cy, B.cx, B.cy);
  const e = edgePoint(B.cx, B.cy, A.cx, A.cy);
  const mx = (s.x + e.x) / 2;
  const my = (s.y + e.y) / 2;
  const ox = mx - CENTER;
  const oy = my - CENTER;
  const len = Math.hypot(ox, oy) || 1;
  const bulge = 20;
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} Q ${(mx + (ox / len) * bulge).toFixed(1)} ${(my + (oy / len) * bulge).toFixed(1)}, ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
}

function pArrow(i: number) {
  const { cx, cy } = cells[i];
  const len = Math.hypot(cx - CENTER, cy - CENTER);
  const ux = (cx - CENTER) / len;
  const uy = (cy - CENTER) / len;
  const start = { x: CENTER + ux * 74, y: CENTER + uy * 38 };
  const end = edgePoint(cx, cy, CENTER, CENTER, 4);
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

export function PointerLoop() {
  const [hover, setHover] = useState<number | null>(null);
  const [p, setP] = useState<number | null>(null);
  const [hops, setHops] = useState(0);

  const target = hover !== null ? nextOf(hover) : null;
  const lastHop = p !== null && hops > 0 ? (p - 1 + N) % N : null;

  const explanation =
    hover !== null
      ? `c[${hover}].next stores ${hex(cells[target!].addr)}, which is exactly the address of c[${target}]. A pointer's value is just another variable's address.`
      : p === null
        ? 'Each cell is a struct Cell holding one pointer: the address of the next cell. The last cell points back to the first, closing the loop. Hover or focus a cell, or step through with p.'
        : hops === 0
          ? `p = &c[0]: p holds ${hex(cells[0].addr)}. Dereferencing p (*p) gives us the whole cell c[0].`
          : `p = p->next read the pointer stored inside c[${lastHop}] and copied it into p. p now holds ${hex(cells[p].addr)} (c[${p}]).${
              hops >= N ? ` After ${hops} hops we have gone round the loop ${Math.floor(hops / N)} time(s).` : ''
            }`;

  return (
    <div className="flex flex-col gap-6">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="mx-auto w-full max-w-[500px]"
        role="img"
        aria-label="A ring of six pointer variables, each storing the address of the next, with the last pointing back to the first"
      >
        <ArrowDefs />
        {cells.map(({ i }) => {
          const changed = hover === i || lastHop === i;
          return <Arrow key={`${i}-${changed}`} d={loopPath(i, nextOf(i))} changed={changed} />;
        })}

        {/* p: a pointer variable in the middle that walks the loop */}
        <rect x={CENTER - 72} y={CENTER - 36} width={144} height={72} rx={8} fill={C.paper} stroke={C.ink} strokeWidth={1.5} strokeDasharray={p === null ? '5 4' : undefined} />
        <text x={CENTER} y={CENTER - 11} textAnchor="middle" fontSize={13} fill={C.ink}>
          struct Cell *p
        </text>
        <text x={CENTER} y={CENTER + 15} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={MONO} fill={C.ink}>
          {p === null ? 'uninitialised' : hex(cells[p].addr)}
        </text>
        {p !== null && <Arrow key={`p-${p}`} d={pArrow(p)} changed />}

        {cells.map(({ i, addr, cx, cy }) => {
          const isTarget = target === i || p === i;
          const isHover = hover === i;
          const x = cx - CW / 2;
          const y = cy - CH / 2;
          return (
            <g
              key={i}
              tabIndex={0}
              role="button"
              aria-label={`c[${i}] at ${hex(addr)} stores ${hex(cells[nextOf(i)].addr)}, the address of c[${nextOf(i)}]`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="cursor-pointer outline-none"
            >
              <motion.rect x={x} y={y} width={CW} height={CH} rx={8} fill={C.node} stroke={C.ink} animate={{ strokeWidth: isTarget || isHover ? 3.5 : 1.5 }} />
              <text x={cx} y={y + 18} textAnchor="middle" fontSize={12} fontFamily={MONO} fill={C.ink} textDecoration={target === i ? 'underline' : undefined}>
                {hex(addr)}
              </text>
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize={13} fill={C.ink}>
                c[{i}].next
              </text>
              {isHover && <rect x={x + 7} y={cy + 13} width={CW - 14} height={19} rx={3} fill={C.ink} />}
              <text x={cx} y={cy + 27} textAnchor="middle" fontSize={13} fontFamily={MONO} fontWeight={700} fill={isHover ? C.paper : C.ink}>
                {hex(cells[nextOf(i)].addr)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          className="btn-primary"
          onClick={() => {
            if (p === null) {
              setP(0);
              setHops(0);
            } else {
              setP(nextOf(p));
              setHops((h) => h + 1);
            }
          }}
        >
          {p === null ? 'p = &c[0]' : 'Step: p = p->next'}
        </button>
        <button className="btn-secondary" onClick={() => { setP(null); setHops(0); }} disabled={p === null}>
          Reset p
        </button>
      </div>
      <p aria-live="polite" className="min-h-[3.5rem] text-center text-sm leading-relaxed">
        {explanation}
      </p>
    </div>
  );
}
