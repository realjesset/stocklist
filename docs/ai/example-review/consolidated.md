# Consolidated review: fix/orbit-watchlist-edit

Nine findings accepted and fixed in the working tree, eight rejected. Nothing is committed. All five checks pass; nothing was run in a browser.

Changed files, all in `apps/web/src/features/watchlist/tide/`: `float.ts`, `float.test.ts`, `index.tsx`.

## Accepted

1. **More than 80 stocks still got logos where they fit** (Astra, Neon: blocker; Fable: should-fix). Confirmed: 81 on 1440×740 gave 3.5rem logos, and 81 on 2560×1300 gave 5.5rem ones. Fix: above `MOST_LOGOS` (renamed from `MOST_SCROLLED`, as Neon asked) free placement is skipped and only labels are stacked, on one screen if they fit and scrolling if not (`float.ts:67`, `:509`).
2. **A list scrolled although a smaller logo fits with another waterline** (Astra). Confirmed: 5 up and 1 down on 320×360 gave a 398px scene with 4rem logos. Fix: after every logo size has failed at the wanted line, each size is tried again with the line moved as little as the rows need (`fitOf`, `float.ts:363`); only then does the scene scroll. Lists that fit today go through the first pass unchanged.
3. **The scrolling mode was an index test on a joined tuple, plus a callback** (Fable, design nit). Fixed with 1 and 2: three explicit passes — wanted line, moved line, scrolling (`float.ts:573`).
4. **The sun vanished from a wide scrolling scene while its column stayed reserved** (Neon: should-fix; Fable: nit). Confirmed for 300 stocks with 15 on the average's side, in both directions. Fix: in a scrolling scene the sun's side is at least as high as the sun (`tallOf`, `float.ts:386`).
5. **A scrolling scene could be one screen high with empty rows under the water** (Neon, nit). The cause was `lineOf`'s 20% minimum failing a list that fits. Fix 2 removes it: Neon's 253 up and 1 down now takes the one-screen path. The lone loser still sits two rows down, because one-screen rows are spread by how far a stock moved, as on main.
6. **Scrollbar loop around 48rem** (Astra: should-fix; Fable: nit). Confirmed: 56 stocks scroll at 768px wide and fit at 753px. Fix: `data-hide-window-scrollbar` on the tide page's `<main>` (`index.tsx:248`), so the width never changes with the height.
7. **An opened stock could end up out of view after the scene narrowed, and the refocused one after it widened** (Astra, Fable, Neon). Confirmed: 50 stocks at 1280 wide re-settle into other places at 736. Fix: the effect now also runs when the scene's width changes, and with no chart open it shows the stock that has the focus (`index.tsx:168`). Places are not a dependency, so a price tick does not scroll.
8. **Weak and missing tests** (Astra, Fable, Neon). The "no empty rows" test let an empty row through and its comment was wrong. Now: rows are checked per side and across the water, both ends of the scene are checked against its rows, and a fractional-rem scrolling case is in the table. New tests: 81 and 200 are labels alone on one screen on two desktop sizes; 80 on a desktop has logos; the sun in a wide scrolling scene; Astra's uneven split; 30 on one side of a phone on one screen with logos.
9. **Leftovers** (Fable: `Math.ceil(tide.height)` is redundant, the height is whole already; Neon: `max-sm:flex-1` on the heading only made room for "Edit"). Both removed (`index.tsx:311`, `:252`).

## Rejected

1. **Roving tabindex and Tab order** (Fable). Out of scope for this PR, as decided: it was like this before.
2. **Open at the waterline and keep the scroll offset relative to it** (Fable). Decided: the page opens at its top.
3. **Threshold by height instead of count** (Fable). Decided: it stays a count.
4. **Mount logos only near the window** (Neon). Not measured, and the proposed gate cannot work: `near` only covers the first 20 symbols (`holdings.ts:85`), so later logos would never mount. Fix 1 also caps logos at 80 everywhere, where a desktop showed over 100 before.
5. **Replace the recursion in `settle` with a width clamp** (Neon: should-fix; Fable: nit). No reachable failure: one step reaches 5.875rem, which gives one column; `use-scene-size.ts:18` rules out a zero rem; a test covers it. Both reviewers call it unreachable today.
6. **`stack` divides by zero for an empty list** (Neon). I ran an empty list on a 100px scene: the result is finite and correct. `NaN` needs a scene exactly 1.5rem wide.
7. **Start-page phone ignores `tide.height`** (Fable). Safe by the reviewer's own arithmetic, and the frame's size comes from CSS, so a unit test would pin an estimate. It is in the browser list below.
8. **Swap the header's `contents` wrapper for `flex w-full`** (Neon, the other half of accepted 9). It still does its job; this would trade one equivalent for another without a browser.

## Three things to know before testing

- **An empty side can get very little.** I read "must not scroll when a smaller logo fits with another waterline" strictly: 30 stocks all up on a 390×640 phone now fit with 3rem logos and the line at 498 of 548px. All down, the line is 32px under the header. The floor for an empty sky is 12px. If you would rather keep a full row for an empty side, such lists scroll instead; it is a one-line change in `fitOf`.
- **On one screen with a moved line, the sun is still left out if its side is lower than it.** That is the existing "if there is room" rule. Making room for it there would make lists scroll that fit.
- **The view also follows on any width change**, such as resizing the window or turning a phone, not only when the chart opens or closes.

## Browser test

- **Counts:** 80 and 81 stocks on a phone, a 1440 desktop and a very large window. 80 has logos everywhere; 81 has labels alone everywhere, on one screen where they fit.
- **One screen:** a short list looks as before. 30 all up and 30 all down on a phone fit without scrolling; check that the thin sea or sky looks acceptable.
- **Top of page:** a long list opens at its top, on the largest gains.
- **Scrollbar:** none on the tide page, also with a classic-scrollbar setting; drag the window slowly across 768px with about 56 stocks and watch for flicker.
- **Open on desktop:** with 50 stocks at 1280 wide, press one in the bottom row. It must be in view once the chart is beside the scene.
- **Close on desktop:** with the close button and with Escape, the stock that gets the focus back must be in view after the scene widens.
- **Close by pressing the open stock, in Safari:** Safari does not focus a button on click, so this path may not follow. I could not check it.
- **Price ticks:** scroll somewhere with a chart open and wait through several ticks. The page must not move.
- **Sun:** on a desktop with over 80 stocks and only a few on the average's side, the sun is there and overlaps nothing.
- **Phone header:** below 640px the heading and the range look as before.
- **Start page:** the small phone shows its six stocks with logos, none cut off, in all three ranges.
- **Many logos:** 80 stocks on a throttled phone; watch the network panel and the launch animation.

## Checks

All run after the last edit.

| Check | Result |
| --- | --- |
| `bunx ultracite fix` on the three files | exit 0 |
| `bunx ultracite check` | exit 0, 277 files |
| `bun run typecheck` | exit 0 |
| `bun run test` | exit 0: web 208 pass, 0 fail; api 112 pass, 0 fail |
| `bun run build` | exit 0 |
