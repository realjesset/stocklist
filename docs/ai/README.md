# How this was built with AI

Agents write the code, test it, and review each other. A human decides what to build and what gets merged. This page shows how a change gets from one to the other.

**All 29 pull requests merged so far were reviewed by three models from three companies**, each PR with its findings written down. When the fixes changed the design, all three reviewed it again. The reviews can say no: on [#22](https://github.com/realjesset/stocklist/pull/22), all three said not to merge the first version, and it was fixed before it went in.

## From a request to `main`

```mermaid
flowchart TD
  A[Human: a request in plain words] --> B[Agent: builds it on its own branch]
  B --> C[Test session: checks, then every case in a real browser]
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
| Test session | The building agent | Lint, types, tests and build pass, and every case of the test plan was run |
| Reviews | Three models | Each reads the diff in a fresh session, without the others' findings |
| Consolidation | Claude Fable 5.2 | Every finding is checked against the code, then fixed or rejected with a reason |
| CI | GitHub Actions | The same checks pass on a clean machine |
| Merge | A human | They tried the change and said yes. No agent merges by itself |

The steps are in the [`pull-requests`](../../.agents/skills/pull-requests/SKILL.md) skill, so every agent follows the same ones. The test plan in the PR and CI are its newest parts: PRs up to #29 were merged without them.

## What a PR shows

Each PR is one change that can be judged by itself:

1. **What and why**, in a few sentences.
2. **Before and after**, as pictures, recordings or tables.
3. **Test plan:** what to test, how, what should happen, and what did happen.
4. **Review:** what was fixed, and what was rejected and why.
5. **Verification:** the checks that ran, and what was not tested.

Good ones to open:

- [#24](https://github.com/realjesset/stocklist/pull/24), a new start page: recordings, 22 findings fixed and 21 rejected.
- [#27](https://github.com/realjesset/stocklist/pull/27), long watchlists: before and after at each size.
- [#21](https://github.com/realjesset/stocklist/pull/21), the search: speed measured before and after.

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

## Who does what

| Who | Used for |
| --- | --- |
| Human | What to build, what looks right, what to drop, and every merge |
| Claude Opus 5.6 | The main session: planning, code, browser tests. One side of the performance debate |
| Claude Fable 5.2 | Art direction, page concepts, reviews, and the last word on findings |
| GPT-6.3 Astra | The 3D models, page concepts, reviews |
| Gemini 4 Neon | Reviews, and the other side of the performance debate |

## What we learned

- **Give reviewers the intent.** Without it they report deliberate choices as bugs. The prompt lists what was done on purpose, and the one for the fixes lists what is already decided.
- **Independent reviews are worth their cost.** All three found the same bug in [#27](https://github.com/realjesset/stocklist/pull/27), and each also found some that the others missed.
- **Set limits in numbers.** The 3D models came back usable because the prompt fixed their size, triangle count and interface.
- **Let models argue.** For performance, two models audited the same code and then attacked each other's list. Only what survived was worth building.
- **Passing tests are not a working page.** The start page's flood animation passed every check and still jumped. Only its recorded frames showed that.

## The prompts

They are as they were sent, apart from local paths. Slopwatch is an earlier name of the app.

| Prompt | Sent to | What came of it |
| --- | --- | --- |
| [Art direction](prompts/art-direction.md) | Fable | Colours and motion of the category carousel |
| [3D models](prompts/3d-models.md) | Astra | The ten objects in `getting-started/orbit/models` |
| [Start page concepts](prompts/start-page-concepts.md) | Fable and Astra | The start page, combined from both answers |
| [Performance debate](prompts/performance-debate.md) | Opus and Neon | The list of optimisations to build |

The review prompts are templates now, in the [`pull-requests`](../../.agents/skills/pull-requests/references) skill.
