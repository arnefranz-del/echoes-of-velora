# Echoes of Velora

**Two cats. One city. Two hundred years.**

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Deutsch spielen](https://echoes-of-velora.kitchen-build.workers.dev/play/) · [Explore the two years](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en) · [Gameplay film](https://echoes-of-velora.kitchen-build.workers.dev/media/velora.mp4) · [Deutsche Übersicht](docs/Deutsch.md)

[![A tabby on the watchmaker’s roof in 1926](public/media/past.webp)](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en)

A tabby wakes among the ticking clocks of a workshop. Out on the roof, a blue-grey tom looks back from a pool of water. He lives in 2126, in a city that still remembers where a seed fell in 1926.

Echoes of Velora is a nonviolent, single-player 3D exploration game. Step through reflections, leave traces and find a route to the observatory. A small change in one year can change what supports your paws in the other.

| 1926 · Copper Market | 2126 · Above the old tracks |
| --- | --- |
| ![The tabby, with a white chin and green eyes](public/media/tabby.webp) | ![The blue-grey tom, with copper eyes](public/media/blue.webp) |

## Start on the roof

Choose **New journey**. Walk towards the open window, head for the first pool and try a meow. Look up for the light on the observatory dome. If you feel lost, sniff or open the journal. You can play with the sound off.

| What to do | Desktop controls |
| --- | --- |
| Move, sneak, run | W A S D or arrows, hold X, hold Shift |
| Turn, change distance, recenter | Drag, wheel, Home. Q and C also turn |
| Jump, interact or cross time | Space, E |
| Sniff, meow, try the next resting pose | F, M, R |
| Open journal, pause, return to safety | J, Esc, Backspace |
| Take a picture | P, frame the scene, Enter. H hides the controls |

On touchscreens use the left pad, drag to look and pinch to zoom. Landscape leaves more room for the scene. The game also accepts standard gamepads. See [all controls and photo mode](docs/input.md).

There are **three linked districts**, **four main puzzles**, **two side puzzles**, **ten pools** and **fifteen optional discoveries**. You can return to the city after the final scene. A versioned save stays in the current browser profile. Export a JSON copy from the pause menu before clearing site data or moving to a different device.

![The canals and floating leaves of the Glass Gardens](public/media/glass.webp)

## Run locally

Use Git, Node.js 24 and npm. The engine constraint also allows Node 22.13+ in the 22.x line and later versions from 24 on. Play requires JavaScript, WebGL 2 and a browser with graphics acceleration. No account, external art download, API key or AI service is needed to play or build from source.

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

Open [the built game](http://127.0.0.1:4173/play/?lang=en). Origins on different ports have separate saves. The project is marked private in package.json to avoid accidental publication to npm. The source repository is public.

## Explore the project

- [How the game works](docs/architecture.md) covers the simulation, saves, rendering and extension points.
- [The cats](docs/cats.md), [sound](docs/audio.md) and [website](docs/site.md) explain the craft behind the game.
- [Verification](docs/testing.md) includes the real-input walkthrough, performance sampling and recovery checks. [Known limits](docs/limitations.md) describe what the tests cannot establish.
- [Build and deploy](docs/deployment.md) explains static hosting, the build manifest and byte comparisons. [Changes](CHANGELOG.md) and [releases](https://github.com/arnefranz-del/echoes-of-velora/releases) track the public builds.
- [Showcase materials](docs/showcase/README.md) include real in-game captures, the project story and development tools. See [contributing](CONTRIBUTING.md) to work on the game.

## People and rights

Concept and project direction by **Arne Franz**. Development, testing and media preparation with OpenAI Codex. The runtime uses TypeScript, Three.js and Web Audio. Original textures include work made with OpenAI image generation during production.

The original source and documentation are under [MIT](LICENSE). The [asset register](docs/assets.md) and [third-party notices](THIRD_PARTY_NOTICES.md) cover the artwork, recordings, CC0 models and materials, fonts and software separately. The images here were exported from the running game.

