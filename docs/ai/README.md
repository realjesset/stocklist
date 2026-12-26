# How this was built with AI

Agents write the code, test it, and review each other. A human decides what to build and what gets merged. This page shows how a change gets from one to the other.

**Pull requests #1 to #29 were each reviewed by the same three models from three companies**, and each says what was fixed and what was not, with the reason. Ten of them went through a second round with all three after the fixes. The reviews can say no: on [#22](https://github.com/realjesset/stocklist/pull/22), all three said not to merge the first version. It was fixed, and Fable checked the fixes before it went in. Where a last commit was tested but not reviewed again, the PR says so.

## From a request to `main`

```mermaid
flowchart TD
  A[Human: a request in plain words] --> B[Agent: builds it on its own branch]
  B --> C[Test session: checks, then every case in a browser or against the API]
  C -->|fails| B
  C --> R1[Review: Claude Fable 5.2]
  C --> R2[Review: GPT-6.3 Astra]
  C --> R3[Review: Gemini 4 Neon]
  R1 --> D[Fable proves or rejects each finding, and fixes]
  R2 --> D
  R3 --> D
  D --> E[Tested again]
  E --> F[PR: before and after, test plan, review, results]
  F --> G[CI: lint, types, tests, build]
  G --> H{Human: tries it and decides}
  H -->|not yet| B
  H -->|yes| M[Merged into main]
```

| Gate | Who | What it takes to pass |
| --- | --- | --- |
| Test session | The building agent | Lint, types, tests and build pass, and every case of the test plan was run, or the PR says why not |
| Reviews | Three models | Each reads the diff in a fresh session, without the others' findings |
| Consolidation | Claude Fable 5.2 | Every finding is checked against the code, then fixed or rejected with a reason |
| CI | GitHub Actions | The same checks pass on a clean machine |
| Merge | A human | They try the running app and say yes in the chat. Only then does the agent run the merge |

The steps are in the [`pull-requests`](../../.agents/skills/pull-requests/SKILL.md) skill, so every agent follows the same ones. The test plan in the PR, CI and the [`no-comment`](../../.agents/skills/no-comment/SKILL.md) skill are the newest parts: PRs up to #29 were merged without them, so the code still has its comments. The human check was already the practice and is now written down. Sometimes one yes covered more than one PR.

Three commits are on `main` without a PR: the scaffold, the first version of the `pull-requests` skill, and a two-line change to the docs.

## What a PR shows

Each PR is one change that can be judged by itself:

1. **What and why**, in a few sentences.
2. **Before and after**, as pictures, recordings or tables.
3. **What changes**, as a short list.
4. **Test plan:** what to test, how, what should happen, and what did happen.
5. **Review:** what was fixed, and what was rejected and why.
6. **Verification:** the checks that ran, and what was not tested.

Good ones to open:

- [#24](https://github.com/realjesset/stocklist/pull/24), a new start page: recordings, 22 findings fixed and 21 rejected.
- [#27](https://github.com/realjesset/stocklist/pull/27), long watchlists: a phone before and after, then a longer list and a desktop.
- [#7](https://github.com/realjesset/stocklist/pull/7), the stock search: a median of 408.6 ms before and 1.9 ms after.

The review of #27 is in [`example-review`](example-review) in full: the [prompt](example-review/prompt.md), the reviews by [Astra](example-review/review-astra.md), [Fable](example-review/review-fable.md) and [Neon](example-review/review-neon.md), the [prompt for the fixes](example-review/consolidate.md) and [Fable's report](example-review/consolidated.md). Only local paths and the formatting are changed, and line numbers are those of the branch at that time.

## MY-SETUP

| What          | I use                  |
| ------------- | ---------------------- |
| Computer      | macOS                  |
| Terminal      | Tern                   |
| Coding agent  | omp                    |
| Claude models | Opus 5.6 and Fable 5.2 |
| GPT model     | GPT-6.3 Astra          |
| Gemini model  | Gemini 4 Neon          |

What each model does is under [Who does what](#who-does-what).

## The setup

| What | Where |
| --- | --- |
| Rules every agent reads first | [`AGENTS.md`](../../AGENTS.md) |
| How a change is tested, reviewed and merged | [`pull-requests`](../../.agents/skills/pull-requests/SKILL.md) |
| How agents read and write code | [`no-comment`](../../.agents/skills/no-comment/SKILL.md) |
| How an agent sets the app up for someone new | [`run-locally`](../../.agents/skills/run-locally/SKILL.md) |
| Prompts for the reviewers and for the fixes | [`references`](../../.agents/skills/pull-requests/references) |
| Prompts for design, 3D and performance | [`prompts`](prompts) |
| What every PR has to say | [`pull_request_template.md`](../../.github/pull_request_template.md) |
| Checks on every PR and on `main` | [`ci.yml`](../../.github/workflows/ci.yml) |

### The harness

The agent is `omp`, a coding agent for the terminal. `magpie` is a gateway on the author's machine that gives it the models of several companies, as `magpie/<source>/<model>`. Its configuration and sign-ins stay on that machine and are not in the repo. Without it, any agent that can start those three models can follow the skill.

For the browser tests, the agent drives headless Chromium through omp's browser tool, and reads screenshots and recorded frames. No UI tests are committed.

## Who does what

| Who | Used for |
| --- | --- |
| Human | What to build, what looks right, what to drop, and when to merge |
| Claude Opus 5.6 | The main session: planning, code, browser tests. One side of the performance debate |
| Claude Fable 5.2 | Art direction, page concepts, reviews, the last word on findings, and their fixes |
| GPT-6.3 Astra | The 3D models, page concepts, reviews |
| Gemini 4 Neon | Reviews, and the other side of the performance debate |

## What we learned

- **Give reviewers the intent.** Without it they report deliberate choices as bugs. The prompt lists what was done on purpose, and the one for the fixes lists what is already decided.
- **Independent reviews are worth their cost.** All three found the same bug in [#27](https://github.com/realjesset/stocklist/pull/27), and each also found some that the others missed.
- **Set limits in numbers.** The 3D models came back usable because the prompt fixed their size, triangle count and interface.
- **Let models argue.** For performance, two models audited the same code and then attacked each other's list. Only what survived was worth building.
- **Passing tests are not a working page.** The start page's flood animation passed every check and still jumped. Only its recorded frames showed that.

## The prompts

They are as they were sent, apart from local paths. What was attached is not here: the contact sheet for the art direction, and the two lists that followed round two of the debate, a second message in the same file. Slopwatch is an earlier name of the app.

| Prompt | Sent to | What came of it |
| --- | --- | --- |
| [Art direction](prompts/art-direction.md) | Fable | Colours and motion of the category carousel |
| [3D models](prompts/3d-models.md) | Astra | The ten objects in `getting-started/orbit/models` |
| [Start page concepts](prompts/start-page-concepts.md) | Fable and Astra | The start page, combined from both answers |
| [Performance debate](prompts/performance-debate.md) | Opus and Neon | The list of optimisations to build |

The review prompts are templates now, in the [`pull-requests`](../../.agents/skills/pull-requests/references) skill.
