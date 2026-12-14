# Echoes of Velora

**Two cats. One city. Two hundred years.**

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Auf Deutsch spielen](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=de) · [Watch the film](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#film) · [Build with us](docs/Community.md) · [Deutsche Übersicht](docs/Deutsch.md)

[![Cover art of the blue-grey tom and the tabby sitting together above Copper Market](public/media/share.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en)

A tabby wakes in a clockmaker’s workshop in 1926. She slips out through an open window, peers into a basin on the roof and meows. A blue-grey tom answers from 2126.

Play as both cats in a quiet, single-player 3D adventure. The light on the observatory dome is your destination. To get there, you’ll have to find out what one paw can change in two hundred years.

## What would you build in Velora?

Velora is open source. We want to play your versions, from a single new shortcut to a whole district. [Pick two roofs for a shortcut](https://github.com/arnefranz-del/echoes-of-velora/issues/1), explore [other ideas](docs/Community.md) or [tell us your own](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose). German and English are both welcome.

[Fork the game](https://github.com/arnefranz-del/echoes-of-velora/fork) to make an independent edition. Share it as a **Community build** in [Issues](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose) or open a [pull request](CONTRIBUTING.md) to propose a change for the official game.

| 1926 · The tabby | 2126 · The blue-grey tom |
| --- | --- |
| ![The tabby’s green eyes and pale chin at the workshop window](public/media/tabby.webp) | ![The tom’s round cheeks and amber eyes against the rooftops](public/media/blue.webp) |

## Your first crossing

Choose **New journey**. The camera follows the cat as you walk. From the rug, try **A + Space** to jump onto the workbench. Press **E** by the alarm clock. Does it still ring two hundred years later?

Step back down or bat the ball of yarn across the floor. When you’re ready, head through the open window. Press **M** at the moon basin to call out, then **E** to switch cats. Press **F** for scent trails or **J** for the map. You can solve every puzzle with the sound off.

| Action | Keyboard and mouse |
| --- | --- |
| Move | W A S D or the arrow keys. Hold X to sneak or Shift to run. |
| Look around | Drag or turn with Q and C. Scroll to zoom. Home resets the view. You can turn off **Follow the cat** in Settings. |
| Jump | Space |
| Interact or switch cats at a moon basin | E |
| Sniff, meow, change resting pose | F, M, R |
| Map and journal, pause, return to safety | J, Esc, Backspace |
| Show or hide controls | H |
| Take a picture | P opens photo mode. Enter saves a PNG. |

On touchscreens, turn the device sideways. Drag on the left to move, drag on the right to look around and pinch to zoom. Tap the paw to interact. Standard gamepads also work during play. See [all controls and photo mode](docs/input.md).

Across **three districts**, you’ll find **four main puzzles**, **two optional ones**, **ten moon basins** and **fifteen memories**. There’s no combat or time limit. After the final scene, save a postcard from the city journal or use Photo mode to take your own picture of the two cats together.

[See both cats in the game](docs/showcase/at-the-market.webp) · [Open the illustrated postcard](public/media/share.jpg)

**Automatic** adjusts graphics while you play. If the game still stutters, choose **Low** in Settings. Velora saves your progress in this browser. Export a copy from the pause menu before clearing site data or moving to a different device.

![The tom stands on a giant lily pad across from a glasshouse](public/media/glass.webp)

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

## Explore the project

- [How the game works](docs/architecture.md) covers the simulation, saves, rendering and extension points.
- [The cats](docs/cats.md), [sound](docs/audio.md) and [website](docs/site.md) explain the craft behind the game.
- [Verification](docs/testing.md) includes the real-input walkthrough, performance sampling and recovery checks. [Known limits](docs/limitations.md) describe what the tests cannot establish.
- [Build and deploy](docs/deployment.md) explains static hosting, the build manifest and byte comparisons. [Changes](CHANGELOG.md) and [releases](https://github.com/arnefranz-del/echoes-of-velora/releases) track the public builds.
- [Showcase materials](docs/showcase/README.md) include real in-game captures, the project story and development tools. See [contributing](CONTRIBUTING.md) to work on the game.

## People and rights

Concept and project direction by **Arne Franz**. Development, testing and media preparation with OpenAI Codex. We wrote the game in TypeScript with Three.js and Web Audio. We used OpenAI image generation for the cover, cat portraits, menu art and texture maps on the cats, façades and plants. The game and website make no AI requests.

The original source and documentation are under [MIT](LICENSE). The [asset register](docs/assets.md) and [third-party notices](THIRD_PARTY_NOTICES.md) cover the artwork, film, [timed text](docs/film.md), CC0 models and materials, fonts and software separately. The district views and film were captured in the game. The cover and individual portraits are illustrations.
