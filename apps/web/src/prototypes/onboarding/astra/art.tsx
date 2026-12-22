import { useId } from "react";

// The dial's illustrations share an 80 by 64 drawing area and three inks.
const pictures: Record<string, React.ReactNode> = {
  ai: (
    <>
      <path d="M38 8h4v12h-4zM6 31h68v12H6z" />
      <circle cx="40" cy="7" r="5" className="astra-gold" />
      <rect x="12" y="16" width="56" height="40" rx="14" />
      <rect
        x="18"
        y="25"
        width="44"
        height="23"
        rx="10"
        className="astra-cut"
      />
      <rect x="26" y="31" width="4" height="8" rx="2" />
      <rect x="50" y="31" width="4" height="8" rx="2" />
      <path
        d="M35 38q5 7 10 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  chips: (
    <>
      <path
        d="M24 2v60m11-60v60M46 2v60M57 2v60M10 16h60M10 27h60M10 38h60M10 49h60"
        stroke="currentColor"
        strokeWidth="4"
      />
      <rect x="15" y="7" width="50" height="50" rx="6" />
      <rect x="22" y="14" width="36" height="36" rx="3" className="astra-cut" />
      <path d="M26 18h28v28H26z" />
      <path d="M30 22h7v7h-7z" className="astra-cut" />
    </>
  ),
  "tech-giants": (
    <>
      <rect x="9" y="8" width="62" height="42" rx="5" />
      <path d="M14 13h52v31H14z" className="astra-cut" />
      <path d="M33 49h14l3 7h8v3H22v-3h8zM28 18l22 12-10 2 5 7-4 2-5-8-6 6z" />
    </>
  ),
  cybersecurity: (
    <>
      <path d="M40 2Q30 9 14 11v14q0 24 26 37 26-13 26-37V11Q50 9 40 2" />
      <path
        d="M40 9v46q20-11 20-30v-9Q48 14 40 9"
        className="astra-cut"
        opacity=".32"
      />
      <circle cx="40" cy="26" r="7" className="astra-cut" />
      <path d="M38 26h4l3 16H35z" className="astra-cut" />
    </>
  ),
  healthcare: (
    <>
      <path d="M40 59 13 32C-5 11 23-7 40 14 57-7 85 11 67 32z" />
      <path d="M36 19h8v8h8v8h-8v8h-8v-8h-8v-8h8z" className="astra-cut" />
    </>
  ),
  biotech: (
    <g transform="rotate(30 40 32)" stroke="currentColor" fill="none">
      <path
        d="M24 0C24 32 56 32 56 64M56 0C56 32 24 32 24 64"
        strokeWidth="6"
      />
      <path
        d="M24 5h32M26 14h28M32 23h16M32 41h16M26 50h28M24 59h32"
        strokeWidth="3"
      />
    </g>
  ),
  finance: (
    <>
      <path d="M40 4 8 19v4h64v-4zM12 50h56v4H12zM7 56h66v4H7zM16 26h7v21h-7zM30 26h7v21h-7zM43 26h7v21h-7zM57 26h7v21h-7z" />
      <circle cx="40" cy="15" r="4" className="astra-cut" />
    </>
  ),
  "everyday-brands": (
    <>
      <path
        d="M28 29V17a12 12 0 0 1 24 0v12"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
      />
      <path d="M16 19h48l5 40H11z" />
      <path
        d="m29 37 8 8 15-15"
        stroke="var(--face)"
        strokeWidth="5"
        fill="none"
      />
    </>
  ),
  dividends: (
    <path
      fillRule="evenodd"
      d="M9 38h32v6H9zM9 46h32v6H9zM9 54h32v6H9zM45 46h27v6H45zM45 54h27v6H45zM64 21a18 18 0 1 1-36 0 18 18 0 0 1 36 0M46 10l-8 11 8 11 8-11z"
    />
  ),
  "electric-cars": (
    <>
      <path d="M4 45V31l11-4 10-13h28l12 13 11 4v14z" />
      <path d="m22 27 6-9h9v9zm20 0v-9h9l8 9z" className="astra-cut" />
      <g stroke="var(--face)" strokeWidth="3">
        <circle cx="20" cy="45" r="9" />
        <circle cx="60" cy="45" r="9" />
      </g>
    </>
  ),
  gaming: (
    <>
      <path d="M19 13q-8 0-10 11L4 45q0 16 12 9l13-12h22l13 12q12 7 12-9l-5-21q-2-11-10-11z" />
      <path d="M20 19h6v7h7v6h-7v7h-6v-7h-7v-6h7z" className="astra-cut" />
      <circle cx="52" cy="33" r="4" className="astra-cut" />
      <circle cx="61" cy="25" r="4" className="astra-cut" />
    </>
  ),
  defense: (
    <g transform="rotate(38 40 32)">
      <path d="M28 44q-5-27 12-44 17 17 12 44zM24 30l-7 10v13l8-7zm32 0 7 10v13l-8-7z" />
      <circle cx="40" cy="22" r="6" className="astra-cut" />
      <path d="M33 48h14l-7 16z" className="astra-gold" />
    </g>
  ),
};

const Illustration = ({ topic }: { topic: string }) => {
  const dots = useId();
  const subject = useId();
  return (
    <svg
      aria-hidden="true"
      className="astra-art"
      viewBox="0 0 144 80"
      fill="currentColor"
    >
      <defs>
        <pattern id={dots} patternUnits="userSpaceOnUse" width="4" height="4">
          <path className="astra-cut" d="M0 0h2v2H0zM2 2h2v2H2z" />
        </pattern>
        <clipPath id={subject}>
          <path d="M0 0h80v64H0zM4 0h72v40L4 60z" clipRule="evenodd" />
        </clipPath>
      </defs>
      <g className="astra-satellites">
        <path
          d="M12 24h16M20 16v16M118 55h10m-5-5v10"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          className="astra-gold"
          d="M117 7q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M27 48q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9"
        />
        <path d="M42 7h3v3h-3zM5 44h3v3H5zM106 66h3v3h-3zM137 33h3v3h-3z" />
      </g>
      <g transform="translate(32 8)">
        <g id={`${subject}-art`}>{pictures[topic]}</g>
        <g clipPath={`url(#${subject})`}>
          <use
            href={`#${subject}-art`}
            fill={`url(#${dots})`}
            className="astra-halftone"
          />
        </g>
      </g>
    </svg>
  );
};

export { Illustration };
