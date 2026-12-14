# The two cats

Feli, the 1926 tabby, has a lighter build, one caramel forepaw, olive-green eyes, a white chin, cinnamon flecks and a very dark stripe along the spine. Tayo, the 2126 tom, has a wider skull, deeper chest, heavier paws, a thicker tail, solid plush slate-grey fur and round copper eyes. Both use a shared arrangement of articulated cross sections. The geometry, rig and motion were authored for this project in [TypeScript](../src/cats/).

## Coat artwork and rendering

The four 1254 × 1254 colour studies were generated for this project with OpenAI image generation. Owner-supplied photographs informed the proportions and markings of the two characters. The photographs, their surroundings and their metadata are excluded from the project. Each cat has a frontal portrait, profile and full side view on one plate. A third plate shows both cats from above, and a fourth provides the continuous pattern across the breast and forelegs. The only image conversion for distribution was PNG to WebP using Sharp with quality 93, effort 6 and smart subsampling.

| Local file                            | Role                              |   Bytes |
| ------------------------------------- | --------------------------------- | ------: |
| [1926.webp](../public/cats/1926.webp) | Tabby portrait, profile and flank | 392,634 |
| [2126.webp](../public/cats/2126.webp) | Blue portrait, profile and flank  | 367,054 |
| [back.webp](../public/cats/back.webp) | Shared dorsal studies             | 228,716 |
| [front.webp](../public/cats/front.webp) | Shared chest and paws | 391,390 |

The game samples the images as colour on a deforming 3D surface. Hand-placed coordinates follow the eye corners, bridge, muzzle, ears, shoulder blades, legs and toes in the rest pose. The material blends overlapping projections in linear colour space, then applies the scene lighting. Tapered guard hairs inherit the colour and skin weights under each root. Neighbouring hairs follow small waves along the fur, with shorter fibres around the eyes, chin and paws. Both detail levels also use a generated, mipmapped undercoat. The rig uses no third-party animal models, texture packs or motion capture. No image generation or external image service runs during play.

The animated heads use the same studies as the [illustrated portraits](showcase/README.md). The portrait artwork stays separate from the rig. The whisker pads meet over the lip at rest. The lining of the mouth becomes visible as the jaw opens. The tongue rests inside the lower lip when calling and extends during grooming. The outer corner of each eye rises towards the ear, with a small tear duct at the inner corner. The iris follows the curved eyelids and a small reflection moves over the dark pupil. Fur from the side study wraps under the jaw and the frontal projection blends into the base of each ear.

## Integration

Call `createCat(1926)` or `createCat(2126)` and add its `root` to the scene. Await `loadCoat()` during scene loading. It resolves to `true` when the individual coat and the shared back and chest plates are all available. If a secondary image fails, the other projections remain. If the main image fails, a generated coat and iris colours remain available. The two cats share the dorsal texture until the last rig is disposed.

Set the root to the player position and yaw before every `update(dt, pose, plan)`, including a paused frame. The rig adjusts its own height and tilt. For a standalone portrait or a flat test surface, omit the plan and supply the full root orientation. The rest plane is local Y = 0. Forward is local −Z. Distances are in metres, time is in seconds and turn rate is in radians per second. Feed actual ground speed so a blocked player stays planted. Attach a carried item to `mouth` and remove it before disposing of the cat.

The gait blends a low walk, a diagonal trot and a faster asymmetrical stride. The [stride controller](../src/cats/stride.ts) uses both distance and the turn around the cat’s centre. A loaded paw holds its world position and heading. As it lifts, the front and back legs follow different arcs into the bend. The body leans into the turn. On stopping, raised paws finish their step before the other legs draw in. Inverse kinematics bends elbows and knees in opposing directions.

The [ground sampler](../src/cats/ground.ts) fits the trunk to the slope beneath the shoulders and hips. The feet land on the individual horizontal stones, using the [same dimensions](../src/world/treads.ts) as the rendered stairs. Going up, the toes lift before they cross the next riser. Going down, the heel clears the edge before the leg extends. The head follows only part of the slope. Foot placement changes the visible pose and paw shadows. Travel, collision checks and the camera use the original continuous route.

Sitting, grooming, stretching and curling reshape the spine and limbs as a group. The tail follows a chain of tangents with a different sweep for narrow ledges. The head includes curved eyes, closing eyelids, movable ears and jaw, whiskers and a tongue. The cat turns to look into a basin or down at a nearby keepsake within its field of view. Each pair of [corneas](../src/cats/eyes.ts) uses a shared gaze, an iris with radial fibres, a shaded inner corner, a pupil that dilates inside the workshop and a view-dependent wet highlight. The shader keeps the pupil upright and compensates for the decreasing area of the eye during a blink. The lids carry fine hairs with a second strip of pigment sampled outside the orbital rim. When a cat settles, its upper lids relax and take longer to reopen. The two animals blink at different times. Looking at the lens holds the eyes slightly narrowed while the game clock is still. Returning to play continues a blink exactly where it stopped. The reflective sky and window in the eyes are shader approximations. The second cat at a basin uses the actual rig on a small render target. It can lift its head and answer a call through the water.

When the cat stops, [the gaze](../src/render/attention.ts) can follow a loose spool, the wind-up mouse, the yarn or a paper plane. Feli follows the seed to the soil and glances back at the new leaves. A swat starts at the toy’s original height, so batting a reel on the rug takes a lower swing than knocking it off the shelf. The ears and neck join the turn. Running takes priority, and the head movement has no effect on steering or the camera.

After the ending, [Photo mode](input.md) can seat that same second rig next to the first one. A [ground check](../src/world/portrait.ts) tests both footprints and tries the other side if a wall or edge blocks the pose. The tabby faces the lens. The tom turns slightly towards her and follows the lens with his eyes. The two tails curve away from one another. The camera pivots around their midpoint. The duo uses an off-axis fill to keep the darker coat legible in backlight. No additional animal, clock or saved coordinates are created.

Tayo’s coat keeps an even colour along the back and sides. The leap switches from stride to reach, with separate foreleg and hind leg compression on contact. Faster descents load the shoulders more. A crouch eases out after the hind paws settle.

## Cost and limits

`setDetail('low')` hides the guard hairs. `setDetail('high')` restores them. Counts are for one visible, grounded cat before shadow map, reflection and other scene passes. The coat, eyes and paw shadows use indexed geometry. The guard hairs use independent triangles. The sampler gives the ears and ruff almost twice as many strands per unit area as the flanks. A second coat projection follows the actual shape of the rump as the cross-sections taper. They do not write into the lens depth buffer, so tiny strands do not produce false dark points in screen-space ambient occlusion. The head carries 24 tapered muzzle whiskers and eight brow whiskers. Their transparent ribbons follow a projected tangent with coverage adjusted to the screen resolution. The four soft contact shadows share one mesh of 144 triangles. They follow the toes, fade as the paws lift and disappear together while the cat is airborne.

| Cat  | Low triangles / meshes | High triangles / meshes |
| ---- | ---------------------: | ----------------------: |
| 1926 |             34,600 / 4 |              70,229 / 5 |
| 2126 |             34,600 / 4 |              74,218 / 5 |

The contact solver samples walkable surfaces and the main steps. Small decorations, individual roof tiles and the studs on a basin are outside that model. A sudden reversal can shorten a stance, and a seated or curled pose uses the local resting plane. Guard hairs and whiskers have no individual collision model. Close views can reveal stretched fur at flexing joints. Parts of the coat contain baked shading. The eye surfaces have their own lighting model. Call `dispose()` when removing a cat permanently to release its geometry, materials, textures and skeleton.

## Validation

Run `node --import tsx --test tests/cats.test.ts tests/attention.test.ts tests/footwork.test.ts` after installing the locked dependencies. The checks cover joint indices and weights, pigment attributes, the procedural fallback, both detail levels, triangle budgets, chin alignment and ground contact in ten settled actions, stance locking on a level plane and two inclines, paw shadow fading, lifted feet when airborne, the mouth attachment, eye shape, pupil dilation, paired head turns, eyelids and blink timing across photo mode, the final sleeping pose and geometry disposal. The footwork tests track vertices on both cats through bends, pauses and stops. They also walk the simulation up and down both staircases, checking the soles against the actual stone triangles. World collisions and camera framing require the separate game walkthrough.
