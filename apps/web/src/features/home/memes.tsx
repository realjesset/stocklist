import type { ReactNode } from "react";

/* The pictures of the phone's news, all drawn here. */

const INK = "#1b1712";
const CREAM = "#fff4dc";
const line = {
  fill: "none",
  stroke: INK,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 3,
} as const;

/** The robot of the page, with its middle at 0, 0. */
const Robot = ({ children }: { children: ReactNode }) => (
  <g>
    <path d="M0-20v-8" {...line} />
    <circle cy={-31} r={4} fill="#ff9f25" stroke={INK} strokeWidth={2} />
    <rect
      x={-28}
      y={-21}
      width={56}
      height={42}
      rx={15}
      fill="#8973ff"
      stroke={INK}
      strokeWidth={2.5}
    />
    <rect x={-21} y={-14} width={42} height={28} rx={10} fill="#18214a" />
    <g fill="none" stroke="#5affdc" strokeLinecap="round" strokeWidth={3.5}>
      {children}
    </g>
  </g>
);
const HAPPY = "M-9-5v6M9-5v6M-5 6q5 4 10 0";
const WORRIED = "M-9-4v3M9-4v3M-5 8q5-5 10 0";
const DEAD = "M-12-5l6 6M-6-5l-6 6M6-5l6 6M12-5l-6 6M-4 8h8";

/** Buys at the top, sells at the bottom. */
export const Timing = () => (
  <>
    <rect width={320} height={180} fill="#b4e83c" />
    <path
      d="M16 136L58 112 92 122 148 44 196 96 226 84 292 146"
      {...line}
      strokeWidth={7}
    />
    <circle
      cx={148}
      cy={44}
      r={11}
      fill="#ff5533"
      stroke={INK}
      strokeWidth={3}
    />
    <circle
      cx={292}
      cy={146}
      r={11}
      fill="#ff5533"
      stroke={INK}
      strokeWidth={3}
    />
    <g transform="translate(232 62) rotate(8)">
      <Robot>
        <path d={HAPPY} />
      </Robot>
    </g>
  </>
);

/** All is well, up to the eyes in water. */
export const Correction = () => (
  <>
    <rect width={320} height={180} fill="#ff9c40" />
    <circle
      cx={262}
      cy={52}
      r={24}
      fill="#ffe040"
      stroke={INK}
      strokeWidth={3}
    />
    <g transform="translate(150 98) rotate(-9) scale(1.45)">
      <Robot>
        <path d={HAPPY} />
      </Robot>
    </g>
    <path
      d="M-4 118q20-14 41 0t41 0 41 0 41 0 41 0 41 0 41 0 41 0V184H-4Z"
      fill="#1c30c0"
      stroke={INK}
      strokeWidth={3}
    />
  </>
);

/** One slice. */
export const Portfolio = () => (
  <>
    <rect width={320} height={180} fill="#ff8cb4" />
    <circle
      cx={110}
      cy={92}
      r={52}
      fill="#1c30c0"
      stroke={INK}
      strokeWidth={3}
    />
    <path d="M110 92V40" stroke={CREAM} strokeWidth={3} />
    {[0, 1, 2, 3].map((row) => (
      <g key={row} transform={`translate(188 ${54 + row * 24})`}>
        <rect
          width={14}
          height={14}
          rx={4}
          fill="#1c30c0"
          stroke={INK}
          strokeWidth={2}
        />
        <rect x={24} y={3} width={72 - row * 9} height={8} rx={4} fill={INK} />
      </g>
    ))}
  </>
);

/** Up, or down. */
export const Analyst = () => (
  <>
    <rect width={320} height={180} fill="#74acff" />
    <g transform="translate(160 100) scale(1.35)">
      <Robot>
        <path d={WORRIED} />
      </Robot>
    </g>
    <path
      d="M62 138V56M36 82l26-28 26 28"
      {...line}
      stroke="#0b5c2c"
      strokeWidth={13}
    />
    <path
      d="M258 54v82M232 110l26 28 26-28"
      {...line}
      stroke="#a01c00"
      strokeWidth={13}
    />
  </>
);

/** Three in the morning. */
export const Patience = () => (
  <>
    <rect width={320} height={180} fill="#300c68" />
    <path d="M268 30a24 24 0 1 0 18 38 20 20 0 0 1-18-38Z" fill="#ffe894" />
    <g transform="translate(118 88) scale(1.45)">
      <Robot>
        <path d={DEAD} />
      </Robot>
    </g>
    <path d="M192 76l-34 8v24l34 34Z" fill="#5affdc" opacity={0.35} />
    <rect
      x={190}
      y={70}
      width={42}
      height={74}
      rx={9}
      fill={INK}
      stroke={CREAM}
      strokeWidth={3}
    />
    <path
      d="M199 96l8 8 6-5 10 18"
      fill="none"
      stroke="#ff8a5c"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={4}
    />
  </>
);

/** It got most of the way. */
export const Moonshot = () => (
  <>
    <rect width={320} height={180} fill="#081440" />
    <circle cx={270} cy={48} r={30} fill="#ffe894" />
    <circle cx={260} cy={42} r={6} fill="#e4c498" />
    <circle cx={280} cy={58} r={8} fill="#e4c498" />
    <path
      d="M24 150Q110 34 186 62T214 118"
      fill="none"
      stroke={CREAM}
      strokeDasharray="3 10"
      strokeLinecap="round"
      strokeWidth={4}
    />
    <g
      transform="translate(217 126) rotate(168)"
      stroke={INK}
      strokeWidth={2.5}
    >
      <path d="M-13 14l-10 14h12ZM13 14l10 14H11Z" fill="#ff5533" />
      <path d="M0-34q20 20 13 58h-26q-7-38 13-58Z" fill={CREAM} />
      <circle cy={-4} r={6} fill="#74acff" />
    </g>
  </>
);
