# Moving through Velora

Open **Controls** to see a guide for keyboard and mouse, touch or gamepad. Selecting a guide leaves your input settings unchanged. The camera follows the cat. Hold a direction and the cat keeps that course as the view turns. Release, then press again to move relative to the new view. Small steps and brief reversals leave the camera steady. Drag to look around or turn **Follow the cat** off in Settings. Photo mode always gives you the camera.

Press **H** to hide or restore the on-screen controls. On touchscreens the action buttons have labels. With hints on, the jump control lights up when the cat faces a reachable workbench, suitcase, crate or skylight. Tap Jump once. Walk off to come back down. On the bench, try the alarm in both years. On the rug, walk into the yarn or bat it with **Interact**. At the shelves, press **Interact** to push a spool off the edge. Bat it again once it stops. Through the cat flap, try winding up the mouse. None of these toys is required to finish the game.

At an open edge the cat brakes and looks down. Press Jump twice in quick succession to reach a distant roof. Holding the button counts once. Where the first press would leave the cat over empty air, the cat waits on the roof for a possible second press. You can walk down to a safe awning and hop back up. The edge check still applies when jump and balance assistance is off.

With **Show objectives** on, sniff to light a route to the next clue. The lights mark supported surfaces and jump landings. Prints instead show the other cat’s recent steps. The guides do not steer the cat. At the ticket booth or flower stall, call or interact, wait for the gift to land and interact again to bat it away.

| Action | Keyboard and mouse | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Move | W A S D or arrows | Left dial | Left stick or D-pad |
| Sneak | Hold X or Ctrl | Inner ring | Hold LT |
| Run | Hold Shift | Outer ring | Hold RT |
| Jump, press twice for distance | Space | Up arrow | A |
| Interact or switch cats at a moon basin | E | Paw | X |
| Sniff | F | Nose | Y |
| Meow or call the other cat at a basin | M | Calling cat | B |
| Change resting pose | R | Moon | LB |
| Look | Drag the scene, Q and C turn | Drag outside the controls | Right stick |
| Zoom | Wheel | Pinch the scene | LT and RT in photo mode |
| Reset view | Home | | Press the right stick |
| Hide or show the interface | H | | |
| Map and journal | J | Book icon | View |
| Photo mode | P | Camera button | RB |
| Pause | Esc | Pause button | Menu |
| Return to safety | Backspace | | |
| Ask for eye contact while standing still or sitting | Look at camera button | Same button | |
| Capture a photo | Enter | Shutter button | A |
| Hide photo controls | H | On-screen control | View |
| Leave photo mode | P or Esc | Close button | B or RB |

For a portrait, sit down, wait for the movement to settle and enter Photo mode. Choose **Look at camera**. Swing the camera to the front and zoom in. The cat turns its head within a natural range and relaxes its gaze if the camera moves behind it. The toggle resets when Photo mode closes. Time and the simulation stay still while you frame a picture.

After the ending, stop on a broad, flat roof or inside the workshop. Sit or stand still, open Photo mode and select **Both cats**. The second cat sits down beside you and the camera turns towards both faces. You can still orbit, frame, zoom and change the gaze. Select the same button again to restore the single portrait, or exit to return to the original view. Try another spot if you are near an edge, a basin or a piece of furniture.

After the final scene, **Save postcard** downloads the cover illustration as a JPEG. The postcard also appears at the end of the city journal (**J**) in any completed save.

Use **X** with W A S D if your browser reserves Ctrl+W to close a tab. Gamepad labels follow the standard Xbox-style layout. Press a button to let the browser detect the pad. Gameplay accepts the first connected device with a standard mapping. Use the on-screen interface or keyboard for menu navigation.

## Input lifecycle

[Controls](../src/ui/input.ts) tracks the movement dial and camera pointers separately. Two camera fingers pinch. A finger on the dial can stay in place while another moves the camera or presses Jump. The controller handles [pointer capture and cancellation](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), browser focus, page visibility and changes to the viewport. It treats an unavailable or [blocked Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getGamepads) as an absent controller.

- Set the mode to `play`, `photo` or `off`. The latter lets menus handle their own shortcuts.
- `sample(dt)` consumes the pending jump and camera deltas. Supply seconds. Positive yaw looks left, positive pitch looks down and positive zoom moves away. Apply those deltas once. Hold the jump request until the next physics tick if a rendered frame has no simulation step.
- `reset()` drops held input. `dispose()` also unregisters the listeners.

## Browser checks for a release build

The [controls walkthrough](../tests/controls.mjs) opens `/play/` in two temporary browser contexts. It needs Node.js 22.13 or newer in the 22.x line, or Node.js 24 or newer, the locked development dependencies and a Chromium browser with WebGL 2. Run the following in the project directory.

```sh
npm ci
npx playwright install chromium
npm run build
npm run preview -- --port 4173 --strictPort
```

In another terminal, run `node tests/controls.mjs`. With a local installation of stable Google Chrome, skip the browser installation and run `CHROME=1 node tests/controls.mjs`. Set `SITE` to an alternative preview origin if needed. The default is `http://127.0.0.1:4173`.

The script selects Low graphics in Settings. It watches the read-only `veloraStatus()` snapshots and the visible interface. Input comes from Playwright or Chromium touch events. Each step waits for the relevant result, with up to three minutes for slow software rendering. Allow several minutes for the full check.

- Desktop checks cover keyboard movement, holding a jump, menu focus and shortcuts, the journal, inverted mouse look, wheel zoom and a PNG download.
- The 844 × 390 landscape check emulates a touchscreen. It exercises all five action buttons, moves the dial while dragging the camera and jumping, cancels the three touches together, then checks pinch zoom, photo export and HUD navigation.
- Audio starts under Chromium's user activation policy. The checks cover the locked state, mute and volume settings, startup, suspension and resumption. They cannot establish speaker output or perceived sound quality.
- A second tab exercises focus loss while a turn key is held. Headless Chromium can leave background tabs visible. A navigation away and back also checks that the heading is saved on page hide. The output distinguishes a suspended page restored from browser history from a fresh title screen that requires Continue.

The downloaded PNGs and any failure screenshots stay under `.local/controls/`. The script exits with a nonzero status on failure.

## Isolated development checks

A standalone Playwright harness used Headless Chrome 158. Desktop checks covered keyboard movement and actions, key repeat, drag, wheel, inverted Y, focus loss and off mode. Browser-emulated touch covered the dial, all five actions, three simultaneous pointers, pinch, cancellation, lost pointer capture and visibility changes. The standard controller check supplied simulated axes and button states. No physical gamepad or touchscreen was used for these checks.

The isolated touch overlay was inspected over a game capture at 320×568, 390×844, 568×320, 844×390, 1024×1366 and 1180×820 CSS pixels. All six targets fit, with diameters of at least 44 CSS pixels.
