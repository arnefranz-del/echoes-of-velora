# Known limits and recovery

## Playing

- Use a browser with JavaScript and WebGL 2. If the graphics context fails, the game offers a reload. Check hardware acceleration or try another current browser if the error recurs. Keep the tab with your progress open until you have exported it, when possible.
- **Automatic** starts at Medium on a desktop or Low with a coarse pointer. It adjusts the 3D image if frames stay slow or stutter repeatedly. An existing fixed setting is preserved. If performance remains uneven, choose **Low** and close other graphics-heavy pages. The highest setting includes effects such as reflections on wet paving and stronger shadow detail. The resolution under Graphics describes the 3D image. It follows the window, pixel density, quality setting and pixel budget. Full screen is optional on supported browsers. A particular frame rate cannot be guaranteed.
- The city is a connected network of rooftops, walkways and gardens. Distant buildings extend the skyline. You can enter the workshop. Only the connected roofs, landings and canopies can be explored. The streets below, the elevated train and distant skyline are scenery. The cat stops before an unsupported takeoff. There is still an emergency return for an invalid position. Backspace returns to the last safe resting place or the workshop if you have yet to reach one.
- The cover portraits use a fixed camera. Their range of motion is deliberately small. Only the inside of the fur outlines moves. The small areas of sky behind the birds are approximations. The original picture and the play link remain available when the browser blocks canvas reads or motion is reduced.
- Foot placement and balance are procedural. Loaded paws follow the treads. Very abrupt reversals, small roof tiles and ornamental details can still produce slight sliding. A paw may miss the clock lever slightly from the edge of its reach. The yarn and spools stay in the workshop. Reloading puts the toys, wind chimes and paper planes back at rest. Very close photographs can expose seams in fur, whiskers crossing nearby objects, or the camera shortening its reach to avoid a wall. Eye and water reflections are approximations. The [cat notes](cats.md) describe the rig and its limits.
- The light trail is a local guide to reachable clues. If a valid route cannot be found, for example on unusual stacked props, it stays dark. Check the map with J. The trail is separate from the other cat’s actual footprints.
- A missing model or texture can simplify the picture. Loading uses timeouts. On a slow connection, let the transfer finish, then reload to retry missing details. The first start fetches both years' art. There is no guaranteed offline cache.
- Progress is local to the current browser profile and origin. With storage denied or full, keep the page open and export your journey before closing. A backup can recover an earlier valid save. Replacing a journey explicitly can remove its backup. Use one playing tab at a time. Review import prompts before confirming. There is no cloud sync.
- The game can be completed with sound muted. Reduced motion limits decorative movement. The main adventure still needs visual navigation in 3D. A fully nonvisual route is unavailable.

## Verification scope

Desktop browser automation and touch emulation cannot establish performance or usability on a physical phone or tablet. Physical mobile hardware and gamepads have no acceptance measurement here. An isolated headless WebKit probe lost even an empty WebGL context on the test host. It confirmed the error path. Safari gameplay on actual hardware remains unverified.

The game has an ending and a return to exploration. There is no human play-time study. Scripted walks and individual frame captures cannot measure how long someone will play or how fast their device will render. See [verification](testing.md) and the [release reports](https://github.com/arnefranz-del/echoes-of-velora/releases).

