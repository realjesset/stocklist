# StockSlop

A stock watchlist app: pick stocks, then follow their live prices, charts and news. A Bun monorepo with an Elysia API (`apps/api`) and a React app (`apps/web`). Read `ARCHITECTURE.md` before a change that crosses a folder.

## Commands

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `bun run dev`       | Starts both apps. Agents follow `run-locally` |
| `bun run check`     | Lint and formatting                           |
| `bun run typecheck` | Types of both apps                            |
| `bun run test`      | All tests. For one file: `bun test <file>`    |
| `bun run build`     | Builds both apps                              |

CI runs the last four on every pull request and every push to `main`.

## Skills

They are in `.agents/skills`. Read the one that fits before you start.

| Skill | When |
| --- | --- |
| `no-comment` | Testing, reviewing, writing or changing code |
| `pull-requests` | Opening, updating or merging a PR, with its three model reviews |
| `run-locally` | Setting up or starting the app, or when it shows no prices |

## Rules

- **Data:** only a folder in `apps/api/src/providers` knows a provider's own format. In the web app, only `lib/api` talks to the API.
- **Two skins:** `classic` and `orbit` share their data and state and differ in what they draw. Try a change to shared code in both, in light and dark. `classic` must not load three.js.
- **Every screen:** 320px phones to wide desktops, keyboard, reduced motion, and the low effects tier (`?effects=low`).
- **Secrets:** never print or commit `apps/api/.env`. Look into it and change it only as `run-locally` says.
- **Licence:** the API listens on this machine only, because Alpaca's data may not be served to others. Do not expose it.
- **Merging** is the user's call, for each PR. Never merge because the checks are green.
- **Done** means run: name the checks you ran and their results, and say what you did not test.

<!-- BEGIN:ultracite-agent-rules -->

# Ultracite

This project lints and formats its code with Ultracite, which runs Oxlint + Oxfmt. The linter enforces the rules, so they aren't listed here. Run it and fix what it reports.

## Commands

- `bunx ultracite fix` formats the code and applies the fixes the linter can make itself.
- `bunx ultracite check` reports what's left and changes nothing.
- `bunx ultracite doctor` checks the setup when a command won't run.

`fix` and `check` take file paths, such as `bunx ultracite fix src/app.ts`. Use these commands instead of calling the linter or formatter directly, so the project's config applies.

## After you edit code

1. Run `fix` on the files you changed. Don't format by hand or with another tool.
2. Change the code to resolve whatever it still reports.
3. Run `check` on those files before you call the work done.

Leave problems in code you didn't touch, and say that you saw them.

## Fixing what it reports

- Fix the code, not the report. Write it the way the rule asks. Rewording a comment, renaming something or splitting a string until the rule stops matching isn't a fix.
- Don't add a disable comment, change the lint config, or use `any` or a type assertion to get past a rule, unless you're asked to.
- When a rule reports a bug, such as a promise nobody awaits, fix the behavior instead of hiding it.
- If a fix would change what the code does and that may not be wanted, stop and ask. Adding a hook dependency changes when an effect runs, making a lazy `import()` static changes when a module loads, and hoisting a regex with the `g` flag shares its position between calls.
- If the usual fix doesn't fit, leave the code and say why: a TODO that's still true, a long function that reads clearly from top to bottom, an order the code depends on.
- Make a clickable `<div>` a `<button>` or a link. Don't give the `<div>` a `role` and a key handler.
- Break an import cycle by moving the shared code into a module both sides import.

Configuration, presets and upgrades are covered by the `ultracite` skill, if you have it, and by https://www.ultracite.ai/llms.txt.

<!-- END:ultracite-agent-rules -->
