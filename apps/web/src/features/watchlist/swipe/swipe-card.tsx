import "./swipe.css";
import type { ReactNode } from "react";

/**
 * A card with the button behind it that removes it. What moves is found by `data-part` (row.ts),
 * and nothing here changes while it does.
 */
export const SwipeCard = ({
  children,
  name,
}: {
  children: ReactNode;
  /** Of the stock, for whoever cannot see which card the button belongs to. */
  name: string;
}) => (
  <>
    <div data-part="tray" className="unwatch-tray">
      <div data-part="hot" className="unwatch-hot" />
    </div>
    <div data-part="card" className="unwatch-card border bg-card">
      {children}
    </div>
    <button
      type="button"
      data-part="remove"
      aria-label={`Remove ${name}`}
      className="unwatch-remove"
    >
      <span data-part="disc" className="unwatch-disc">
        <span data-part="face" className="unwatch-face">
          <span data-part="bar" className="unwatch-bar" />
          <span data-part="mouth" className="unwatch-mouth" />
        </span>
      </span>
    </button>
  </>
);
