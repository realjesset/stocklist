import {
  ArrowDown01Icon,
  ArrowLeft02Icon,
  ArrowRight02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Ref } from "react";

import { CATEGORIES } from "../data";
import type { Category } from "../data";
import { Illustration } from "./art";

const count = CATEGORIES.length;

const Tuner = ({
  marked,
  menu,
  topic,
  onTune,
}: {
  marked: boolean[];
  menu: Ref<HTMLSelectElement>;
  topic: Category;
  onTune: (index: number) => void;
}) => {
  const index = CATEGORIES.indexOf(topic);
  const previous = (index + count - 1) % count;
  const next = (index + 1) % count;
  const size = topic.name.length;

  return (
    <section className="astra-radio" aria-label="Browse topics">
      <div className="astra-display">
        <label className="astra-tune">
          <span>
            Topic {index + 1} of {count}
          </span>
          <span
            className="astra-topic"
            key={topic.id}
            data-long={size > 19}
            data-medium={size > 7}
          >
            {topic.name}
            <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} />
          </span>
          <select
            ref={menu}
            aria-label="Choose a topic"
            value={index}
            onChange={(event) => {
              onTune(Number(event.currentTarget.value));
            }}
          >
            {CATEGORIES.map(({ id, name }, number) => (
              <option key={id} value={number}>
                {name}
                {marked[number] === true ? " (selected stocks)" : ""}
              </option>
            ))}
          </select>
        </label>
        <Illustration key={topic.id} topic={topic.id} />
      </div>
      <div className="astra-band">
        <button
          type="button"
          aria-label={`Previous topic, ${CATEGORIES[previous]?.name}`}
          onClick={() => {
            onTune(previous);
          }}
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} />
        </button>
        <div className="astra-window">
          <div
            className="astra-scale"
            style={{
              translate: `clamp(var(--limit), calc(var(--interval) * ${index} + var(--offset)), 0%)`,
            }}
          >
            {CATEGORIES.map(({ id, name }, number) => (
              <button
                key={id}
                title={name}
                type="button"
                tabIndex={index === number ? 0 : -1}
                aria-label={`Topic ${number + 1}, ${name}${marked[number] === true ? ", contains selected stocks" : ""}`}
                aria-current={number === index ? "true" : undefined}
                onClick={() => {
                  onTune(number);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                    event.preventDefault();
                    const target = event.key === "ArrowLeft" ? previous : next;
                    onTune(target);
                    const buttons =
                      event.currentTarget.parentElement?.querySelectorAll(
                        "button"
                      );
                    buttons?.[target]?.focus({ preventScroll: true });
                  }
                }}
              >
                <svg
                  viewBox="0 0 50 24"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 12v7m10-7v7m20-7v7m10-7v7"
                    stroke="currentColor"
                    opacity=".45"
                  />
                  {marked[number] === true ? (
                    <path
                      className="astra-saved"
                      d="m19 13 4 4 8-9"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="3"
                    />
                  ) : (
                    <path d="M25 4v15" stroke="currentColor" strokeWidth="2" />
                  )}
                </svg>
                {String(number + 1).padStart(2, "0")}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-label={`Next topic, ${CATEGORIES[next]?.name}`}
          onClick={() => {
            onTune(next);
          }}
        >
          <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
        </button>
      </div>
    </section>
  );
};

export { Tuner };
