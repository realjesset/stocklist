import { TypeCompiler } from "@sinclair/typebox/compiler";
import { t } from "elysia";

/*
 * The parts of Alpaca's payloads this plugin reads. Everything Alpaca sends is checked against
 * these, so a change on its side is an error that names the field and not a wrong price.
 */

const trade = {
  p: t.Number(),
  s: t.Number(),
  t: t.String(),
  /** Condition flags. */
  c: t.Optional(t.Nullable(t.Array(t.String()))),
  /** Tape: A is NYSE, B the regional exchanges, C Nasdaq. */
  z: t.String(),
};
const TradeSchema = t.Object(trade);
export type AlpacaTrade = typeof TradeSchema.static;

export const assets = TypeCompiler.Compile(
  t.Array(
    t.Object({ exchange: t.String(), name: t.String(), symbol: t.String() })
  )
);

export const snapshots = TypeCompiler.Compile(
  t.Record(
    t.String(),
    t.Nullable(t.Object({ latestTrade: t.Optional(t.Nullable(TradeSchema)) }))
  )
);

const BarSchema = t.Object({
  o: t.Number(),
  h: t.Number(),
  l: t.Number(),
  c: t.Number(),
  t: t.String(),
});
export type AlpacaBar = typeof BarSchema.static;

export const bars = TypeCompiler.Compile(
  t.Object({
    bars: t.Nullable(t.Record(t.String(), t.Array(BarSchema))),
    next_page_token: t.Nullable(t.String()),
  })
);

/** Trading days. The times are New York's, as in "09:30". */
export const calendar = TypeCompiler.Compile(
  t.Array(t.Object({ date: t.String(), open: t.String(), close: t.String() }))
);

export const news = TypeCompiler.Compile(
  t.Object({
    news: t.Array(
      t.Object({
        id: t.Number(),
        headline: t.String(),
        summary: t.String(),
        source: t.String(),
        url: t.Optional(t.Nullable(t.String())),
        symbols: t.Array(t.String()),
        created_at: t.String(),
        updated_at: t.String(),
      })
    ),
    next_page_token: t.Nullable(t.String()),
  })
);

/** A frame on the trade stream. Which of the messages below each one is, `T` tells. */
export const streamFrame = TypeCompiler.Compile(
  t.Array(t.Object({ T: t.String() }))
);
export const streamTrade = TypeCompiler.Compile(
  t.Object({ T: t.Literal("t"), S: t.String(), ...trade })
);
export const streamSuccess = TypeCompiler.Compile(
  t.Object({ T: t.Literal("success"), msg: t.String() })
);
export const streamError = TypeCompiler.Compile(
  t.Object({ T: t.Literal("error"), code: t.Number(), msg: t.String() })
);
