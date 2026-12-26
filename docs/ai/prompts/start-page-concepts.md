# Goal

Design a very creative "Get started" main page (`/`) for the fun ("orbit") theme of Slopwatch, a stock watchlist app, and the transition from it into the 3D category carousel (`/getting-started/categories`). The user's words: "add some funky animations to it and make it look cool", "a very creative getting started main page, which transitions to our orbital carousel". An earlier pixelated 3D look was removed: do not bring pixels back. Polished, but funky, wonky and playful.

# Today

The page is plain: cream background, a card with "Slopwatch", one line ("Build a watchlist and follow the markets you care about.") and a "Get started" button on the left; an EMPTY phone mock-up on the right from 64rem up; a huge orange flower (#ff8a5c) turning slowly behind it. On a phone: the words and the button over the flower. Pressing the button is a hard cut to the carousel.

# Read first (apps/web/src)

- routes/index.tsx, routes/getting-started.$step.tsx, features/getting-started/picker.tsx
- features/getting-started/orbit/: scene.ts, wheel.ts, item.ts, looks.ts, jelly.ts, pieces.ts, confetti.ts, index.tsx, orbit.css, models/ (ten toy-like 3D models: robot, chip, lock, heart, coins, cup, gamepad, rocket, fund, certificate)
- features/watchlist/tide/ (the watchlist of the same theme: a horizon where winners float and losers sink)
- lib/effects/ (device tiers high/mid/low), lib/spring.ts, styles.css

# Constraints

- No new dependency: three.js, our own springs, CSS.
- The classic theme's page must stay as it is, and must not download three.
- The words and the button are real HTML, usable at once, before three has loaded, and without WebGL. The page must look finished in that state too.
- From 320px phones to ultrawide, phones on their side, light and dark.
- Weak devices: say what mid and low tiers drop. Reduced motion: still, and still good looking.
- The theme switcher sits bottom right. No text overlapped by objects.
- The carousel opens on the "ai" category (robot, orange page #FF9C40 light / #742800 dark) for someone new.

# Deliver (read-only: no edits, no commits, no servers)

1. Three clearly different concepts, a paragraph each, with what makes each surprising.
2. Your pick, and why.
3. The pick in full: layout on desktop and on a phone; the entrance; what happens at rest; what reacts to the pointer, a tap and a drag; the exact choreography from pressing "Get started" to the carousel at rest, with timings in ms; colours; light and dark.
4. How to build it on the code that is there: whether one canvas lives across both routes or the hand-over is faked, which files change, how the wheel's `entrance` is met, browser back, a slow network where the next page is not ready yet. Name the riskiest part and the cheaper fallback.
5. Tiers, reduced motion, no WebGL. Be concrete, with numbers. At most 1200 words.

# The phone (the user asked for this just now: it is settled that it is there)

"We need to make that phone lively and interactive. It should be a similar screen to how it will look once you're inside the main page. Interactive, but not too interactive: no search and stuff, some things are blocked. A fixed number of stocks; when you click one it opens a drawer, when you close it it closes. Semi-interactive."

So, from 64rem up, the page has the phone mock-up, and its screen is a small working copy of this theme's watchlist: the horizon of features/watchlist/tide with a fixed handful of stocks. A press on one opens a small drawer INSIDE the phone's screen; its close button, Escape and a press outside close it. The bar with search and news is drawn but does nothing, and must not look broken or take focus. Facts about the code:

- components/phone-frame.tsx has `children` for the screen, which is about 305 x 640 px on a 1440 x 900 window and smaller on short ones.
- tide/water.tsx, tide/buoy.tsx and tide/float.ts (`settle` takes a scene size) can be reused. `Tide`, `Sheet` and `StockDrawer` cannot as they are: they go by the window, the address and the saved watchlist, which this phone must not touch.
- Below 64rem there is no mock-up today: the visitor holds a real phone. Say what a phone's own page has in its place. Your concept has to include this phone, as part of the idea and not beside it, and say what happens to it in the transition to the carousel. Also say: which stocks and how many (5 to 7), real prices or fixed ones and why, what is in the drawer, how a visitor sees that the phone can be pressed, and what a blocked control does when it is pressed. Add this to part 3 and 4 of what you deliver. The limit is now 1500 words.
