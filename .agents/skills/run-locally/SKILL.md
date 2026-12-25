---
name: run-locally
description: Sets up and runs Stocklist on someone's own machine. Asks for the environment variables and ports first, then installs, writes apps/api/.env, starts the API and the web app, and checks that prices load. Use when asked to run, start, install or set up this project locally, or when it runs but shows no stocks or prices.
---

# Run Stocklist locally

Two processes: the API (`apps/api`, Bun) and the web app (`apps/web`, Vite). The browser only talks to the web app, which forwards `/api` to the API.

## 1. Look before you ask

Run these from the root of the repo. They change nothing.

- `bun --version`: 1.4.5 or newer. `node --version`: 24.15 or newer, or 22.22.2 and up within 22.
- Whether `apps/api/.env` exists, and which variables in it have a value. Never print the values.
- Whether ports 3000 and 5173 are free.

If Bun or Node is missing or too old, say so and ask before you install or upgrade it.

## 2. Ask

Ask all of this in one message, with the defaults, and wait for the answers. Leave out what `apps/api/.env` already answers, but say that you will use it as it is.

1. **Alpaca API key.** Do you have a key ID and secret for a paper trading account? If not: sign up at <https://app.alpaca.markets>, switch to the Paper account and create a key under API Keys. It is free.
2. **How to enter the key.** Do you want to put it into `apps/api/.env` yourself (recommended: it stays out of this chat), or give it to me to write there?
3. **API port.** Default 3000.
4. **Web port.** Default 5173.
5. **How to run it.** For development, with live reload (default), or as a production build?

If a default port is taken, say so and suggest a free one. Never stop a process that you did not start.

`MARKET_DATA_PROVIDER` and `CATEGORY_PROVIDER` need no question: `alpaca` and `tickerinside` are the only choices.

## 3. Set up

```sh
bun install --frozen-lockfile
```

If `apps/api/.env` does not exist, copy `apps/api/.env.example` to it. If it exists, change only the lines that were agreed on.

| Variable                | Value                       |
| ----------------------- | --------------------------- |
| `PORT`                  | The API port                |
| `MARKET_DATA_PROVIDER`  | `alpaca`                    |
| `CATEGORY_PROVIDER`     | `tickerinside`              |
| `ALPACA_API_KEY_ID`     | The key ID                  |
| `ALPACA_API_SECRET_KEY` | The secret key, not printed |

The web app reads the API port from this file too. A `PORT` set in the shell overrides it, so unset that first.

If they enter the key themselves, wait until they say it is there.

`.env` is ignored by git. Keep it that way, and never put a key in another file, a commit or a command.

## 4. Start

Keep what you start running in the background.

**Development, default web port:**

```sh
bun run dev
```

**Development, another web port:** start the two separately.

```sh
bun run --cwd apps/api dev
bun run --cwd apps/web dev --port <web-port> --strictPort
```

**Production build:**

```sh
bun run build
bun run --cwd apps/api start
bun run --cwd apps/web preview --port <web-port> --strictPort
```

## 5. Check

Ask for a price through the web app:

```sh
curl "http://localhost:<web-port>/api/snapshots?symbols=AAPL"
```

A list with a `price` for `AAPL` means that everything works. `/api/health` is not enough: it answers `ok` without a key.

| What you see | What to do |
| --- | --- |
| `not_configured` | A key is missing in `apps/api/.env`. Add it and restart the API. |
| Another error from Alpaca | Check that the key is from the Paper account and was copied in full. |
| An error from the proxy, or no answer | The API is not running, or `PORT` changed since the web app started. |
| The web app says the port is in use | Ask for another web port. |

## 6. Hand over

Tell them the address of the web app, the address of the API reference (`http://localhost:<api-port>/openapi`), and how to stop both.

The API only listens on this machine. Leave it like that: Alpaca's terms do not allow serving its data to others.
