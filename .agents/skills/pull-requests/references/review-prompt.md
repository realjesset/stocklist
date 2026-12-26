You are reviewing a change in the git repository in the current directory (branch <branch>). Review `git diff origin/main...HEAD`. Read the files around the diff as you need.

READ-ONLY: do not edit, create, commit, install, or start or stop servers. You may run git, rg, `bun run typecheck` and `bunx ultracite check`, and `bun test` on single files.

Judge the code by what it does. A comment is not evidence.

What the change is meant to do, in the user's terms:

- <one line per behaviour, with the folder it lives in>
- <what was done ON PURPOSE and could look like a mistake>

Look for: bugs, races, leaks, accessibility, performance on weak devices, broken navigation, failed or slow requests, dead code, weak or missing tests, and design decisions that make later work harder. Design is in scope, not only bugs. <what is risky in this change in particular>

Output only a list of findings, each with: `file:line`, severity (blocker | should-fix | nit), the reason with a concrete failure scenario, and a suggested fix. No praise, no summary. If you are not sure, say what you could not verify.
