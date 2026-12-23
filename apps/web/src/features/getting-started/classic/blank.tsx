import { Bar, Wave } from "@/components/waiting";

import {
  averageClass,
  changeClass,
  performanceBar,
  performanceCounts,
  performanceTop,
  priceClass,
} from "./lines";

export const PERFORMANCE_LABEL = "Avg change";

/** Blank lines are drawn alone among rows that are there, or as part of a row that is not. */
interface BlankProps {
  alone?: boolean;
}

/** A stock's price and its change. */
export const BlankFigures = ({ alone = false }: BlankProps) => (
  <>
    <span className={priceClass}>
      <Bar late={alone} className="w-16" />
    </span>
    <span className={changeClass}>
      <Bar late={alone} className="w-11" />
    </span>
  </>
);

/** How a category did: all of it but the label. */
export const BlankPerformance = ({ alone = false }: BlankProps) => {
  const Part = alone ? Wave : "span";

  return (
    <>
      <span className={performanceTop}>
        {PERFORMANCE_LABEL}
        <span className={averageClass}>
          <Part className="inline-block">
            <Bar late={alone} className="w-14" />
          </Part>
        </span>
      </span>
      <Part className={performanceBar}>
        <Bar late={alone} className="h-auto grow" />
      </Part>
      <Part className={performanceCounts}>
        <span>
          <Bar late={alone} className="w-7" />
        </span>
        <span>
          <Bar late={alone} className="w-10" />
        </span>
      </Part>
    </>
  );
};
