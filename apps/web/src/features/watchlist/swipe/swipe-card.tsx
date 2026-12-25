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
    <div data-part="tray" className="swipe-tray">
      <div data-part="hot" className="swipe-hot" />
    </div>
    <div data-part="card" className="swipe-card border bg-card">
      {children}
    </div>
    <button
      type="button"
      data-part="remove"
      aria-label={`Remove ${name}`}
      className="swipe-remove"
    >
      <span data-part="disc" className="swipe-disc">
        <span data-part="face" className="swipe-face">
          <span data-part="bar" className="swipe-bar" />
          <span data-part="mouth" className="swipe-mouth" />
        </span>
      </span>
    </button>
  </>
);
