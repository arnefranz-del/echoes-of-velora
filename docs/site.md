# The Velora website

The opening illustrations show Copper Market from the same rooftop in 1926 and 2126. The portraits and the closing postcard draw on the cat studies. The district gallery shows the actual game. Players can start from the title, the completed puzzle or the ticket under the postcard. Each link passes the selected language to the same game.

## Two languages, one source per page

The German page lives at [the root](https://echoes-of-velora.kitchen-build.workers.dev/) and the English page at [/en/](https://echoes-of-velora.kitchen-build.workers.dev/en/). Old links with `?lang=en` still work and keep their section. The language switch links to real HTML files. English titles, copy, controls and play links are present in the initial response.

Edit [index.html](../index.html) for both languages. Put `data-en` on plain text elements. Keep links, icons and other child elements outside translated spans. Use `data-en-alt`, `data-en-label`, `data-en-href` and `data-en-title` for translated attributes. [The build step](../tools/editions.ts) generates both language editions, page titles, share cards, matching canonical and language links, VideoGame data, a sitemap and crawler instructions. Check the origin in [vite.config.ts](../vite.config.ts) and update the repository links before hosting a fork. The site makes no runtime requests to GitHub or search engines.

## Feli’s Trail

The [daily picture puzzle](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/) and [Felis Spur](https://echoes-of-velora.kitchen-build.workers.dev/spur/) share [one template](../spur/index.html). The same three pairs of district frames work with a mouse, touch or the arrow keys and Enter. Remember a paw print in 1926. Mark the same point in 2126. A full score is 300.

[The round](../src/site/trail/round.ts) changes at midnight UTC. The three sets hold 13, 14 and 15 fixed locations. Their independent steps produce 2,730 combinations before the sequence repeats. Share links carry just the date, for example `?d=2026-12-16`. They preserve the same challenge across languages. Unknown and future dates fall back to today. Keep the order and coordinates stable when adding new challenges.

The puzzle stores no scores. A player can share the result, copy the link, or download a [score card](../src/site/trail/postcard.ts). Everything is generated locally. If a browser cannot share or copy, a text box allows manual copying. Opening a link never sends a message.

## What changes on the page

- **Navigation.** The top links lead to the cats, the first puzzle and the district gallery. The opening call to action launches the game. More about play, graphics, the source code and credits is available at the foot of the page.
- **On the roof.** The cats are still in both opening illustrations and at the game title. Two swallows fly through the sky. Reduced motion keeps the original artwork in place.
- **Time dial.** Move the star, use the arrow keys or select the year. A drag reveals the opposite painting. Release it to settle in one era. The dial and the puzzle share their year.
- **Voices.** The [two portrait buttons](../src/site/voices.ts) use the game’s synthesized meows on request. The other cat answers. A text equivalent identifies both calls, even if audio is unavailable.
- **Credits.** [The reader](../src/site/credits.ts) displays the actual same-origin text files. Original links, keyboard controls and a separate file link are available. The project’s MIT notice, CC BY terms, CC0 dedication, two font licences and dependencies stay separate.
- **First puzzle.** [The drawing](../src/site/sketch.svg) illustrates the first puzzle. Nudge the seed, tip the gutter and visit 2126. When the branch appears you can play the game or reset the drawing. This is a local simulation. Its state lives only on the page. Resetting it has no effect on a saved game.
- **Two centuries.** Six full-resolution in-game pictures share three fixed viewpoints. Drag the divider or use the arrow keys to vary the split. Choose a year for the whole picture and choose it again to return to both years. The viewer can switch years or move to the next district.
- **Constellation.** [The pulse controller](../src/site/pulse.ts) reads the year and memory count from `velora.save.v1` on this origin. A star lights up for each memory. A storage event in another tab or a return from browser history refreshes the view. Unsupported or unreadable data shows a message and stays intact. The website never writes this key or sends it anywhere.
- **Build.** [The page controller](../src/site/site.ts) reads the version, UTC build time, canonical origin and revision from the Vite build. A full revision links to the corresponding GitHub commit. A matching origin and a clean source revision identify a public build. Other hosts display a preview, and a missing revision is labelled as development. The manifest is emitted during a production build.
- **Media.** [The gallery](../src/site/gallery.ts) has separate portrait and district collections with arrow keys, touch swiping in the viewer, native dialog focus management and Escape to close. The landing page imports no game engine. Star animation pauses offscreen and follows the operating system’s reduced-motion preference.

## Assets

The cat-and-moon mark in [the favicon](../public/favicon.svg), the seal and controls in [the page](../index.html), and the skyline drawing are original SVGs for this project. The drawing is an illustration, separate from the gameplay screenshots. See the [asset register](assets.md) for the game materials.

Both typefaces are self-hosted. On 13 December 2026 we took the upright Latin variable WOFF2 files from the [Google Fonts CSS response](https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300..700&family=Manrope:wght@200..800&display=swap). Only local filenames changed. Retain the accompanying copyright notices and [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) texts when redistributing the fonts.

| File                                                                 | Credit                               | Source binary                                                                                                                         | Bundled licence                                      | Upstream notice                                                                         |
| -------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [cormorant-garamond.woff2](../public/fonts/cormorant-garamond.woff2) | © 2015 the Cormorant Project Authors | [Cormorant Garamond v21, 300–700](https://fonts.gstatic.com/s/cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtKky2F7g.woff2) | [OFL 1.1](../public/fonts/cormorantgaramond-OFL.txt) | [Google Fonts](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt) |
| [manrope.woff2](../public/fonts/manrope.woff2)                       | © 2018 The Manrope Project Authors   | [Manrope v23, 200–800](https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSvfedN4.woff2)                                     | [OFL 1.1](../public/fonts/manrope-OFL.txt)           | [Google Fonts](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt)           |

## Release checks

1. Open a clean browser context at the deployed root. Inspect the title, share image URL, language links, main and footer play links and the build panel. Compare its revision and time with `/version.json`.
2. Toggle years and try the drawing with both pointer and keyboard. Change the year partway through and return. The seed should still be there. A play link should appear beside **Play again** only after you grow the tree and visit 2126.
3. Drag the divider in all three districts and move it with the keyboard. Check both years edge to edge. Open the viewer, switch years, change districts and dismiss it. Check both portrait and landscape layouts.
4. Find a memory in the game and return. Check the lit star and local year. Try storage denial separately. The drawing should work in both cases.
5. Check browser requests before starting the game. The landing page needs the two fonts and site media, and should load neither the game bundle nor its 3D assets until play.
6. Play each call. Check the name of the answering cat, the order of the two audible notes and the silent captions. Try both narrow and wide layouts. No audio should start on page load.
7. Open the credits directly from both the game and the website. Try all nine documents and the direct file links. Check keyboard scrolling and that Escape restores focus.
8. Read both pages with scripting off. Check the canonical addresses, translated play links, headings and artwork. See [the test guide](testing.md) for reproduction and device limitations.
