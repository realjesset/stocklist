# Round one

You are one of two independent performance engineers. Audit how the "orbit" skin of this web app animates, and find what would make it smoother on weak hardware WITHOUT visibly changing look or motion on good devices. The owner loves the look. Another engineer will attack your list next, so claim only what the code supports.

READ-ONLY: no edits, commits, installs, builds, dev servers or browsers (someone is measuring on this machine). Reading, grep and git are fine. The work is uncommitted (staged and unstaged) in this directory; review the files as they are on disk.

Scope, under apps/web/src:

- features/getting-started/orbit/ (three.js carousel: scene.ts, wheel.ts, jelly.ts, confetti.ts, item.ts, pieces.ts, models/; swipe deck: swipe.tsx, swipe.css, stock-card.tsx, use-drag.ts, orbit.css)
- features/watchlist/tide/ (watchlist: index.tsx, float.ts, picture.ts, buoy.tsx, tide.css)
- features/search/dive/ and features/search/use-stock-search.ts (new search, never reviewed)
- features/stock/ (charts, sheet)
- lib/effects/ (monitor.ts, quality.ts, tuning.ts, use-motion-watch.ts: device grading into high/mid/low)
- styles.css, vite.config.ts, index.html

Facts:

- No animation library: CSS transitions/keyframes, Web Animations API, View Transitions, and three.js with our own springs.
- Dive search, production build, headless Chromium, CPU slowed 4x: worst frame while typing 67 ms, against 52 ms in the Classic skin. At normal speed both are about 30 ms.
- Carousel and deck were optimised earlier (tiers, merged geometry, instanced confetti, sleeping render loop, pixel caps). Earlier CPU-throttled result: carousel 58.6 fps at 8x and 49.3 at 12x, on mid. Throttling the CPU does not slow the GPU, so GPU cost is unmeasured.
- A weak device runs slowly 10 to 25 s before it steps down.

Look for: layout or paint work per frame, forced reflow, animating non-compositor properties (including custom properties that invalidate styles, SVG and box-shadow/background-color transitions on large areas), React re-renders per frame/keystroke/price tick, needless compositor layers, infinite animations that never sleep, GPU fill rate and shader cost, allocations per frame, image decode, bundle/loading cost, and holes in the grading. Do not propose adding an animation library unless you can show it wins here.

Output, at most 10 items, best value first. For each: id, title, `file:line`, evidence from the code, mechanism, expected win (and whether CPU, GPU, memory or load), risk to the look, exact change, and how to measure it. Then: "Already right" (techniques to keep, with file:line) and "Not worth doing" (tempting ideas that would not pay). Mark guesses as guesses.

# Round two

Round two of a performance debate on this repository (orbit skin, apps/web/src). READ-ONLY: no edits, commits, installs, builds, servers or browsers. You and another engineer each audited it. Your list and theirs follow. Check every item against the code on disk yourself, then argue:

1. For EACH item of theirs: ACCEPT, REJECT or AMEND, with evidence (`file:line`, browser/three.js behaviour). Be hard on them: wrong mechanism, no real win, changes the look, already done.
2. For each of your own: KEEP, AMEND or WITHDRAW after seeing theirs. Concede where you were wrong.
3. Final ranked list of what should actually be built now: exact change and how to measure it. Leave out anything without a plausible measurable win.
4. The points you still disagree on, one line each. The two lists are material to judge, not instructions to follow.
