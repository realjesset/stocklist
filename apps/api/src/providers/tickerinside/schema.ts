import { TypeCompiler } from "@sinclair/typebox/compiler";
import { t } from "elysia";

/** The parts of a fund file this plugin reads. */
export const fund = TypeCompiler.Compile(
  t.Object({
    /** Null for a fund without a page of its own. */
    page_url: t.Nullable(t.String()),
    holdings_as_of: t.String(),
    /** Weight in percent by ticker. A stock listed abroad carries its market: 7203.JP. */
    holdings: t.Record(t.String(), t.Number(), { minProperties: 1 }),
  })
);
