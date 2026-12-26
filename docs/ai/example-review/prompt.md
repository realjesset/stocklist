You are reviewing a change in the git repository in the current directory (branch fix/orbit-watchlist-edit). Review `git diff origin/main...HEAD`. Read the files around the diff as you need.

READ-ONLY: do not edit, create, commit, install, or start or stop servers. You may run git, rg, `bun run typecheck` and `bunx ultracite check`, and `bun test` on single files.

What the change is meant to do, in the user's terms:

- In the watchlist of the experimental "orbit" skin (apps/web/src/features/watchlist/tide), a long list used to lose its logos so that all of it fit on one screen. Now it keeps the logos and the page scrolls down.
- With "a lot" of stocks the user wants them without the logo. That is more than 80 here, a number the author chose: labels alone, balanced on one screen if they fit, and scrolling if not.
- Short lists that fit stay as they were, all on one screen.
- The "Edit" link is removed from this watchlist ON PURPOSE: search is enough to add stocks, and a stock's own chart takes it off the list.
- `settle` is also used by the small phone on the start page (features/home/phone.tsx), with six stocks.

Look for: bugs, wrong or overlapping places, endless recursion in `settle`, rounding, the scene's height against its rows, focus and scrolling to an opened stock, performance with many logos, stale comments, dead code, weak or missing tests, and design decisions that make later work harder. Design is in scope, not only bugs.

Output only a list of findings, each with: `file:line`, severity (blocker | should-fix | nit), the reason with a concrete failure scenario, and a suggested fix. No praise, no summary. If you are not sure, say what you could not verify.
