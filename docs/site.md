# The Velora website

The opening illustrations show Copper Market from the same rooftop in 1926 and 2126. The portraits and the closing postcard draw on the cat studies. The district gallery and film show the actual game. Choose a year or focus a year and press the left or right arrow. The view and the puzzle below it share that year. The German page lives at the deployment root. Add `?lang=en` for English. All play links pass the selected language to the game.

## What changes on the page

- **Navigation.** The main menu links to the two cats, screenshots and [Get involved](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#community). The opening view has direct links to the game and film. The closing postcard sits beside expandable notes on controls, the project, credits and build information.
- **World pulse.** [The drawing](../src/site/sketch.svg) illustrates the first puzzle. Nudge the seed, tip the gutter and visit 2126. When the branch appears you can play the game or reset the drawing. This is a local simulation. Its state lives only on the page. Resetting it has no effect on a saved game.
- **Get involved.** The community section links to [A shortcut home](https://github.com/arnefranz-del/echoes-of-velora/issues/1), the GitHub issue chooser, [starter projects](Community.md) and the fork page. These are plain links. Loading the page makes no GitHub request. The proposed bell tower is separate from the playable bells in Star Heights.
- **Constellation.** [The pulse controller](../src/site/pulse.ts) reads the year and memory count from `velora.save.v1` on this origin. A star lights up for each memory. A storage event in another tab or a return from browser history refreshes the view. Unsupported or unreadable data shows a message and stays intact. The website never writes this key or sends it anywhere.
- **Build.** [The page controller](../src/site/site.ts) reads the version, UTC build time, canonical origin and revision from the Vite build. A full revision links to the corresponding GitHub commit. A matching origin and a clean source revision identify a public build. Other hosts display a preview, and a missing revision is labelled as development. The manifest is emitted during a production build.
- **Media.** [The gallery](../src/site/gallery.ts) has separate portrait and district collections with arrow keys, touch swiping in the viewer, native dialog focus management and Escape to close. The film loads on request. The player first asks for two bytes. A partial response lets the browser stream and seek. If the server sends the whole file, the player uses that response to create a seekable local copy. This allows viewers to skip to the last line even before pressing Play. If a native stream fails, the player tries one full download. Hiding the page pauses playback. Closing the viewer cancels pending requests and releases the local copy. A direct link is available if playback fails. The landing page imports no game engine. Star animation pauses offscreen and follows the operating system’s reduced-motion preference.

## The Longest Leap

[Watch in German](https://echoes-of-velora.kitchen-build.workers.dev/#film) or [watch in English](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#film). A direct link opens the viewer with playback paused. Press Play to start. On the main page, **Watch film** starts playback as soon as the file is ready. Some browsers require a second tap on Play.

Choose **The tabby’s letter** to read her message as the pictures unfold, **Sound captions** for the music and effects, or **No text** for an unobstructed view. The viewer loads only the tracks for the chosen language and keeps them in sync when you skip ahead. The [text edition](film.md) includes the letter and a description of the scenes in both languages.

## Assets

The cat-and-moon mark in [the favicon](../public/favicon.svg), the seal and controls in [the page](../index.html), and the skyline drawing are original SVGs for this project. The drawing is an illustration, separate from the gameplay screenshots and recording. See the [asset register](assets.md) for the game materials.

Both typefaces are self-hosted. On 13 December 2026 we took the upright Latin variable WOFF2 files from the [Google Fonts CSS response](https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300..700&family=Manrope:wght@200..800&display=swap). Only local filenames changed. Retain the accompanying copyright notices and [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) texts when redistributing the fonts.

| File                                                                 | Credit                               | Source binary                                                                                                                         | Bundled licence                                      | Upstream notice                                                                         |
| -------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [cormorant-garamond.woff2](../public/fonts/cormorant-garamond.woff2) | © 2015 the Cormorant Project Authors | [Cormorant Garamond v21, 300–700](https://fonts.gstatic.com/s/cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtKky2F7g.woff2) | [OFL 1.1](../public/fonts/cormorantgaramond-OFL.txt) | [Google Fonts](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt) |
| [manrope.woff2](../public/fonts/manrope.woff2)                       | © 2018 The Manrope Project Authors   | [Manrope v23, 200–800](https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSvfedN4.woff2)                                     | [OFL 1.1](../public/fonts/manrope-OFL.txt)           | [Google Fonts](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt)           |

## Release checks

1. Open a clean browser context at the deployed root. Inspect the title, share image URL, language links, main and footer play links and the build panel. Compare its revision and time with `/version.json`.
2. Toggle years and try the drawing with both pointer and keyboard. Change the year partway through and return. The seed should still be there. A play link should appear beside **Play again** only after you grow the tree and visit 2126.
3. Switch districts, open a screenshot, navigate the viewer and dismiss it. Confirm the film plays on demand and stops on close. Check both tracks, switch them off and seek to the ending. Check both portrait and landscape layouts.
4. Find a memory in the game and return. Check the lit star and local year. Try storage denial separately. The drawing should work in both cases.
5. Check browser requests before starting the game. The landing page needs the two fonts and site media, and should load neither the game bundle nor its 3D assets until play.

A development pass used the real 1920 × 1080 captures in desktop Headless Chrome through Playwright. Both languages passed layout checks at ten sizes, from 280 to 1920 CSS pixels wide, with touch emulation on the narrower layouts and reduced motion. A separate local production-mode test used missing media and the project content security policy to check error handling, storage events and keyboard focus. See [the release checks](testing.md) for reproduction and the distinction between emulation and devices.
