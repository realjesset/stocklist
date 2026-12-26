# StockSlop

Pick the stocks you care about, then follow their prices, charts and news in one place.

![The stock page: reading a chart, changing its range, switching to candles and opening other stocks](docs/stock-page.gif)

## Run it locally

You need [Bun](https://bun.sh) 1.4.5 or newer, [Node.js](https://nodejs.org) 24.15 or newer (or 22.22.2 and up within 22), and a free [Alpaca](https://app.alpaca.markets) paper trading account for its API key.

```sh
git clone https://github.com/realjesset/stocklist.git
cd stocklist
bun install --frozen-lockfile
cp apps/api/.env.example apps/api/.env
```

Put your key in `apps/api/.env`:

```dotenv
ALPACA_API_KEY_ID=your-key-id
ALPACA_API_SECRET_KEY=your-secret-key
```

Then start it:

```sh
bun run dev
```

Open <http://localhost:5173>. If that port is taken, the web app takes the next one and prints its address. The API runs on port 3000, and its reference is at <http://localhost:3000/openapi>. To use another API port, change `PORT` in the same file and start it again.

### Or have a coding agent do it

Paste this into your agent. It asks for your keys and ports before it starts anything.

```text
Set up and run StockSlop on my machine. If this folder is not the StockSlop repo, clone https://github.com/realjesset/stocklist.git and work inside it. Then read .agents/skills/run-locally/SKILL.md and follow it step by step. Ask me the questions it lists before you install or start anything.
```

## How it is built

- [Architecture](ARCHITECTURE.md): how the parts fit together, and the known limits.
- [AI workflow](docs/ai/README.md): how agents build, test and review every pull request, and where a human decides.

## License

[MIT](LICENSE). It covers the code, not the company logos or the market data, which belong to their owners.
