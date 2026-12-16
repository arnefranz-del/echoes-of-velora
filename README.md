# Echoes of Velora

**Two cats. One city. Two hundred years.**

Echoes of Velora is a free, open-source 3D puzzle adventure for the browser. It runs on TypeScript, Three.js and WebGL 2. Play with a keyboard, a controller or a touchscreen.

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Auf Deutsch spielen](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=de) · [Daily puzzle](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/) · [Build your own version](#run-locally) · [Contribute](#make-a-playable-fork) · [Deutsche Übersicht](docs/Deutsch.md)

[![Cover art of the blue-grey tom and the tabby sitting together above Copper Market](public/media/share.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en)

Feli wakes up in a clockmaker’s workshop in 1926. There’s a spool missing from the shelf again. She slips out through an open window, peers into a basin on the roof and meows. A blue-grey tom answers. His name is Tayo. He’s on the same roof, two hundred years later.

Play as both cats and find a way to the light on the observatory dome. Take a detour if you like. A flower seller knows Feli by name, and someone’s been folding old letters into paper planes.

| 1926 · Feli | 2126 · Tayo |
| --- | --- |
| ![Feli at the workshop window](public/media/tabby.webp) | ![Tayo above Copper Market](public/media/blue.webp) |

## First time here?

Try [the opening roof](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) before reading the controls below. Where did you go first? If something stopped you, [tell us what you thought would happen](https://github.com/arnefranz-del/echoes-of-velora/issues/2). A single sentence helps. Please leave private information out of screenshots.

## Your first crossing

Two swallows cross the sky above the market. To hear the cats call to each other, visit [Meet the cats](https://echoes-of-velora.kitchen-build.workers.dev/en/#cats).

Choose **New journey**. The camera follows the cat as you walk. From the rug, try **A + Space** to jump onto the workbench. Press **E** by the alarm clock. Does it still ring two hundred years later?

On the rug, bat the yarn across the floor or try knocking a spool off the bottom shelf. The cat flap opens onto the back veranda. The window leads to the market. Call out with **M** at the moon basin and listen for an answer. Press **E** to change cats. You can also plant the seed before the first crossing.

Lost among the stalls? Press **F** to follow a trail of lights through the market. Paw prints mark places the other cat actually visited. **J** opens the map. You can solve every puzzle with the sound off.

Stop by the ticket window or the flower stall. Meow, wait for the gift to land, then press **E** to give it a swat. There’s no need to keep the ticket. Tayo prefers to race the train.

| Action | Keyboard and mouse |
| --- | --- |
| Move | W A S D or the arrow keys. Hold X to sneak or Shift to run. |
| Look around | Drag or turn with Q and C. Scroll to zoom. Home resets the view. You can turn off **Follow the cat** in Settings. |
| Jump | Space. Press twice to reach a more distant roof. The cat stops at an edge if there’s nowhere safe to land. |
| Interact or switch cats at a moon basin | E |
| Sniff, meow, change resting pose | F, M, R |
| Map and journal, pause, return to safety | J, Esc, Backspace |
| Show or hide controls | H |
| Take a picture | P opens photo mode. Enter saves a PNG. |

On touchscreens, turn the device sideways. Drag on the left to move, drag on the right to look around and pinch to zoom. Tap the paw to interact. Standard gamepads also work during play. See [all controls and photo mode](docs/input.md).

Across **three districts**, you’ll find **four main puzzles**, **two optional ones**, **ten moon basins** and **fifteen memories**. There’s no combat or time limit. After the final scene, save a postcard from the city journal or use Photo mode to take your own picture of the two cats together.

[See both cats in the game](docs/showcase/at-the-market.webp) · [Open the illustrated postcard](public/media/share.jpg)

**Automatic** adjusts the 3D resolution as you play. Choose **Low** if movement still feels uneven. **High** adds detailed shadows and reflections. After a few seconds of play, pause and open Settings to see the resolution and recent frame rate. High supports Full HD at 1920 × 1080. You can play in full screen where the browser allows it. Save data stays in this browser. You can export a copy from the pause menu.

Want a shortcut? Open the game and use your browser’s **Add to Dock** or **Install** command where available. It opens the same game in its own window and still needs a connection to load. Export your save first. Some browsers keep a separate save for the app. You can import the file from **Settings** on the title screen.

| Across the canal in 1926 | The same view in 2126 |
| --- | --- |
| ![Feli looks across the dry canal](public/media/glass-1926.webp) | ![Tayo stands by giant lily pads across from the glasshouse](public/media/glass.webp) |

[Compare all three districts](https://echoes-of-velora.kitchen-build.workers.dev/en/#city)

## Feli’s Trail

Can you find the same spot after two hundred years? Remember Feli’s paw print on each roof in 1926. Show Tayo where it was in 2126. A perfect round earns 300 points.

[![Copper Market split between the two years, with Feli on the left and Tayo on the right](public/media/trail.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/)

[Play today’s three rooftops](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/) · [Felis Spur auf Deutsch](https://echoes-of-velora.kitchen-build.workers.dev/spur/)

The picture puzzle runs without WebGL. Each friend who opens your challenge link gets the same three spots, even on a different day. You can save the result as an image. Scores stay on your device.

## Run locally

You’ll need Git and npm. Use Node.js 24 or later, or Node.js 22 from 22.13.0 onwards. Play requires JavaScript, WebGL 2 and a browser with graphics acceleration. No account, external art download, API key or AI service is needed to play or build from source.

```sh
git clone https://github.com/arnefranz-del/echoes-of-velora.git
cd echoes-of-velora
npm ci
npm run dev
```

Open [the site](http://127.0.0.1:5173/) or [the game in English](http://127.0.0.1:5173/play/?lang=en). Use the actual port printed by Vite if 5173 is busy. Keep the server running while you play.

For a production build and local preview, stop the development server and run the following in the project directory.

```sh
npm test
npm run build
npm run preview -- --port 4173 --strictPort
```

Open [the built game](http://127.0.0.1:4173/play/?lang=en). Origins on different ports have separate saves. The `private` flag in `package.json` prevents accidental publication to npm. The source repository is public.

## Make a playable fork

**[A shortcut home](https://github.com/arnefranz-del/echoes-of-velora/issues/1)** is a first project for someone who likes level design. Pick two rooftops you’d like to connect. Sketch a way across and try it with Feli and Tayo. You can share a playable fork or propose your path for the main game.

Prefer a smaller change? [Add a rule-of-thirds overlay to Photo mode](https://github.com/arnefranz-del/echoes-of-velora/issues/3) with TypeScript and CSS.

For a playful interaction, the [ticket and flower](src/core/counter.ts) are examples of optional interactions that need no new save fields. Their [3D counterparts](src/render/folkGifts.ts) use geometry and colour alone. Change the timing or make a new prop, then try it in both years.

**[Show your own build](https://github.com/arnefranz-del/echoes-of-velora/issues/new?template=02-build.md).** Share a link to the source, tell us how to play and point out one thing we should try. A hosted demo is optional. Pull requests are welcome too.

The [contributing guide](CONTRIBUTING.md) covers independent builds and pull requests. [More starting points](docs/Community.md) include short routes, puzzle ideas and ways to help with controls and accessibility. Please keep a way back from every new roof.

## Explore the project

- [How the game works](docs/architecture.md) covers the simulation, saves, rendering and extension points.
- [The cats](docs/cats.md), [sound](docs/audio.md) and [website](docs/site.md) explain the craft behind the game.
- [Verification](docs/testing.md) includes the real-input walkthrough, performance sampling and recovery checks. [Known limits](docs/limitations.md) describe what the tests cannot establish.
- [Build and deploy](docs/deployment.md) explains static hosting, the build manifest and byte comparisons. [Changes](CHANGELOG.md) and [releases](https://github.com/arnefranz-del/echoes-of-velora/releases) track the public builds.
- [Showcase materials](docs/showcase/README.md) include real in-game captures, the project story and development tools. See [contributing](CONTRIBUTING.md) to work on the game.

## People and rights

Concept and project direction by **Arne Franz**. OpenAI Codex wrote most of the code in TypeScript, using Three.js and Web Audio. [How we built and tested the game](docs/showcase/README.md#creation-and-tools). We used OpenAI image generation for the cover, cat portraits, menu art and texture maps on the cats, façades and plants. The game and website make no AI requests.

The original source and documentation are under [MIT](LICENSE). The [asset register](docs/assets.md) and [third-party notices](THIRD_PARTY_NOTICES.md) cover the artwork, CC0 models and materials, fonts and software separately. The district views were captured in the game. The cover and individual portraits are illustrations.
