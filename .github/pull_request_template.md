<!-- Two to four sentences: what this changes and why. No heading above it. -->

## Before and after

<!-- Pictures, a recording or measurements. Delete this section if there is nothing to compare. -->

| Before | After |
| ------ | ----- |
|        |       |

## What changes

-

## Test plan

<!--
Someone who has not seen the work must be able to repeat every case.
Result: ✅ passed, ❌ failed, or ⏭️ not run, with the reason. Say who or what ran it.
-->

**Setup**

- Run: `bun run dev`, then open <!-- the address -->
- Start from: <!-- theme, light or dark, saved stocks, window size -->

**What this changes**

| #   | Do this | This should happen | Result |
| --- | ------- | ------------------ | ------ |
| 1   |         |                    |        |

**When things go wrong** <!-- slow or failed request, nothing saved, very long list, going back, pressing twice -->

| #   | Do this | This should happen | Result |
| --- | ------- | ------------------ | ------ |
| 1   |         |                    |        |

**What it could have broken** <!-- features that share the code -->

| #   | Do this | This should still work | Result |
| --- | ------- | ---------------------- | ------ |
| 1   |         |                        |        |

**Covered on**

- [ ] Phone, 390px
- [ ] Desktop, 1440px
- [ ] Classic and orbit
- [ ] Light and dark
- [ ] Keyboard only
- [ ] Reduced motion

**For the human, before merging**

- [ ]

## Review

<!-- Claude Fable 5.2, GPT-6.3 Astra and Gemini 4 Neon, each on its own. Say who raised each finding. -->

**Fixed**

-

**Rejected, with the reason**

-

## Verification

- [ ] `bun run check`
- [ ] `bun run typecheck`
- [ ] `bun run test`
- [ ] `bun run build`
- Not tested:
