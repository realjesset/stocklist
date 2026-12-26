# Architecture

StockSlop is a Bun monorepo with two apps. The API gets market data from outside providers and passes it on in its own format. The web app draws it.

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages and skins] --> Data[lib/api]
    UI --> Store[Watchlist and theme in localStorage]
  end
  Data -->|HTTP| API[apps/api]
  Data <-->|WebSocket| API
  UI -->|logos| Elbstream
  API -->|REST and stream| Alpaca
  API -->|REST| TickerInside
```

| Folder | What it is |
| --- | --- |
| `apps/api` | Elysia on Bun: stocks, prices, history, news, live trades |
| `apps/web` | React, TanStack Router and Query, Tailwind, three.js |
| `packages/tsconfig` | The TypeScript settings both share |

## API

```text
apps/api/src
├── modules/     Routes: market, categories, health
├── providers/   One folder per data provider, behind contract.ts
├── lib/         In-memory caches
├── openapi/     The API reference at /openapi
└── types.ts     The route types the web app imports
```

**Providers can be swapped.** `providers/contract.ts` defines what a provider must offer. Only its own folder knows its wire format. Settings pick the provider: `MARKET_DATA_PROVIDER` and `CATEGORY_PROVIDER`. To add one, such as a simulated market, implement the contract in a new folder and list it in `providers/index.ts`. Two categories, ETFs and Bonds, are lists in the code and ask no provider.

**Provider failures have one shape.** A provider throws `ProviderError` with a code. The API answers with a matching status, the code and a message. One category that cannot be loaded does not fail the others: it comes back with `stocks: null`.

**There is no database.** The stock list, categories and history are kept in memory and loaded again when they get old. A failed refresh of the stock list or a category keeps the old one.

| Route             | Answers with                              |
| ----------------- | ----------------------------------------- |
| `/api/stocks`     | Stocks by text or by symbol               |
| `/api/snapshots`  | Last price and previous close             |
| `/api/history`    | Chart bars for 1D, 1W, 1M, 3M, 1Y and 5Y  |
| `/api/news`       | Headlines of the past week, in pages      |
| `/api/categories` | Categories, each with up to twelve stocks |
| `/api/market`     | Live trades, over a WebSocket             |
| `/api/health`     | That the API is up. It needs no key       |

## Live prices

```mermaid
sequenceDiagram
  participant W as Web app
  participant R as API relay
  participant A as Alpaca
  W->>R: subscribe to the stocks in view
  R->>A: one stream, shared by all clients
  A-->>R: trades
  R-->>W: trades of its own stocks
  Note over W: drawn at most twice a second
```

- **One upstream stream.** Alpaca's free plan allows one connection and 30 stocks. `relay.ts` shares it between all clients and tells each one which of its stocks are live.
- **Only what is seen.** The web app asks for the stocks in view, and for others as they scroll in. It disconnects while the tab is hidden.
- **Prices do not depend on it.** Prices are also asked for every minute over HTTP. A stock over the limit, or a stream that is down, gets its price that way.
- **It recovers from a lost connection.** Both connections retry with a growing, random wait. A missing or wrong key, or a plan without the feed, is final: the API stops trying and tells the clients why.

## Web app

```text
apps/web/src
├── routes/      Addresses and what to load ahead, little else
├── features/    One folder per part of the product
├── components/  What several features draw
└── lib/         Data, stores and helpers, without pages
```

| Feature           | What it is                                              |
| ----------------- | ------------------------------------------------------- |
| `home`            | The start page with a phone to try. Its data is made up |
| `getting-started` | Picking categories, then stocks                         |
| `watchlist`       | The followed stocks                                     |
| `stock`           | One stock: price, chart, ranges, and its drawer         |
| `search`          | Finding any US stock or ETF                             |
| `news`            | News about the followed stocks                          |

### Where state lives

| State | Place | Why |
| --- | --- | --- |
| Answers of the API | TanStack Query, `lib/api/queries.ts` | One entry per kind of request, with its lifetime |
| Live trades | `lib/api/live-prices.ts` | Too frequent for the query cache |
| Watchlist | `lib/watchlist/store.ts` | Kept in localStorage, synced across tabs |
| Theme | `lib/theme/store.ts` | Kept in localStorage, set before first paint |
| Open stock, range, chart kind | The address | Can be linked. On a phone, Back closes the open stock |

Types run from the API to the page: the web app imports the API's route types through Eden, so a changed route is a type error in the page that uses it.

### Two skins

`classic` is the plain design and the default. `orbit` is the playful one: a 3D carousel, cards to swipe, and a watchlist where gains float and losses sink. A feature loads its data once and hands it to the skin that is on. three.js is imported only when `orbit` needs it.

### Slow devices

`lib/effects` gives a device one of three tiers: high, mid or low. A device with poor hints is measured before the scene shows. After that, dropped frames lower the tier. All the numbers are in `tuning.ts`. Add `?effects=low` to an address to hold a tier, and `?effects=auto` to let go. Reduced motion is respected on its own.

## Checks

Tests sit next to the code they test, as `*.test.ts`, and need no key or network. They cover the logic: caching, search order, history, layout, gestures and device grading. Pages have no committed tests: for each change an agent drives them in headless Chromium, and the human tries them before the merge. CI runs lint, types, tests and the build.

## Known limits

- **Local only.** The API listens on `127.0.0.1`, because Alpaca's terms do not allow serving its data to others. A public version needs a data licence.
- **30 live stocks at once**, for all clients together.
- **Market hours.** Nothing trades at night, at weekends or on holidays, so prices stand still then. There is no simulated market.
- **Prices from IEX only.** Current prices, live and over HTTP, are trades on one exchange. Quiet stocks update rarely, and a stock with no trade there has no price. Chart bars and the previous close come from all exchanges, about 15 minutes late.
- **Logos from Elbstream.** The browser loads each logo from that service by its symbol. Where none loads, the start of the symbol stands in.
- **No accounts.** A watchlist belongs to one browser and holds up to 200 stocks.
