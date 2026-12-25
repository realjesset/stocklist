import { vars } from "@/features/getting-started/orbit/looks";

const COUNT = 6;

/**
 * A few bubbles from the bottom for every letter that is typed. They are only there for the best
 * tier (dive.css), and start over with another `key`.
 */
export const Bubbles = ({ seed }: { seed: number }) =>
  seed > 0 && (
    <div
      aria-hidden="true"
      className="dive-bubbles pointer-events-none absolute inset-0 overflow-hidden"
    >
      {Array.from({ length: COUNT }, (_, index) => {
        // Somewhere else for every letter, and never at random: the same text looks the same.
        const spread = (index * 37 + seed * 23) % 100;
        return (
          <span
            key={index}
            style={vars({
              "--size": `${0.75 + ((index * 5 + seed) % 7) * 0.35}rem`,
              "--wait": `${index * 60}ms`,
              left: `${spread}%`,
            })}
            className="absolute bottom-0 rounded-full"
          />
        );
      })}
    </div>
  );
