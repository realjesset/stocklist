import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { OnboardingProps } from "../contract";
import { CATEGORIES, changeOf, stocksIn } from "../data";
import type { Stock } from "../data";
import { Tuner } from "./tuner";

import "./tuner.css";

const stations = CATEGORIES.map((topic) => ({
  topic,
  stocks: stocksIn(topic).slice(0, 4),
}));
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
});
const smallPercent = new Intl.NumberFormat("en-US", {
  style: "percent",
  signDisplay: "always",
  maximumSignificantDigits: 2,
});

const formatChange = (change: number | null) => {
  if (change === null) {
    return "—";
  }
  return change !== 0 && Math.abs(change) < 0.0001
    ? smallPercent.format(change)
    : percent.format(change);
};

const StockRow = ({
  checked,
  stock,
  onToggle,
}: {
  checked: boolean;
  stock: Stock;
  onToggle: () => void;
}) => {
  const change = changeOf(stock);
  return (
    <label className="astra-row">
      <span className="astra-company">
        <span>{stock.name}</span>
        <span>{stock.symbol}</span>
      </span>
      <span className="astra-quote">
        <span>{stock.price === null ? "—" : dollars.format(stock.price)}</span>
        <span data-direction={change === null ? undefined : Math.sign(change)}>
          {formatChange(change)}
          <span className="sr-only"> since previous close</span>
        </span>
      </span>
      <span className="astra-check">
        <input type="checkbox" checked={checked} onChange={onToggle} />
        <HugeiconsIcon icon={Tick02Icon} strokeWidth={3} />
      </span>
    </label>
  );
};

const AstraOnboarding = ({ onBack, onDone }: OnboardingProps) => {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Stock[]>([]);
  const [review, setReview] = useState<Stock[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const topicMenu = useRef<HTMLSelectElement>(null);
  const current = stations[index];
  if (!current) {
    return null;
  }
  const { topic, stocks } = current;
  const symbols = new Set(picks.map((stock) => stock.symbol));
  const total = picks.length;
  const summary = `${total} ${total === 1 ? "stock" : "stocks"}`;
  const row = (stock: Stock) => {
    const checked = symbols.has(stock.symbol);
    return (
      <StockRow
        key={stock.symbol}
        checked={checked}
        stock={stock}
        onToggle={() => {
          setPicks(
            checked
              ? picks.filter((item) => item.symbol !== stock.symbol)
              : [...picks, stock]
          );
        }}
      />
    );
  };

  return (
    <main className="astra min-h-(--screen)">
      <div className="astra-content">
        <header>
          <Button
            className="astra-back"
            aria-label="Back to get started"
            variant="ghost"
            onClick={onBack}
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} data-icon="inline-start" />
            <span>Back</span>
          </Button>
          <div className="astra-intro">
            <h1>Build your watchlist</h1>
            <p>Switch topics and tick stocks to follow.</p>
          </div>
          <Button
            className="astra-skip"
            aria-label="Skip and start with an empty watchlist"
            variant="ghost"
            onClick={() => {
              onDone([]);
            }}
          >
            Skip
          </Button>
        </header>
        <Tuner
          menu={topicMenu}
          topic={topic}
          onTune={setIndex}
          marked={stations.map((station) =>
            station.stocks.some((stock) => symbols.has(stock.symbol))
          )}
        />
        <output className="sr-only" aria-atomic="true">
          {topic.name}, {stocks.length} suggestions. {summary} on your
          watchlist.
        </output>
        <fieldset key={topic.id} className="astra-suggestions">
          <legend className="sr-only">Stocks from {topic.name}</legend>
          {stocks.map(row)}
        </fieldset>
        <footer>
          {total === 0 ? (
            <span className="astra-empty">Skip to start empty.</span>
          ) : (
            <button
              type="button"
              className="astra-review"
              aria-haspopup="dialog"
              onClick={() => {
                setReview(picks);
                dialog.current?.showModal();
              }}
            >
              <span key={total}>Review {summary}</span>
              <HugeiconsIcon icon={ArrowUp01Icon} />
            </button>
          )}
          <Button
            size="lg"
            disabled={total === 0}
            onClick={() => {
              onDone([...symbols]);
            }}
          >
            Finish
            <HugeiconsIcon data-icon="inline-end" icon={ArrowRight02Icon} />
          </Button>
        </footer>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="astra-review-title"
        className="astra-sheet"
        onClose={() => {
          if (!total) {
            topicMenu.current?.focus();
          }
          setReview([]);
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="astra-review-title">Your watchlist</h2>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Back to topics"
            onClick={() => dialog.current?.close()}
          >
            <HugeiconsIcon icon={Cancel01Icon} />
          </Button>
        </div>
        <div className="astra-scroll">{review.map(row)}</div>
        <footer>
          <output>{total ? summary : "Empty list"}</output>
          <Button
            size="lg"
            onClick={() => {
              onDone([...symbols]);
            }}
          >
            {total ? "Finish" : "Start empty"}
            <HugeiconsIcon data-icon="inline-end" icon={ArrowRight02Icon} />
          </Button>
        </footer>
      </dialog>
    </main>
  );
};

export default AstraOnboarding;
