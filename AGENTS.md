# Echoes of Velora

- Read README.md and docs/architecture.md. Keep the game nonviolent and the cat-height camera comfortable. German is the default. Update English too.
- Keep the two eras on one plan. Put progression in src/core, geometry in src/render, controls in src/ui. Preserve stable IDs and versioned saves. Every new path needs a safe way back.
- Keep play independent of accounts, API keys, remote services and telemetry. The site should start without the game engine. Do not invent live metrics.
- Document rights and edits for each asset in docs/assets.md. Keep private reference images, real pet names, credentials, personal paths and temporary output out of source control.
- Run npm test and npm run build. Use docs/testing.md for live input, photo, recovery, touch and site checks. Distinguish frame captures from real-time measurements. Report actual results and gaps.
- Use small, coherent commits. Publish only under explicit maintainer direction. Never change unrelated services or existing domains.

