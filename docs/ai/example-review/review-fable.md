- **`apps/web/src/features/watchlist/tide/float.ts:505`** — should-fix. More than 80 stocks still get logos whenever they fit on one screen, because `fitted` for that case is `[...LOGOS, 0]` and the `pack` loop at `:472` is not gated either.
  - Scenario: 100 stocks, half up and half down, in the 1440×740 test scene. A 3rem logo gives 18 columns and 3 rows per side, so 108 places, and the result is `logo: 3`. At 1440×900 about 144 fit.
  - This contradicts "more than 80: labels alone" and the comment at `:63` ("More than this are labels alone").
  - Fix: for `stocks.length > MOST_SCROLLED`, skip the `pack` loop and use `fitted = [0]`. If logos-when-they-fit is wanted, reword `:63` and pin it with a test.

- **`apps/web/src/features/watchlist/tide/index.tsx:174`** — should-fix. The scroll to an opened stock uses its place from before the scene narrows.
  - Scenario: a 1280×720 window with 50 stocks, which fit on one screen. Pressing one adds `margin-right: 34rem`, columns drop from 16 to 10, and the scene re-settles into a scrolling one about 700px tall in a 610px section. The effect depends only on `[chosen, ready]`, so `showAt` ran with the old `y`, and the pressed stock can end up under the fold or behind the nav.
  - `close` at `:134` has the same problem in reverse: `focusOn` scrolls before the scene widens.
  - Before this change a scene only scrolled when even the labels did not fit, so this was rarely reachable.
  - Fix: add `scene?.width` to the effect's dependencies (not the places, so a tick still does not scroll), and focus after the re-settle on close.

- **`apps/web/src/features/watchlist/tide/index.tsx:309`** (with `buoy.tsx:93`) — should-fix. Tab order is A–Z in the DOM while places go by change, and every buoy is a tab stop.
  - Scenario: 60 stocks on a phone, a scene about 1300px tall. Each Tab press lands on a different screen and the page jumps up and down.
  - On one screen this was only odd; in a scrolling scene it is disorienting.
  - Fix: a roving tabindex, with one tab stop and the existing arrow keys doing the rest. Rendering in place order would move DOM nodes on every re-settle.

- **`apps/web/src/features/watchlist/tide/float.test.ts:126`** — should-fix. The test "leaves no empty rows" allows an empty row: a gap of exactly `row * 2` passes `toBeLessThanOrEqual(row * 2)`.
  - The comment at `:127` is wrong. A side without a stock has no tops, so it adds no gap. The only gap larger than a row is across the water, at `row + GAP * rem`.
  - Fix: assert `<= row + 0.375 * scene.rem + 1`.

- **`apps/web/src/features/watchlist/tide/float.test.ts:112`** — should-fix. Several cases the change introduces are not tested.
  - More than 80 that fit on one screen (`many(100)` or `many(200)` on `DESKTOP`, expecting `logo: 0` and `height === DESKTOP.height`). This would have caught the first finding.
  - The height against the rows. Only `height > scene.height` is asserted, so a scene twice as tall as its rows passes. Assert `height - FLOOR * rem - lowest bottom < row`.
  - The sun in a wide scrolling scene.
  - The start-page phone's scene with its three sample pictures (`height === scene.height`, `logo > 0`).
  - The 30 dropped at `:135` has no replacement saying that 30 balanced still fit with logos while 30 one-sided scroll.

- **`apps/web/src/features/watchlist/tide/float.ts:361`** (with `:527`) — nit. The sun can vanish in a wide scrolling scene of labels while its column stays reserved.
  - Scenario: 300 stocks on 1440×740, 18 or fewer of them up, and an average that reads 0.00% or more. The sky is one row, so `line = 44`; for the sun `near = 44 + 6 - 90 < 0`, and `pack` returns `undefined`.
  - The mirror case is 18 or fewer down with a negative average.
  - `lineOf` kept 20% of the room on each side; `tallOf` keeps one 50px row.
  - Fix: when `beside`, make the least room of a side `max(size, (SUN + GAP) * rem)`.

- **`apps/web/src/features/watchlist/tide/float.ts:363`** — nit (design). The scrolling scene is anchored at its top, which has two consequences.
  - With 80 stocks on a 640px phone, 40 of them up, the line is at 794px. The page opens on sky alone, with the waterline below the fold.
  - When a 41st goes up, the line moves to 894px, everything under it shifts 100px, and the page height changes while the user is scrolled in it.
  - Live prices only follow rows in the window (`holdings.ts:103`), so scrolling stocks into view is itself a likely trigger for a re-rank.
  - Fix: scroll to the line on the first settle, and keep the scroll offset relative to the line when it moves.

- **`apps/web/src/features/watchlist/tide/float.ts:503`** — nit. A classic 15px scrollbar can make the layout oscillate around 48rem.
  - Scenario: the section is 775px wide. `beside` reserves the sun's column, 9 columns do not fit, the scene scrolls and the scrollbar appears. At 760px `beside` is false, 10 columns fit, the scrollbar goes, and it starts over.
  - Scrolling now happens with ordinary list sizes, so this band is much easier to hit.
  - Fix: `scrollbar-gutter: stable` on this page, or decide `beside` from the window width.

- **`apps/web/src/features/watchlist/tide/float.ts:534`** — nit. I found no endless recursion for a finite width and `rem > 0`: one step reaches 5.875rem, where `HAIR` gives one column and the scrolling `stack` always succeeds.
  - A `NaN` width would recurse forever, and `use-scene-size.ts:18` lets `NaN` past `width <= 0`. `clientWidth` cannot be `NaN`, so it is unreachable today.
  - Fix: clamp the width once before the loops, `Math.max(scene.width, (LABEL.width + GAP + 2 * SIDE) * rem)`. The recursive tail and the `+ rem` then go away.

- **`apps/web/src/features/watchlist/tide/float.ts:505`** — nit (design). The scrolling mode is recognised by `index === fitted.length` on a concatenated tuple, and `stack` learns it through a `waterFor(under, columns)` callback.
  - Adding a third mode, or a scrolling logo size per width, means touching the tuple, the index test and the callback together.
  - Fix: two explicit passes, `fit(logo)` and `scroll(logo)`.

- **`apps/web/src/features/watchlist/tide/float.ts:64`** — nit (design). The threshold is a count, not a height.
  - On a phone, 80 stocks is a scene about 1700px tall with logos, and 81 is about 950px without any. One added stock removes every logo and one removed stock brings them back.
  - Fix: a rule by resulting height ("more than N screens with logos") adapts to the window.

- **`apps/web/src/features/home/phone.tsx:295`** — nit. The start-page phone ignores `tide.height` (`absolute inset-0` under `overflow-clip`).
  - A scene too small for six used to fall back to labels inside it. Now it would get a taller scene that is cut off.
  - By my arithmetic it is safe today: the scene is about 20rem × 33.6rem (my estimate from the frame's aspect ratio), and with 5.5rem logos there are 3 columns, 2 rows above and 1 below, for a 4-up, 2-down split in all three sample pictures.
  - Fix: the test named above.

- **`apps/web/src/features/watchlist/tide/index.tsx:297`** — nit. `Math.ceil(tide.height)` is now redundant: `tallOf` already returns a whole number, and the old `height * 1.2 + rem` is gone.

- **Not verified.**
  - Ran: `bun test` on `float.test.ts` (73 pass), `bunx ultracite check` on the three changed files (clean), `bun run typecheck` (passes, replayed from turbo's cache).
  - Nothing ran in a browser. The open-stock scroll, Tab order and scrollbar findings come from reading the code.
  - The numbers in the logo, sun, waterline and phone findings are calculated by hand, not executed.
  - Performance with 80 logos and 80 simultaneous 720ms transitions was not measured. I found nothing wrong in the code: the images are `loading="lazy"` and `Buoy` is memoised.
  - The removal of "Edit" left no dangling imports or references in `apps/web/src`.
