You own the outcome of three independent reviews of branch fix/orbit-watchlist-edit in the current directory (`git diff origin/main...HEAD`). Read \<folder>/prompt.md (what the change is for; its READ-ONLY rule was for the reviewers, you do edit), then review-astra.md, review-fable.md and review-neon.md in that folder. Read AGENTS.md too.

1. Merge duplicates and note who raised each finding.
2. Check every finding against the code. Accept or reject on evidence, not on votes.
3. Fix every accepted finding in the working tree, at its root, with the smallest clean change. No shims, no dead code, no lint disables, comments in the style of the files.
4. Then run `bunx ultracite fix` on the files you changed, `bunx ultracite check`, `bun run typecheck`, `bun run test`, `bun run build`. All must pass.

Decided already, do not reopen:

- More than 80 stocks are ALWAYS labels alone, on every window, also where logos would fit. They are stacked, balanced on one screen if they fit, and scroll if not. The rule stays a count, so that it is the same everywhere. Up to 80 always have logos.
- Lists that fit on one screen with logos look as they do now. A list must not scroll when a smaller logo fits with another waterline (Astra's finding on `lineOf`).
- The page opens at its top, on the largest gains. No scrolling to the waterline.
- For the scrollbar loop: `data-hide-window-scrollbar` (styles.css, from PR #25, used in watchlist/desktop.tsx) is there already, and the user does not want scrollbars shown. Use it on the tide page rather than a second convention.
- An opened stock must be in view after the scene narrowed, and the one that gets the focus back after it widened. A price tick must never scroll the page.
- The roving tabindex and the order of the Tab key were like this before: out of scope for this PR, list as rejected for now.

Rules: edit only this worktree. Do not commit, push, switch branches, install packages, or start, stop or restart any server (one runs on 5175 and will hot-reload your edits). No browser: I test it in one afterwards. Do not start other agents.

Write \<folder>/consolidated.md: accepted findings (one line each: what was wrong, the fix, who raised it), rejected findings (one line each, with the reason), what a browser test should cover, and the results of the checks. Print the same as your answer.
