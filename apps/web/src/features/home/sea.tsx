import { CREST, CREST_BOX } from "@/features/watchlist/tide/crest";

/** The sea of the first page. The phone draws it again, on the same place. */
export const Sea = () => (
  <div aria-hidden="true" className="home-sea">
    <svg viewBox={CREST_BOX} preserveAspectRatio="none">
      <path d={`${CREST}V16H0Z`} fill="var(--sea)" />
      <path
        d={CREST}
        fill="none"
        stroke="var(--home-ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  </div>
);
