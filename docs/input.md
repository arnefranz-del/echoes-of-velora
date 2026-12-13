# Moving through Velora

The cat moves relative to the camera. Drag the scene to look around a corner before jumping. A tap of Jump is enough, even if the key stays down for several frames.

| Action | Keyboard and mouse | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Move | W A S D or arrows | Left dial | Left stick or D-pad |
| Sneak | Hold X or Ctrl | Inner ring | Hold LT |
| Run | Hold Shift | Outer ring | Hold RT |
| Jump | Space | Up arrow | A |
| Interact or change era | E | Paw | X |
| Sniff | F | Whiskers | Y |
| Meow | M | Calling cat | B |
| Change resting pose | R | Moon | LB |
| Look | Drag the scene, Q and C turn | Drag outside the controls | Right stick |
| Zoom | Wheel | Pinch the scene | LT and RT in photo mode |
| Recenter | Home | | Press the right stick |
| Journal | J | Journal button | View |
| Photo mode | P | Camera button | RB |
| Pause | Esc | Pause button | Menu |
| Return to safety | Backspace | | |
| Capture a photo | Enter | Shutter button | A |
| Hide photo controls | H | On-screen control | View |
| Leave photo mode | P or Esc | Back button | B or RB |

Use **X** with W A S D if your browser reserves Ctrl+W to close a tab. Gamepad labels follow the standard Xbox-style layout. Press a button to let the browser detect the pad. Gameplay accepts the first connected device with a standard mapping. Use the on-screen interface or keyboard for menu navigation.

## Input lifecycle

[Controls](../src/ui/input.ts) tracks the movement dial and camera pointers separately. Two camera fingers pinch. A finger on the dial can stay in place while another moves the camera or presses Jump. The controller handles [pointer capture and cancellation](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), browser focus, page visibility and changes to the viewport. It treats an unavailable or [blocked Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getGamepads) as an absent controller.

- Set the mode to `play`, `photo` or `off`. The latter lets menus handle their own shortcuts.
- `sample(dt)` consumes the pending jump and camera deltas. Supply seconds. Positive yaw looks left, positive pitch looks down and positive zoom moves away. Apply those deltas once. Hold the jump request until the next physics tick if a rendered frame has no simulation step.
- `reset()` drops held input. `dispose()` also unregisters the listeners.

## Development checks

A standalone Playwright harness used Headless Chrome 158. Desktop checks covered keyboard movement and actions, key repeat, drag, wheel, inverted Y, focus loss and off mode. Browser-emulated touch covered the dial, all five actions, three simultaneous pointers, pinch, cancellation, lost pointer capture and visibility changes. The standard controller check supplied simulated axes and button states. No physical gamepad or touchscreen was used for these checks.

The isolated touch overlay was inspected over a game capture at 320×568, 390×844, 568×320, 844×390, 1024×1366 and 1180×820 CSS pixels. All six targets fit, with diameters of at least 44 CSS pixels. Integrated HUD checks and hardware testing are separate.
