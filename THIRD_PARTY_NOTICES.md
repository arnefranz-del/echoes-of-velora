# Credits and redistribution

Concept and project direction by **Arne Franz**. Development, testing and media preparation with OpenAI Codex. The original source code and accompanying documentation are under the [project MIT license](LICENSE). The following notices apply to material distributed alongside the code.

## Software delivered to the browser

| Component | Use | License and copyright |
| --- | --- | --- |
| [Three.js r187](https://github.com/mrdoob/three.js/tree/r187), including its example loaders and utilities | WebGL 2, materials, scene graph, GLB and HDR decoding | [MIT](public/licenses/three-MIT.txt) · © 2010–2026 three.js authors |
| [Vite](https://github.com/vitejs/vite/tree/v8.4.2) | Build and browser loading helpers | [MIT](public/licenses/vite-MIT.txt) · © 2019–present, VoidZero Inc. and Vite contributors |
| [Rolldown module preloading](https://github.com/rolldown/rolldown/blob/v1.4.0/crates/rolldown_plugin_vite_module_preload_polyfill/src/module-preload-polyfill.js) | Browser compatibility helper in the built pages | [MIT](public/licenses/rolldown-MIT.txt) · © 2024–present VoidZero Inc. & Contributors |

The release bundles those license files in `/licenses/`. Development tools are recorded in [package-lock.json](package-lock.json) and retain their individual terms. npm dependencies are installed separately. No development toolchain, browser binary, FFmpeg binary or model weights ship with the game.

## Art, models and type

- **Poly Haven.** [CC0 1.0](public/licenses/CC0-1.0.txt) for the sourced environment maps, PBR materials and props. The [asset register](docs/assets.md) identifies every source, contributor and adaptation. [Poly Haven's license page](https://polyhaven.com/license) explains the distinction between the assets and other content from their site.
- **Cormorant Garamond.** Copyright 2015 the Cormorant Project Authors. [SIL Open Font License 1.1](public/fonts/cormorantgaramond-OFL.txt).
- **Manrope.** Copyright 2018 The Manrope Project Authors. [SIL Open Font License 1.1](public/fonts/manrope-OFL.txt).
- Both fonts are self-hosted WOFF2 binaries. See [website notes](docs/site.md) for the upstream binaries and notices. Keep the OFL notices with any redistribution of the fonts.
- Original coat, facade, branch and lily textures include artwork made using OpenAI image generation. [Original artwork, screenshots, film and its rendered soundtrack](docs/assets.md#reuse) are offered under [CC BY 4.0](public/licenses/CC-BY-4.0.txt) to the extent rights are held. Attribute **Echoes of Velora · Arne Franz**, include [the project URL](https://github.com/arnefranz-del/echoes-of-velora) and [the license URL](https://creativecommons.org/licenses/by/4.0/) and indicate changes. The permission covers the project's contribution. Third-party inputs retain their terms.
- The [score and sound effects](docs/audio.md) are synthesized by original code using Web Audio. There are no sampled records or externally hosted sound assets.

See the [credits served with the game](public/credits.txt). The MIT grant on the code and the terms on the corresponding creative output are separate.
