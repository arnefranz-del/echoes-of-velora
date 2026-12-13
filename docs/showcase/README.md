# Echoes of Velora · Showcase kit

**Two cats share the same rooftops, two hundred years apart. A seed beneath one paw can become a bridge for the other.**

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Play in German](https://echoes-of-velora.kitchen-build.workers.dev/play/) · [Explore the two years](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en) · [Source](https://github.com/arnefranz-del/echoes-of-velora) · [Gameplay film](https://echoes-of-velora.kitchen-build.workers.dev/media/velora.mp4)

[![A tabby pauses above the market as the sun catches the observatory dome](../../public/media/share.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg)

## Short description

Explore a rooftop city as two cats living in 1926 and 2126. Cross time at pools of water, solve spatial puzzles and leave a path for a companion you can only see in reflection.

## Project story

In 1926, a tabby wakes up in a clockmaker’s workshop. In a pool on the roof she sees a blue-grey tom looking back. He lives in 2126, and the next roof is too far for him to jump.

Each cat can reach places the other can’t. Tip a rain gutter, follow pawprints, hide something small enough to carry in your mouth. When you return to the same pool, a choice that took a second may have had two centuries to grow.

Explore three connected districts, from the tram lines of Copper Market to the glasshouses and the observatory. Follow the main trail or wander off to find fifteen memories. You can take photographs, listen for a reply across the water and come back after the story ends.

The first puzzle is an experiment with scale. A paw moves a seed a few inches. Two centuries later, the other cat can put all four paws on a branch where there used to be open air. The change works from either side. You can turn around and walk back.

The feeling of being a cat shaped the engineering. A cat's stride, paw placement and tail balance have to respond to the width of a rail. A camera that looks lovely over a roof needs to shorten its reach at a window. Even at rest the cats listen, groom, follow movement with their eyes and blink. Try calling out close to a pool and watch the surface.

## Auf Deutsch

Eine getigerte Katze wacht 1926 zwischen tickenden Uhren auf. Im Wasser vor der Werkstatt blickt ihr ein blaugrauer Kater entgegen. Für ihn ist es 2126. Was unter der Pfote der einen als Samenkorn beginnt, trägt den anderen eines Tages über eine ganze Gasse. Auf dem Weg zur Sternwarte wechseln sich beide ab. Die Stadt bleibt nach dem Ende offen.

## Media

| 1926 | 2126 |
| --- | --- |
| [![The workshop roof, 1926](../../public/media/past.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/past.webp) | [![The same view two centuries later](../../public/media/future.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/future.webp) |
| [![The tabby](../../public/media/tabby.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/tabby.webp) | [![The blue-grey tom](../../public/media/blue.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/blue.webp) |

- [Cover, JPEG](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg) and [opening image](https://echoes-of-velora.kitchen-build.workers.dev/media/menu.webp)
- [The workshop](https://echoes-of-velora.kitchen-build.workers.dev/media/workshop.webp), [the glasshouses](https://echoes-of-velora.kitchen-build.workers.dev/media/glass.webp) and [the observatory](https://echoes-of-velora.kitchen-build.workers.dev/media/stars.webp)
- [Film, MP4 with sound](https://echoes-of-velora.kitchen-build.workers.dev/media/velora.mp4) · [Bundled media](../../public/media)

All stills are 1920 × 1080 exports from Photo mode on High in Firefox. We staged views with copies of local saves from a completed playthrough, set the camera using the game's controls and exported PNGs. The paired rooftop images use the same camera placement. Sharp compressed the web copies. All lighting, focus blur, fur and scenery in these pictures come from the game.

The film uses the running browser game with the display hidden. We recorded individual shots, beginning from a new game or a staged save, using normal movement and interaction controls. A local recording harness stepped the browser frame clock at 30 samples per second of game time and read the actual WebGL frames. The game's own Web Audio graph rendered on the same timeline into a stereo offline context. The edit also layers phrases from the game's own score over the captured footsteps, calls and ambience. FFmpeg assembled 16 shots into 41.2 seconds at 1920 × 1080, balanced sound, faded the beginning and end and encoded H.264 and AAC. There is no generated video, interpolation or external music. This edit cannot measure how fast a device runs the game. The [real-time tests](../testing.md) use the ordinary browser clock and start without staged saves for the journey.

Credit **Echoes of Velora · Arne Franz** and link the [source](https://github.com/arnefranz-del/echoes-of-velora) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Indicate changes. See [asset rights](../assets.md) for the scope of the licence and the independent licences on source material.

## Creation and tools

- **Concept and project direction** by Arne Franz. Development, testing and media production with OpenAI Codex. The project began with a playable roof, two coats and a crossing. Work on the cat rigs, audio, input and website proceeded in parallel. We compared rendered scenes, adjusted structure, light and materials and used a complete keyboard journey to test progress and recovery.
- **Model use during production** included a GPT-6-based Codex coding agent and OpenAI image generation for texture studies. No more specific model variant or image model identifier has been verified. The images inform material maps on articulated three-dimensional forms.
- **During play** both the game and site run locally in the browser after downloading static assets. They make no AI requests. Audio comes from the Web Audio graph. The project uses no player accounts or API keys.
- **Tools** include TypeScript, Vite, Three.js, GLSL, WebGL 2, Web Audio, HTML, CSS, SVG, Node.js, glTF Transform, Sharp, Playwright, FFmpeg, GitHub Actions and Cloudflare Workers Static Assets.
- **Time and usage** are only partially recorded. The [Git history](https://github.com/arnefranz-del/echoes-of-velora/commits/main/) starts on 13 December 2026. A release manifest records a build time. Neither records total development hours. There are no complete token, model-call or spending totals. No estimate is supplied.

## Form preparation

[Field values](fields.json) cover the project and project details sections of the [OpenAI Showcase Gallery form](https://openai.com/form/showcase-submission/) as checked on 13 December 2026. Choose Game, Yes for Codex and No for an additional coding agent. Specialist agents ran within Codex. Use Arne Franz for the public author credit. The personal email and any optional personal profile belong only in the private submission. Review current terms at submission time. No form has been sent and no terms accepted on the author's behalf.

The public game is a single-player rooftop adventure. It requires WebGL 2. Scenery beyond the route is decorative. Browser and hardware limits, untested devices and save behaviour are listed in [known limitations](../limitations.md). Human completion time has not been measured.

