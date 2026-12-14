# Echoes of Velora · Showcase kit

**Two cats. One city. Two hundred years.**

[Play in English](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Play in German](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=de) · [Compare the two eras](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en) · [Source](https://github.com/arnefranz-del/echoes-of-velora) · [Watch the film](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#film)

[![Cover illustration of two cats together on a roof at sunset](../../public/media/share.jpg)](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg)

## Short description

A tabby calls from a rooftop in 1926. A blue-grey tom answers from 2126. Switch cats at the water’s edge and find a way to the observatory.

## Project story

In 1926, a tabby wakes in a clockmaker’s workshop. On the roof, she looks into a basin of water. A blue-grey tom looks back. He’s standing on the very same roof in 2126.

Play as both cats and switch between them at the moon basins. The tabby nudges a seed. It rolls a few inches. By the time the tom comes along, it’s had two hundred years to grow.

Follow the light on the observatory dome through three districts, from the tram stop at Copper Market to the Glass Gardens and the roofs of Star Heights. Take a detour to look for fifteen memories, curl up in the sun or linger over a photograph. You can keep exploring after the story ends.

## What changes when you cross

Both cats share one map. Each time you switch, the camera keeps its bearings while the city changes. A decision in 1926 can alter the ground under the tom’s paws in 2126. When a new path appears, you can walk it in either direction. A clue found in 2126 may send you back to 1926 to make a change.

The tabby is slender and her voice carries high above the market. The tom is heavier, with a deeper call. On narrow beams their tails help them balance. At a window the camera moves closer so you can see where a paw will land. At a moon basin, try calling out. Listen for the other cat and watch the water.

## Auf Deutsch

Eine getigerte Katze wacht 1926 in einer Uhrmacherwerkstatt auf. Als sie draußen in eine Schale mit Wasser schaut, blickt ihr ein blaugrauer Kater entgegen. Er steht auf demselben Dach. Für ihn ist es 2126.

Du steuerst beide Katzen. Eine Spur, die der Kater findet, kann dich zurück ins Jahr 1926 führen. Was die Getigerte dort mit einem Pfotenstups verändert, öffnet ihm zweihundert Jahre später einen Weg. Folge dem Licht der Sternwarte durch drei Viertel. Unterwegs kannst du 15 Erinnerungen finden, fotografieren oder in der Sonne ein Nickerchen machen.

## Media

| 1926 | 2126 |
| --- | --- |
| [![Copper Market, 1926](../../public/media/past.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/past.webp) | [![The same view two centuries later](../../public/media/future.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/future.webp) |
| [![The tabby](../../public/media/tabby.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/tabby.webp) | [![The blue-grey tom](../../public/media/blue.webp)](https://echoes-of-velora.kitchen-build.workers.dev/media/blue.webp) |

- [Cover, JPEG](https://echoes-of-velora.kitchen-build.workers.dev/media/share.jpg) and [opening image](https://echoes-of-velora.kitchen-build.workers.dev/media/menu.webp)
- [The workshop](https://echoes-of-velora.kitchen-build.workers.dev/media/workshop.webp), [the glasshouses](https://echoes-of-velora.kitchen-build.workers.dev/media/glass.webp) and [the observatory](https://echoes-of-velora.kitchen-build.workers.dev/media/stars.webp)
- [Film without text, MP4 with sound](https://echoes-of-velora.kitchen-build.workers.dev/media/velora.mp4) · [Bundled media](../../public/media)

The cover, game title background, market scenes and individual portraits are 1672 × 941 illustrations. We made them with OpenAI image generation using cat studies, private photo references and views of the game. The cover also appears as a keepsake at the end of the journey.

The six [district views](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#city) are 1920 × 1080 screenshots. Each pair uses a shared camera position and direction. We placed the cats on walkable roofs and captured the game’s Photo mode on High in Firefox. Sharp compressed the PNGs for the web.

### Both cats in the game

This frame shows the two 3D models in Photo mode after the story ends. Try **Both cats** on a flat roof and move the camera around them.

[![The tom tilts his head towards the tabby on the roof at Copper Market](at-the-market.webp)](at-the-market.webp)

### The Longest Leap

[Watch the film and read the letter](https://echoes-of-velora.kitchen-build.workers.dev/?lang=en#film) · [Film mit deutschem Brief](https://echoes-of-velora.kitchen-build.workers.dev/#film) · [Text and scene descriptions](../film.md)

This 41-second film follows Motte through the workshop window and Juri up to the observatory. You can read her letter as you watch, choose sound captions or turn off the text. There is no spoken dialogue.

We recorded 16 shots of the running game with the interface hidden. We used the normal controls, starting with a new journey or a staged save. A local recording tool advanced the browser clock at 30 frames per second of game time and captured each WebGL frame. The game’s own Web Audio mixer rendered the same timeline in stereo. The edit layers phrases from the score over footsteps, calls and ambient sound. We recorded all 16 shots again for the revised city, retaining the original mix and timings.

FFmpeg assembled 1,236 frames into 41.2 seconds at 1920 × 1080, balanced the sound, added opening and closing fades and encoded H.264 video with AAC audio. The film uses no generated video, interpolation or external music. To measure game performance, use the [real-time tests](../testing.md) and [release reports](https://github.com/arnefranz-del/echoes-of-velora/releases). The full journey test starts without staged saves.

Credit **Echoes of Velora · Arne Franz** and link the [source](https://github.com/arnefranz-del/echoes-of-velora) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Indicate changes. See [asset rights](../assets.md) for the scope of the licence and the independent licences on source material.

## Creation and tools

- **Concept and project direction** by Arne Franz. Development, testing and media production with OpenAI Codex. The first playable scene linked two rooftops. Work on the cat rigs, audio, input and website proceeded in parallel. We compared rendered scenes, tuned the lighting and materials and replayed the full journey with keyboard input to test progress and recovery.
- **Model use during production** included a GPT-6-based Codex coding agent and OpenAI image generation for the title art, portraits and textures on the cats’ coats, façades and plants. We could not verify more specific model identifiers.
- **During play** both the game and site run locally in the browser after downloading static assets. They make no AI requests. Audio comes from the Web Audio graph. The project uses no player accounts or API keys.
- **Tools** include TypeScript, Vite, Three.js, GLSL, WebGL 2, Web Audio, HTML, CSS, SVG, Node.js, glTF Transform, Sharp, Playwright, FFmpeg, GitHub Actions and Cloudflare Workers Static Assets.
- **Time and usage** are only partially recorded. The [Git history](https://github.com/arnefranz-del/echoes-of-velora/commits/main/) starts on 13 December 2026. A release manifest records a build time. Neither records total development hours. There are no complete token, model-call or spending totals. No estimate is supplied.

## Form preparation

[Field values](fields.json) cover the project and project details sections of the [OpenAI Showcase Gallery form](https://openai.com/form/showcase-submission/) as checked on 13 December 2026. Choose Game, Yes for Codex and No for an additional coding agent. Specialist agents ran within Codex. Use Arne Franz for the public author credit. Keep contact information out of this public kit. Review current terms at submission time. This kit is a draft. No submission has been sent or terms accepted on the author’s behalf.

This single-player game requires WebGL 2. The playable city follows a network of connected roofs, gardens and walkways. Buildings in the distant skyline are scenery. Browser and hardware limits, untested devices and save behaviour are listed in [known limitations](../limitations.md). Human completion time has not been measured.
