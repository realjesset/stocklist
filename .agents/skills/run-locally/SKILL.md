---
name: run-locally
description: Sets up and runs StockSlop on someone's own machine. Asks for the environment variables and ports first, then installs, writes apps/api/.env, starts the API and the web app, and checks that stocks and prices load. Use when asked to run, start, install or set up this project locally, or when it runs but shows no stocks or prices.
---

# Run StockSlop locally

Two processes: the API (`apps/api`, Bun) and the web app (`apps/web`, Vite). The browser reaches the API through the web app, which forwards `/api` to it.

Is it already running, but stocks or prices are missing? Start nothing new. Go to step 5 with the web port it runs on.

## 1. Look before you ask

Run these from the root of the repo. They change nothing.

- `bun --version` and `node --version`. What is needed is in `package.json`: `packageManager` for Bun (that version or newer) and `engines` for Node.
- Whether `apps/api/.env` exists. Never open or print it: it may hold a key. The commands below are the only way to look into it.
- Which settings have a value, in the file and in the shell. This prints names only, never a value:

  ```sh
  for name in PORT MARKET_DATA_PROVIDER CATEGORY_PROVIDER ALPACA_API_KEY_ID ALPACA_API_SECRET_KEY; do
    if grep -Eqs "^$name=[\"']?[^\"'[:space:]]" apps/api/.env; then echo "$name: set in the file"; fi
    if printenv "$name" > /dev/null; then echo "$name: set in the shell"; fi
  done
  ```

- The API port, which is not a secret. The first line reads it from the file, the second from the shell:

  ```sh
  sed -n 's/^PORT=\([0-9]*\).*/\1/p' apps/api/.env
  printenv PORT
  ```

- Whether that port (3000 if none is set) and 5173 are free.

If Bun or Node is missing or too old, say so and ask before you install or upgrade it.

## 2. Ask

Ask all of this in one message, with the defaults, and wait for the answers. Leave out what `apps/api/.env` already answers, but say that you will use it as it is.

1. **Alpaca API key.** Do you have a key ID and secret for a paper trading account? If not: sign up at <https://app.alpaca.markets>, switch to the Paper account and create a key under API Keys. It is free.
2. **How to enter the key.** Do you want to put it into `apps/api/.env` yourself (recommended: it stays out of this chat), or give it to me to write there?
3. **API port.** Default 3000.
4. **Web port.** Default 5173.
5. **How to run it.** For development, with live reload (default), or as a built version, to check the build?
6. **Settings from the shell.** Only if step 1 found any set in the shell: they win over the file. Use the shell's or the file's?

The two ports must differ. If a port is taken, say so and suggest a free one, and check any port they name before you go on. Never stop a process that you did not start.

`MARKET_DATA_PROVIDER` and `CATEGORY_PROVIDER` need no question: `alpaca` and `tickerinside` are the only choices.

## 3. Set up

```sh
bun install --frozen-lockfile
```

If `apps/api/.env` does not exist, copy `apps/api/.env.example` to it. If it exists, change only the lines that were agreed on, and still do not open it.

| Variable                | Value                       |
| ----------------------- | --------------------------- |
| `PORT`                  | The API port                |
| `MARKET_DATA_PROVIDER`  | `alpaca`                    |
| `CATEGORY_PROVIDER`     | `tickerinside`              |
| `ALPACA_API_KEY_ID`     | The key ID                  |
| `ALPACA_API_SECRET_KEY` | The secret key, not printed |

This sets the API port without showing the file. It changes the line, or adds it if it is missing:

```sh
new=$(awk -v port=<api-port> '/^PORT=/ { $0 = "PORT=" port; seen = 1 } { print } END { if (!seen) print "PORT=" port }' apps/api/.env) &&
  printf '%s\n' "$new" > apps/api/.env
```

The web app reads the API port from this file too.

If they enter the key themselves, wait until they say it is there. If they gave it to you, write it with your file-editing tool, not with a shell command.

`.env` is ignored by git. Keep it that way, and never put a key in another file, a commit or a command.

## 4. Start

Keep what you start running in the background. Start the two separately and give the web port every time. With `--strictPort` the web app stops if its port is taken. Without it, it moves to the next port and the check in step 5 asks the wrong one.

`bun run dev` is for a person at a terminal: it opens a full-screen view and lets the web port move. Do not use it here.

**Development:**

```sh
bun run --cwd apps/api dev
bun run --cwd apps/web dev --port <web-port> --strictPort
```

**Built version:**

```sh
bun run build
bun run --cwd apps/api start
bun run --cwd apps/web preview --port <web-port> --strictPort
```

A setting from the shell that should come from the file needs `env -u` in front of each command that starts the API or the web app. An `unset` may not last until the next command.

```sh
env -u PORT bun run --cwd apps/api dev
```

## 5. Check

Wait until both say that they are listening. Then ask through the web app for a stock and for its price:

```sh
curl -sS -w '\nHTTP %{http_code}\n' "http://localhost:<web-port>/api/stocks?symbols=AAPL"
curl -sS -w '\nHTTP %{http_code}\n' "http://localhost:<web-port>/api/snapshots?symbols=AAPL"
```

It works when both answer `HTTP 200`, the first with one stock, `AAPL`, and the second with a `price`. Both are needed. The stock list is the only one that asks Alpaca's Paper address, so a key from a live account gets a price and no stocks. `/api/health` is not enough: it answers `ok` without a key.

An error from the API has a `code` and a `message`. Read the `message` first: it names what failed.

| What you see | What to do |
| --- | --- |
| `not_configured` | A key is missing in `apps/api/.env`. Add it and restart the API. |
| `unauthorized` | Alpaca refused the key. Check that it is from the Paper account and was copied in full. |
| `rate_limited` | Alpaca allows no more requests for now. Wait a minute and try again. |
| `unavailable` | Alpaca did not answer as expected. The key is not the cause. Check the network and try again later. |
| `HTTP 502` and nothing else, or no answer | The API is not running, or `PORT` changed since the web app started. Restart both. |
| The API or the web app says the port is in use | Ask for another port. |
| A category in `/api/categories` has `"stocks": null` | TickerInside, which lists the categories and needs no key, did not answer. Try again in a minute. |

## 6. Hand over

Tell them the address of the web app, the address of the API reference (`http://localhost:<api-port>/openapi`), and how to stop both.

The API only listens on this machine. Leave it like that, and do not start the web app with `--host`, which would pass the API on to the network. Alpaca's terms do not allow serving its data to others.
