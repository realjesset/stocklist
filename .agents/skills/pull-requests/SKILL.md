---
name: pull-requests
description: How changes land in this repo, from branch to merge. Covers the feature branch, the test session, the three independent model reviews (Claude Fable 5.2, GPT-6.3 Astra, Gemini 4 Neon) that run before a PR is opened, consolidation of their findings by Fable 5.2, the PR description (summary, before and after, test plan, review, verification), the human check before the merge, and deleting the branch afterwards. Use when asked to open, prepare, update, describe or merge a pull request, when one has just been merged, and when finishing any change that was not explicitly meant to go straight to main.
---

# Pull requests

Every change lands through a PR into `main`: build, test, three reviews, fixes, tests again, PR, human check, merge. Commit directly to `main` only when the user says so for that change.

## 1. Branch

- Branch from an up-to-date `main` as `<type>/<short-kebab-name>` (`feat/tanstack-devtools`).
- Use conventional commits: `type(scope): subject`.
- One change per PR. What does not belong to it gets a branch of its own.

## 2. Test session

Before any review:

1. Run `bun run fix`, then `bun run check`, `bun run typecheck`, `bun run test` and `bun run build`. CI runs the last four again.
2. Write the test plan: every behaviour the change adds or alters, and what it could break nearby. Give each one its steps and the result to expect. Take the cases from the code, not from its comments (`no-comment`, reading mode).
3. Run every case for real: a page in a browser, an endpoint with a request.
   - **Sizes:** 390px and 1440px wide, and 320px if the layout changed.
   - **Looks:** both skins if shared code changed, light and dark.
   - **Access:** keyboard only, reduced motion, and the low effects tier (`?effects=low`).
   - **Trouble:** a slow request, a failed one, going back, pressing twice.
   - **Motion:** record frames and look at them. A passing check does not show a jump.
4. Fix what fails and run that case again. Keep the plan with its results for the PR.

## 3. Three independent reviews

Before opening the PR, commit the work, fetch `origin`, and have three models review `git diff origin/main...HEAD`. They see only what is committed. Start all three at once, each in its own fresh session, so no reviewer sees another's output or the author's reasoning.

| Reviewer         | Model selector                   | Review file       |
| ---------------- | -------------------------------- | ----------------- |
| Claude Fable 5.2 | `magpie/claude/claude-fable-5-2` | `review-fable.md` |
| GPT-6.3 Astra    | `magpie/codex/gpt-6.3-astra`     | `review-astra.md` |
| Gemini 4 Neon    | `magpie/agy-cli/gemini-4-neon`   | `review-neon.md`  |

Fill in [`references/review-prompt.md`](references/review-prompt.md) and save it as `<folder>/review-prompt.md`. `<folder>` is outside the repo: the filled-in prompts and the reviews are not committed. Run each reviewer from the root of the checkout:

```sh
omp -p --no-session --no-title --model <selector> \
  --tools read,grep,glob,bash "$(cat <folder>/review-prompt.md)" > <folder>/<review file>
```

`omp` is the coding agent, and the selectors are those of `magpie`, a gateway on the author's machine. Elsewhere, start the same three models in another way.

The prompt states:

- what the change is meant to do, in the user's terms, and the diff range to review;
- that the review is read-only: no edits, no commits;
- that design decisions are in scope, not only bugs: dependency choices, structure, naming, anything the change makes harder later;
- the output format: one finding per item with `file:line`, a severity (`blocker`, `should-fix`, `nit`), the reason, and a suggested fix.

If a reviewer cannot run (expired sign-in, model unavailable), stop and tell the user. Do not swap in another model or skip the review.

## 4. Consolidate with Fable 5.2

Fable 5.2 reads the three reviews together and owns the outcome. Its prompt is [`references/consolidate-prompt.md`](references/consolidate-prompt.md), with every decision the user has already made filled in, so that no review reopens them. It runs in a fresh session too, with all its tools, because it edits:

```sh
omp -p --no-session --no-title --model magpie/claude/claude-fable-5-2 \
  "$(cat <folder>/consolidate-prompt.md)" > <folder>/consolidate-out.md
```

1. It merges duplicate findings and notes which reviewers raised each one.
2. It checks every finding against the code. A finding is accepted or rejected on evidence, not on how many reviewers raised it.
3. It fixes what is accepted, then reruns the checks from step 2. It starts no server, so it tests no page.
4. It writes `<folder>/consolidated.md`: the accepted and rejected findings, with the reason for each rejection, and what a browser test should cover.

Then, in the main session, run every test case the fixes touch, commit the fixes, and keep `consolidated.md` for the PR description.

If the fixes change the design rather than tidy it, run step 3 again on the new diff.

## 5. PR description

Write the description for someone who has not seen the work. Its sections are in `.github/pull_request_template.md`.

- **Summary.** Open with a short paragraph of plain prose, with no heading above it: what the PR is about and why, in two to four sentences. It is not a restatement of the title and not a list of files.
- **Images or video.** Include what the task needs to be believed. A UI change gets screenshots of the result, an interaction gets a recording, a bug fix gets the broken state next to the fixed one. A change with nothing to look at gets none.
- **Before and after tables.** Use a table whenever two states are compared: mainly performance metrics and other measurements, with the command that produced them. A table also suits a bug fix, with the before and after as images in the cells.
- **What changes.** The behaviours that change, as a short list. It is not a list of files either.
- **Test plan.** What to test and how, so that someone else can repeat it without asking. One row per case: what to do, what should happen, and the result, with who or what ran it. A case that was not run says so and why. End with the few cases the human should try by hand.
- **Review.** Give the consolidated review: findings fixed, and findings rejected with the reason.
- **Verification.** List the checks that were run and their results, and what was not tested.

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

## 6. Human check and merge

The merge belongs to the user. Give them the PR link, the address where the change runs, and the cases to try by hand. Then wait.

- Merge only when they say so for this PR, and only with CI green.
- What they find goes back to step 2. A fix that changes the design goes through the reviews again.

## 7. After the merge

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
