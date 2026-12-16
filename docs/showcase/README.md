# Echoes of Velora · Showcase kit

**Two cats. One city. Two hundred years.**

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Play in German](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=de) · [Compare the two eras](https://echoes-of-velora.kitchen-build.workers.dev/en/#city) · [Daily picture puzzle](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/) · [Source](https://github.com/arnefranz-del/echoes-of-velora)

[![Cover illustration of two cats together on a roof at sunset](../../public/media/share.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg)

## Short description

Feli meows in 1926. Tayo answers from the same roof in 2126.

## Project story

Feli wakes in a clockmaker’s workshop. She slips out through an open window and meows into a bowl of water. From somewhere under the surface, a cat answers. His name is Tayo, and he won’t be born for another two hundred years.

Play as both cats. At the moon basins, switch between the two versions of Velora. A gap between roofs is too wide for Tayo to jump. What could Feli do with a seed and a rain gutter?

Follow the light on the observatory dome through Copper Market, the Glass Gardens and Star Heights. Or take the long way. Meow at the ticket window, chase a paper plane or find a patch of sun. The city stays open after the last puzzle.

## What changes when you cross

Both cats share one map. Each time you switch, the camera keeps its bearings while the city changes. A decision in 1926 can alter the ground under the tom’s paws in 2126. When a new path appears, you can walk it in either direction. A clue found in 2126 may send you back to 1926 to make a change.

Feli has the higher voice. Tayo answers in a lower register. Try calling out by a moon basin. Press **M** and watch the water.

## Auf Deutsch

Feli schlüpft 1926 durch das Werkstattfenster. Draußen auf dem Dach miaut sie in eine Schale mit Wasser. Ein Kater antwortet ihr. Er heißt Tayo und sitzt auf demselben Dach. Bei ihm ist es schon 2126.

An den Mondschalen wechselst du zwischen den beiden. Tayo steht vor einer Lücke, die er selbst mit Anlauf nicht schafft. Ob Feli mit einem Samenkorn und einer Regenrinne etwas ausrichten kann?

Von der Kuppel der Sternwarte fällt Licht auf die Dächer. Folge ihm durch den Kupfermarkt, die Glasgärten und die Sternenhöhe. Oder bleib noch ein bisschen. Am Fahrkartenschalter hört dich jemand, wenn du miaust.

## Media

| 1926 | 2126 |
| --- | --- |
| [![Copper Market, 1926](../../public/media/past.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/past.webp) | [![The same view two centuries later](../../public/media/future.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/future.webp) |
| [![The tabby](../../public/media/tabby.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/tabby.webp) | [![The blue-grey tom](../../public/media/blue.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/blue.webp) |

- [Cover, JPEG](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg) and [opening image](https://echoes-of-velora.kitchen-build.workers.dev/media/menu.webp)
- [The workshop](https://echoes-of-velora.kitchen-build.workers.dev/media/workshop.webp), [the glasshouses](https://echoes-of-velora.kitchen-build.workers.dev/media/glass.webp) and [the observatory](https://echoes-of-velora.kitchen-build.workers.dev/media/stars.webp)
- [Bundled media](../../public/media)

The cover, game title background, two website panoramas and individual portraits are 1672 × 941 illustrations. We made them with OpenAI image generation using cat studies, private photo references and views of the game. The cover also appears as a keepsake at the end of the journey.

The six [district views](https://echoes-of-velora.kitchen-build.workers.dev/en/#city) are 1920 × 1080 screenshots. Each pair uses a shared camera position and direction. We placed the cats on walkable roofs and captured the game’s Photo mode on High in Firefox. Sharp compressed the PNGs for the web.

### One rooftop, two centuries

[![The two eras of Copper Market, divided by a gold paw print](../../public/media/trail.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/)

[Feli’s Trail](https://echoes-of-velora.kitchen-build.workers.dev/en/trail/) is a daily picture puzzle made from all six in-game frames. The gold paw above marks the dividing line. In the puzzle, its location changes with the day. The two cats remain still in the illustrations on the website and title screen. Two swallows pass overhead.

### Both cats in the game

This frame shows the two 3D models in Photo mode after the story ends. Try **Both cats** on a flat roof and move the camera around them.

[![The tom tilts his head towards the tabby on the roof at Copper Market](at-the-market.webp)](at-the-market.webp)

## Creation and tools

- **Concept and project direction** by Arne Franz. Arne tested the game and directed revisions. OpenAI Codex wrote most of the code, including the game systems, rendering tools, website and browser tests. The first playable scene linked two rooftops. Work on the cat rigs, audio, input and website proceeded in parallel. We compared rendered scenes, tuned the lighting and materials and replayed the full journey with keyboard input to test progress and recovery.
- **Model use during production** included a GPT-6-based Codex coding agent and OpenAI image generation for the title art, portraits and textures on the cats’ coats, façades and plants. We could not verify more specific model identifiers.
- **During play** both the game and site run locally in the browser after downloading static assets. They make no AI requests. Audio comes from the Web Audio graph. The project uses no player accounts or API keys.
- **Tools** include TypeScript, Vite, Three.js, GLSL, WebGL 2, Web Audio, HTML, CSS, SVG, Node.js, glTF Transform, Sharp, Playwright, FFmpeg, GitHub Actions and Cloudflare Workers Static Assets.
- **Time and usage** are only partially recorded. The [Git history](https://github.com/arnefranz-del/echoes-of-velora/commits/main/) starts on 13 December 2026. A release manifest records a build time. Neither records total development hours. There are no complete token, model-call or spending totals. No estimate is supplied.

## Form preparation

[Field values](fields.json) cover the project and project details sections of the [OpenAI Showcase Gallery form](https://openai.com/form/showcase-submission/) as checked on 16 December 2026. Choose Game, Yes for Codex and No for an additional coding agent. Specialist agents ran within Codex. Use Arne Franz for the public author credit. Keep contact information out of this public kit. Review current terms at submission time. These public project details contain neither a submission nor an acceptance of the terms.

This single-player game requires WebGL 2. The playable city follows a network of connected roofs, gardens and walkways. Buildings in the distant skyline are scenery. Browser and hardware limits, untested devices and save behaviour are listed in [known limitations](../limitations.md). Human completion time has not been measured.
