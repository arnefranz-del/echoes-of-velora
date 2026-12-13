# Contributing to Echoes of Velora

A good change should feel right from a cat's height. For example, when a rail gains a wider top, check whether you can walk its length, look over the edge and turn back in both years.

## Reproduce first

Follow the [local setup](README.md#run-locally). Include the revision, language, district, year, browser, viewport and quality level in bug reports. Describe what you pressed, what happened and what you expected. Mention whether a touch test used hardware or emulation. Crop any personal details out of captures. Never share credentials, a full browser profile or private photos.

## Make the change

- Start from `main`. Keep a patch focused and describe the reason for the change. Use descriptive commit subjects.
- Read [the architecture](docs/architecture.md) for the boundary between the plan, simulation and presentation. New paths need a return route and checks in both eras. Keep existing saves readable. Update validation and tests when changing persistent state.
- Keep visible strings in German and English. Pair sound and colour cues with another readable signal. Try narrow screens, keyboard focus, reduced motion and muted audio.
- Add a regression test for each fixed failure where practical. Run `npm test` and `npm run build`. Use the relevant [browser checks](docs/testing.md) on the built preview. Include actual captures for a visual change and label untested hardware.
- Keep the runtime local. Discuss new dependencies or remote services before introducing them. Never commit tokens, private source material, personal data or build output.

## Rights

Contribute only code and material that may be redistributed publicly and adapted. This project uses MIT for its own code and documentation. Identify the licence of every new asset separately. Record the original work, author, direct source, terms, changes and required notices in the [asset register](docs/assets.md). Include licence texts where required and update [credits](public/credits.txt). An asset store's download button alone does not grant redistribution rights.

## Pull requests

Explain the player-visible impact, tests actually run and any remaining trade-offs. Mark story spoilers. Keep feature work separate from releases. The automated workflow builds and tests contributions without deployment credentials. Only the maintainer publishes the public site.

