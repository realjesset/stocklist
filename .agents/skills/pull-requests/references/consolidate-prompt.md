You own the outcome of three independent reviews of branch <branch> in the current directory (`git diff origin/main...HEAD`). Read <folder>/review-prompt.md (what the change is for; its READ-ONLY rule was for the reviewers, you do edit), then review-fable.md, review-astra.md and review-neon.md in that folder. Read AGENTS.md too.

1. Merge duplicates and note who raised each finding.
2. Check every finding against the code. Accept or reject on evidence, not on votes.
3. Fix every accepted finding in the working tree, at its root, with the smallest clean change. No shims, no dead code, no lint disables, no new comments.
4. Then run `bun run fix`, `bun run check`, `bun run typecheck`, `bun run test` and `bun run build`. All must pass.

Decided already, do not reopen:

- <each decision the user has made about this change>

Rules: edit only this worktree, and write your report to <folder>. Do not commit, push, switch branches, install packages, or start, stop or restart any server. Do not start other agents.

Write <folder>/consolidated.md: accepted findings (one line each: what was wrong, the fix, who raised it), rejected findings (one line each, with the reason), what a browser test should cover, and the results of the checks. Print the same as your answer.
