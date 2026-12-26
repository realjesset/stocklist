You are art director for one screen. Answer in one go, no questions, under 900 words plus the JSON.

The attached contact sheet is the reference: a drink site where cream rounded tiles ride an arc behind a big product, and the product, label and tiles change together. We are building "Orbit", the experimental skin of a stock watchlist app: step one, "What are you interested in?", pick any number of ten categories. It replaces a pixel-art skin; the wish is "more professional, but funky, wonky, experimental". Desktop and phone.

Already decided:

- One WebGL scene. Ten glossy vinyl-toy 3D objects, each on a cream rounded tile, on a big wheel whose centre is below the screen. The one at the top of the arc leaves its tile and grows to be the hero.
- Behind the hero, a flat scalloped flower-like disc in the category's colour, which spins and grows once the category is picked. Behind that, a huge marquee of the category's tickers.
- The page's background changes colour per category. Below the hero: the category name in huge Bricolage Grotesque (variable weight, width, optical size), one line about what is inside, a big pick button, previous and next. At the bottom a dock of ten small dots/pills to jump, and "Next".
- Drag, swipe, arrow keys. Spring physics. Picking: squash and stretch jelly wobble, burst of confetti shapes. Unpicking: a head shake and deflate.

Give:

1. JSON: for each id, light and dark: `page` (background), `ink` (text on page, at least 7:1), `disc` (scallop, clearly visible on page), `pop` (button fill, at least 3:1 on page), `onPop` (text on pop, at least 4.5:1). Hex only. Ids: ai, chips, cybersecurity, healthcare, finance, everyday-brands, gaming, defense (space and defense), etfs, bonds. Neighbours in this order must contrast in hue, the set must feel like one confident family (not a default rainbow, not purple-gradient AI look). The dark set is deep and rich, not grey.
2. Choreography: timings in ms, spring stiffness/damping, overlaps for (a) moving to the next, (b) pick, (c) unpick, (d) entrance. Concrete numbers.
3. Three surprising touches that are cheap to build and tasteful, and three things to avoid.
4. What to change on a phone at 390x844.
