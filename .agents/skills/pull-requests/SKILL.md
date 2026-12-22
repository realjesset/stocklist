---
name: pull-requests
description: How changes land in this repo. Covers the feature branch, the three independent model reviews (Claude Fable 5.2, GPT-6.3 Astra, Gemini 4 Neon) that run before a PR is opened, consolidation of their findings by Fable 5.2, the PR description format (prose summary, images or video, before/after tables), and deleting the branch once the PR is merged. Use when asked to open, prepare, update or describe a pull request, when one has just been merged, and when finishing any change that was not explicitly meant to go straight to main.
---

# Pull requests

Every change lands through a PR into `main`. Commit directly to `main` only when the user says so for that change.

## 1. Branch

- Branch from an up-to-date `main` as `<type>/<short-kebab-name>` (`feat/tanstack-devtools`).
- Use conventional commits: `type(scope): subject`.
- Before review, run `bun run fix`, then `bun run check`, `bun run typecheck` and `bun run build`, and exercise the change itself (the page in a browser, the endpoint with a request).

## 2. Three independent reviews

Before opening the PR, have three models review `git diff main...HEAD`. Start all three at once, each in its own fresh session, so no reviewer sees another's output or the author's reasoning.

| Reviewer         | Model selector                   |
| ---------------- | -------------------------------- |
| Claude Fable 5.2 | `magpie/claude/claude-fable-5-2` |
| GPT-6.3 Astra    | `magpie/codex/gpt-6.3-astra`     |
| Gemini 4 Neon    | `magpie/agy-cli/gemini-4-neon`   |

```sh
omp -p --no-session --no-title --model <selector> \
  --tools read,grep,glob,bash "$(cat review-prompt.md)" > review-<reviewer>.md
```

Keep the prompt and the review files outside the repo. The prompt states:

- what the change is meant to do, in the user's terms, and the diff range to review;
- that the review is read-only: no edits, no commits;
- that design decisions are in scope, not only bugs: dependency choices, structure, naming, anything the change makes harder later;
- the output format: one finding per item with `file:line`, a severity (`blocker`, `should-fix`, `nit`), the reason, and a suggested fix.

If a reviewer cannot run (expired sign-in, model unavailable), stop and tell the user. Do not swap in another model or skip the review.

## 3. Consolidate with Fable 5.2

Fable 5.2 reads the three reviews together and owns the outcome:

1. Merge duplicate findings and note which reviewers raised each one.
2. Check every finding against the code. A finding is accepted or rejected on evidence, not on how many reviewers raised it.
3. Fix what is accepted, then rerun the checks from step 1.
4. Keep the list of accepted and rejected findings, with the reason for each rejection, for the PR description.

If the fixes change the design rather than tidy it, run step 2 again on the new diff.

## 4. PR description

Write the description for someone who has not seen the work.

- **Summary.** Open with a short paragraph of plain prose, with no heading above it: what the PR is about and why, in two to four sentences. It is not a restatement of the title and not a list of files.
- **Images or video.** Include what the task needs to be believed. A UI change gets screenshots of the result, an interaction gets a recording, a bug fix gets the broken state next to the fixed one. A change with nothing to look at gets none.
- **Before and after tables.** Use a table whenever two states are compared: mainly performance metrics and other measurements, with the command that produced them. A table also suits a bug fix, with the before and after as images in the cells.
- **Review.** Close with the consolidated review: findings fixed, and findings rejected with the reason.
- **Verification.** List the checks that were run and their results.

### Hosting images

`gh` cannot upload attachments, so images live on the orphan branch `pr-assets`, one folder per PR branch, and never on the feature branch or `main`.

```sh
git fetch origin pr-assets 2>/dev/null
git worktree add ../pr-assets-wt pr-assets 2>/dev/null \
  || git worktree add --orphan -b pr-assets ../pr-assets-wt
mkdir -p ../pr-assets-wt/<branch-name> && cp <images> ../pr-assets-wt/<branch-name>/
git -C ../pr-assets-wt add <branch-name>
git -C ../pr-assets-wt commit -m "docs: assets for <branch-name>"
git -C ../pr-assets-wt push origin pr-assets
git worktree remove ../pr-assets-wt
```

Reference each image by commit SHA so it cannot change later. This form renders for anyone with access to the repo, private or public:

```md
![Devtools panel open](https://github.com/<owner>/<repo>/blob/<sha>/<branch-name>/devtools-open.png?raw=true)
```

For motion, record a GIF, which renders inline. An `.mp4` stored this way shows only as a link.

## 5. After the merge

Once GitHub shows the PR as merged, delete its branch locally and on the remote, and leave the checkout on an up-to-date `main`. Deleting the branch of a PR that is still open closes the PR, so check the state first.

```sh
git checkout main && git pull --ff-only origin main \
  && git branch -d <branch-name> \
  && git push origin --delete <branch-name>
git fetch --prune origin
```

The local delete comes first on purpose. While `origin/<branch-name>` still exists, `git branch -d` accepts a branch that was merged by squash or rebase, and refuses one that holds commits that were never pushed. If it refuses, stop and tell the user; do not reach for `-D`.

If the push reports `remote ref does not exist`, GitHub already deleted the branch. That is not an error.

Never delete `pr-assets`: merged PRs still load their images from it.
