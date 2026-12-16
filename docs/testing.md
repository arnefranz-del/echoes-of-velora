# Verifying the game and site

From a clean checkout, follow the [README](../README.md#run-locally) to install dependencies. `npm test` runs Node's test runner through tsx. The checks cover physics, camera clearance, both rigs, causal prerequisites, navigation, malformed saves, import races, gesture handling, ground and water effects, lighting, scent trails, planted paws and safe stopping at roof edges. `npm run build` runs the type checker, builds the HTML entries and audits the output. The [CI workflow](../.github/workflows/check.yml) also matches the build revision to the checkout.

## Test a built copy

Browser checks are separate because they need working WebGL 2 drivers. Use a clean Git revision for the site check. An uncommitted workspace intentionally has no release revision.

```sh
npx playwright install firefox chromium
npm run build
npm run preview -- --port 4173 --strictPort
```

Run each check separately from the project directory in a second terminal. The browser scripts start disposable profiles. `SITE` sets a different origin, including a public one. The default is `http://127.0.0.1:4173`. For the Chromium checks, `CHROME=1` selects an installed Google Chrome, in place of Playwright’s Chromium. Keep the environment variable scoped to that command. If the headless test browser has no usable GPU, set `SWIFTSHADER=1` for the Chrome workshop, controls, touch or visibility checks. The option only applies to the local preview and the public Velora site. Use it for functional tests, never for GPU benchmarks. The touch test allows five times as much wall time for a slow software renderer. Its game clock, route and assertions are unchanged.

```sh
RECORD=.local/workshop node tests/roam.mjs
RECORD=.local/route EXTRAS=1 node tests/journey.mjs
RECORD=.local/early EN=1 SEED_FIRST=1 node tests/journey.mjs
node tests/display.mjs
CHROME=1 node tests/display.mjs
CHROME=1 node tests/controls.mjs
CHROME=1 node tests/visibility.mjs
CHROME=1 RECORD=.local/touch node tests/touch.mjs
RECORD=.local/touch node tests/transfer.mjs
node tests/resilience.mjs
CHROME=1 node tests/site.mjs
node tests/greeting.mjs
CHROME=1 node tests/greeting.mjs
node tests/trail.mjs
CHROME=1 node tests/trail.mjs
W=1920 H=1080 RECORD=.local/samples node tests/soak.mjs
```

The greeting check compares the actual face, body and tail pixels across mouse and touch input. It checks the height of the sky strip, motion during a flight, rest between flights, the absence of sound on the artwork, menus, both eras and reduced motion. The separate site test plays the two voice buttons and verifies their captions. Simulated clock steps isolate frames and do not measure performance.

The trail test plays the daily puzzle in both languages with keyboard, mouse and emulated touch. It verifies frame positions, score, replay, image failure and recovery, a JPEG download and clean dated links. Native share and clipboard calls use test doubles, so the test cannot send anything to a person or write to the system clipboard. No game saves or WebGL are needed.

The touch test creates a save by playing the first puzzle, then exports it and writes its own report in `RECORD`. The transfer test reads those two files, opens a fresh German Firefox profile and imports the save through the settings menu. Use the same source revision on both sides. The second test only accepts a loopback `SITE` and refuses other HTTP origins in the page. It can also check an extracted Web release served locally at `SITE=http://127.0.0.1:4186`.

The journey and soak scripts support `W` and `H` as CSS viewport dimensions. The renderer may draw fewer pixels at lower settings. Use `Q=high` for a High journey. For the soak test, `Q` is a comma-separated list. `START_Q=high` selects High on the title screen for the timed walk through the workshop window. Omit it for Automatic. The walk ends at the first basin. Compare runs at the same viewport and check the recorded buffer sizes. Leave other rendering and capture jobs stopped during performance measurement.

## What counts as evidence

| Check | Input and observation |
| --- | --- |
| [Workshop](../tests/roam.mjs) | Uses only movement and action keys for the route. Checks the visible controls, a short jump, the clock in both eras, walking down, batting yarn, returning through the window and turning follow off. There is no manual camera movement or centring on this route. |
| [Journey](../tests/journey.mjs) | Starts with no saved game. Clicks New journey and uses keyboard actions. Follows the main route through all three districts, uses a real reload with the prism, watches the ending, takes a two-cat portrait, restores the original camera and walks again. Checks the route lights, the ticket handover, a paw swipe, the clerk’s reply and the postcard download. `EXTRAS=1` includes the side paths, fifteen discoveries, every basin and the postcard in the journal after reloading. The longer trip also knocks down a spool, winds the mouse, takes a long jump and launches a paper plane. `EN=1` starts in English. Use `SEED_FIRST=1` in a separate run to play with the florist’s rose, plant the seed, reload, then water it before the first crossing. |
| [Display](../tests/display.mjs) | Read the web app manifest, decode all launch icons, then switch from Automatic to High at 1920 × 1080, resize the window, enter and leave full screen where available and check the size label. |
| [Controls](../tests/controls.mjs) | Real key and pointer events, audio activation, resting, photo controls and download, menus, focus, history, landscape touch emulation with three fingers and interrupted gestures. |
| [Touch](../tests/touch.mjs) and [transfer](../tests/transfer.mjs) | Start from the English project page in a 736 × 360 touch emulator. Cross to the market, reload, open the journal, export and import in another browser. |
| [Visibility](../tests/visibility.mjs) | A new Chromium process, isolated profile and two real tabs. Checks visibility state, paused simulation, released input and audio on return. |
| [Recovery](resilience.md) | Intentionally delayed, missing and timed-out local responses, damaged data, import, blocked storage, a full store, competing tabs, graphics changes and context loss. Faults are injected only into the test browser. |
| [Site](../tests/site.mjs) | Both languages, twelve viewport sizes from 280 to 2560 CSS pixels, keyboard and pointer control of the time dial, the miniature puzzle, both cat calls and replies, the district viewer, links, metadata, nine original texts, absence of video requests, build time and commit. The test observes the scheduled audio buffers in the page. It does not record or verify speaker output. |
| [Soak](../tests/soak.mjs) | Counts frames over elapsed browser time during a walk and at rest. Records frame interval percentiles and resolution. A quality change draws one still behind the pause menu without advancing the clock or changing the save. The route steps down onto an awning, runs towards the exposed edge, tries to jump into empty space and verifies that the cat stays on the awning. It tests a deliberate return separately. For each era, the last four samples in a twelve-switch series must stay within two units per counter for geometries, textures and programs. |

The browser exposes `window.veloraStatus()`, a read-only snapshot of current input targets, world state, camera, audio status, diagnostics and resource counters. The journey reads it to decide when to release keys or take the next action. It runs with the default follow camera. Each leg starts relative to the current view. At a partial turn the longer route can use Home to align the next precise move. No test-only teleport, save import, clock override or flag assignment is used to prove the journey. For visual reviews, separate sessions may import a checkpoint. Those screenshots serve a different purpose.

When `RECORD` is set, the journey writes `route.json` and milestone images. For a release, set `REVISION` to the expected full commit to make a mismatch fail. The soak test writes `measurements.json` and selected views. These files stay in the requested directory. Never point it at a folder holding personal saves.

## Reading the results

For a tagged version, use the verification report for that [release](https://github.com/arnefranz-del/echoes-of-velora/releases). The website can run a newer preview. Read its revision from the build panel or `/version.json` before comparing measurements. The counts from the WebGL renderer describe allocated resources. They are useful for spotting growth but cannot prove a particular VRAM footprint. A browser may mask the graphics adapter. A headless browser using software rendering can test interactions without representing normal graphics performance. Route duration includes scripted waits and captures. It does not estimate human play time.

Mobile emulation covers layout and input handling. Check a physical device separately for heat, system gestures, safe areas, orientation changes, audio interruption and memory pressure. See [known limitations](limitations.md).

