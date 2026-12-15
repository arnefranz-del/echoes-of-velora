# Building a city twice

A rooftop has one set of coordinates. In 1926 the cat can roll a seed towards a planter at its edge. In 2126 a mature tree may stand there. The image of the branch, the ground under the cat, the journal and the next hint all depend on the same small set of facts.

## Entry points

Vite builds German and English project pages, the game and a separate missing-page document. The site uses DOM controls, a small interactive SVG drawing and [illustrations and game stills](site.md). It never needs a Three.js context. The game entry at [play/index.html](../play/index.html) loads [play.ts](../src/play.ts), which owns the menu, pause, playing, photo, loading and ending states. Starting or continuing imports the renderer, starts the Web Audio graph from the input gesture and presents a loading indicator. The release manifest and all pages get their revision from the same build.

[Greeting](../src/ui/greeting.ts) maps the pointer into the current illustration, accounting for its crop. The [cover rig](../src/render/portraits/) projects each head and tail onto transparent canvases. Separate [silhouettes](../src/render/portraits/matte.ts) clip the source and output. Each [eye](../src/render/portraits/iris.ts) has its own pupil and aperture. The birds have an independent layer. The rig sleeps between gestures, blinks and flights. Hiding the illustration, starting the game or opening a dialog releases the canvases and closes the greeting voice. The greeting cannot write a save, move the player or turn on the game mixer.

The browser is the distribution target because a new player can open the same link as a developer and play without an installation. Three.js provides WebGL 2, skinning, instancing, shaders and glTF on that path. TypeScript also runs the pure state machine in Node tests. There is no game server, runtime model request or account.

## One frame

1. [Controls](../src/ui/input.ts) interpret keyboard, pointers and standard gamepads as commands and a movement sample. A pointer belongs to one control until it ends or is cancelled. Menu transitions and loss of focus clear pending input.
2. [Session](../src/core/session.ts) advances movement in 1/120 s steps. The browser caps one frame at 100 ms so a stall cannot become a long stride. The simulation also limits any single call to 200 ms. Jump is queued once, even if a display frame spans several steps. A time crossing holds motion. Taking a photo freezes the simulation while the camera remains interactive.
3. [Motion](../src/core/motion.ts) resolves contact, balance, jumps, low passages and recovery against the current [plan](../src/world/plan.ts). Horizontal axes are X and Z. Y is height and the observatory is towards negative Z. The camera has a separate collision test so it can fold in over a sill without moving the player.
4. [Story](../src/core/story.ts) builds the list of available actions, finds nearby candidates and applies a checked interaction. The session emits events for visuals, footsteps, cues, hints, saving and the ending. It rebuilds the plan and list when facts change. The DOM HUD, journal, [audio](audio.md) and [renderer](../src/render/view.ts) consume this state.
5. The frame loop stops on a hidden document. Returning to a paused game requires an explicit resume. Context loss enters a recovery screen. Isolated asset failures instead name the missing art in diagnostics and allow fallback materials or omitted details. The transfer timeout is 18 seconds per glTF model and 22 seconds per texture or sky.

### Following the cat

[Follow](../src/ui/follow.ts) separates the camera yaw from the heading used for movement. A held key or stick keeps its starting frame of reference. A deliberate direction change starts from the new view. Small adjustments and blocked motion leave the orbit alone. The view can complete an assisted leap after release. Manual look takes priority and Photo mode bypasses follow. [ChaseCamera](../src/render/camera.ts) handles wall clearance and gives an idle paw room beside the clock or yarn. When backing through the cat flap, the view stays on one side of the door until the cat clears both steps. A separate pitch adjustment keeps the lens above the workshop floor as the cat descends. If the planter is behind the view after tipping the gutter, the camera follows the water. Another step or a manual look cancels the turn, and reduced motion skips it entirely.

For a short jump onto a prop, Motion checks the approach, the lip, clearance along the arc and an inset for the paws. A nearby landing can delay forward travel until the cat has enough height. Free movement and unaided jumps are still available. A perch cannot replace the last safe checkpoint. A second press within 460 ms of takeoff extends the arc only if it clears the intervening surfaces and reaches a safe landing in the original direction. Lower awnings give the cat somewhere to drop. On a straight, assisted jump across a gap between roofs at similar heights, a late second press can add up to one step of lift. The original 4.8 metre range, horizontal speed limit and collision checks still apply. [Edge checks](../src/core/edges.ts) use the union of supporting decks so crossing a shared seam stays possible. Before leaving the roof, the cat checks a free or assisted landing. If only a longer leap reaches the other side, the additional tap is possible from the edge. Otherwise the cat brakes and looks down. The fallback for invalid positions is still in place.

The default boom extends to 3.34 metres. The camera checks nearby obstructions and anticipates a closing gap during a turn. In the [paw solver](../src/cats/stride.ts), loaded paws retain a contact point as the body turns. Visible [stone treads](../src/world/treads.ts) and ground contacts use the same heights. The motion root travels along a continuous ramp.

[Sniff guidance](../src/core/trail.ts) uses a local quarter-metre grid of the active plan. It respects walls, steps, exposed edges and unlocked crossings. The path is built on demand and reused until a detour or interaction invalidates it. [Guide lights](../src/render/guidelights.ts) only appear during play when objectives are enabled. The other cat's tracks come exclusively from actual steps.

The [rear veranda and side roofs](../src/world/detours.ts) share a plan with the main path. The pot rims and blocking volumes use the same [planter locations](../src/world/planters.ts). [Yarn](../src/core/yarn.ts) and [spools](../src/core/spools.ts) run on fixed steps, with separate positions per era, friction on the rug and a small bounce against furniture. A [clockwork mouse](../src/core/clockwork.ts) runs a circuit behind the workshop. The toys, the [paper planes](../src/world/letters.ts) and the neighbours’ replies never gate the story. A call at the ticket counter or the flower stall creates a [temporary gift](../src/core/counter.ts) near the calling paw. The position stays fixed if the cat leaves. The gift is distinct from the collectible ticket. These events stay out of the save.

## The routes

<details>
<summary>The six causal chains, with puzzle spoilers</summary>

| Where | Earlier action | Later effect |
| --- | --- | --- |
| Copper Market | Nudge the seed and tip the roof gutter | A tree bridges the roof gap |
| Glass Gardens | Align two water spouts | The channel supports giant leaves for the crossing |
| Dovecote | Carry a prism and leave it in shelter | Recover it and direct light to the rising path |
| Star Heights | Reveal a pattern on the star chart | Ring the three bells to open the observatory approach |
| Western balcony, optional | Read the wind and free the vane | Call the swallows back and find a feather |
| Tram stop, optional | Secure the last tram | Ring its bell to reach the hanging garden |

Feli can plant the seed on her very first visit to the roof. If she waters it before Tayo has seen the gap, the first sight of the branch also satisfies the gap discovery. A player who first visits 2126 gets the original empty-pot clue. Both orders converge on the same saved state.

The prism belongs to one era at a time. Possession is derived from pickup, deposit, retrieval and installation flags. Crossing early cannot duplicate it. A wrong bell restarts the phrase or keeps a matching prefix. Backtracking after the last scene leaves all solved paths available.

</details>

## A durable checkpoint

[Version 1](../src/core/types.ts) stores era, stable story flags, discovery and station IDs, west and east spout angles, bell progress, vane state, safe position and camera heading. It omits animations, transient camera motion, particles and geometry. Imports and stored JSON pass the same [reader](../src/core/storage.ts). It checks types and bounds, flag dependencies, era and accessible ground. A valid-looking coordinate behind a locked route is insufficient. A checkpoint that used to be valid inside a newly solid planter is moved to clear ground on the same roof. Other inaccessible or inconsistent positions still fail validation.

The active slot is `velora.save.v1` in local storage. Ordinary writes commit the current save first and try to keep the previous valid value as a fallback. Before writing, the store compares the values last observed with the current slots. This detects many conflicts between tabs but cannot make multiple browser writes atomic. A blocked or full store leaves a session in memory. Players can export a JSON file and confirm replacement on import. Graphics, controls, language and sound settings are separate. See [recovery tests](resilience.md).

## Light, distance and animation

The renderer builds recurring structures from a [kit](../src/render/kit.ts), batches them in [city.ts](../src/render/city.ts) and culls groups and props around the camera. It combines local material maps, environment lighting, directional light, contact shading and atmosphere. Near shadows follow the player. A cached longer-range depth map on High gives the distant roofs relief. Rain on stone, pool reflections, light shafts and the lens have their own budgets. Medium and High prepare the opposite era behind the loading screen to limit shader work at the first pool. The cats share one animation vocabulary with separately proportioned rigs and coats. See [Sculpting the cats](cats.md).

In 2126 the [terraced towers](../src/render/futureGardens.ts) surround the familiar landmarks. The [elevated line](../src/render/futureTransit.ts) curves around Copper Market. The train and [pedestrians](../src/render/neighbours.ts) stay outside the jump network. Neighbours turn to face a nearby cat and respond to a greeting.

| Setting | Maximum pixel budget | Local sun shadow | Cat detail |
| --- | ---: | --- | --- |
| Automatic (desktop) | 1,440,000 during play | 1024², variable refresh | Full |
| Automatic (coarse pointer) | 750,000 during play | Contact shading only | Reduced |
| Low | 750,000 | Contact shading only | Reduced |
| Medium | 1,728,000 | 1024² | Full |
| High | 3,840,000 | 2048² | Full |

[FrameBudget](../src/render/budget.ts) lowers the resolution and distant detail after two slow 1.38-second windows and restores a step after five fast windows. A window counts as slow below 28 fps, or below 42 fps when at least 14% of frames take 45 ms or more. A fast window needs over 48 fps with fewer of these long frames. All timing stays local. The desktop pixel ceilings are 1,440,000, 1,036,800 and 714,000. With a coarse pointer they are 750,000, 560,000 and 420,000. Photo mode restores the selected preset’s full budget until the player returns to the game. HTML controls always render independently.

[Static prop batching](../src/render/batch.ts) merges compatible opaque parts sharing a material before placing the model. The workshop walls also gate visibility through the window. Projecting each street’s bounds through a padded opening removes hidden color draws and preserves the layers used by shadows and reflections. A second test rejects offscreen material batches against the view frustum. Use `City.mount` for any local geometry that rotates or moves. Its parent sphere is measured in world space, and each transformed mesh uses Three’s regular visibility test.

For the live Medium shadow map, [SunReach](../src/render/depth.ts) checks which static objects can cast into the camera frustum. An object outside a plane can be skipped only if the shadow travels farther out. One extra metre covers leaf motion, filtering and camera movement. Moving groups keep their ordinary shadow test. High retains every reflected view, and Low has no live sun map.

The renderer also caps device pixel ratio at 1.35 or 2 on High. The settings screen shows the drawing buffer size or its initial estimate before starting a game. After at least four seconds of play, the pause menu also displays the latest local frame rate. [PlayRate](../src/render/budget.ts) divides the count of play-frame intervals by their uncapped duration in the last complete sampling window. It ignores loading screens and photos, resets on resume, window resize or a change of preset, and writes nothing to storage. Full screen is available when supported by the browser. Changing quality updates buffers and detail. A visible pause menu redraws the scene once with zero elapsed time after a quality change or resize. This prepares the new buffer without advancing the simulation or restarting the frame loop. Repeated crossings reuse the renderer. Its disposal path releases geometry, materials, textures and render targets. The [browser checks](testing.md) sample resource counters after warm-up.

## Adding a district

1. Extend district types, labels and boundaries, then place safe platforms and stations for both years in the plan. Keep existing station and discovery IDs stable.
2. Add each distinct transformation to the story rules and save validation. Include prerequisites, a way back after an early crossing and a bilingual hint. Migrate the save version if existing states would change meaning.
3. Build the district with the city kit. Check the route from cat height in both directions. Verify that every decorated path and its walkable surface agree before adding distant detail.
4. Extend the journal map, sound mix, memory counts, both languages, asset register and tests. Run a fresh-input journey and resume an old save. Review the new view on Low as well as High.

