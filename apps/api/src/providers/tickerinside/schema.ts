import { TypeCompiler } from "@sinclair/typebox/compiler";
import { t } from "elysia";

/** The parts of a fund file this plugin reads. */
export const fund = TypeCompiler.Compile(
  t.Object({
    /** Null for a fund without a page of its own. The web app links to it. */
    page_url: t.Nullable(t.String({ pattern: "^https://" })),
    holdings_as_of: t.String({ pattern: String.raw`^\d{4}-\d{2}-\d{2}$` }),
    /**
     * Tickers in `holdings` that are a foreign company's own, where the same ticker in the US is
     * another company. Not there, or null, for most funds, and normally empty.
     */
    abroad: t.Optional(t.Nullable(t.Array(t.String()))),
    /** Weight in percent by ticker. A stock listed abroad carries its market: 7203.JP. */
    holdings: t.Record(t.String(), t.Number()),
  })
);
