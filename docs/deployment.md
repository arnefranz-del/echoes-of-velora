# Publishing a static build

Production lives at the [site](https://echoes-of-velora.kitchen-build.workers.dev/) and [game](https://echoes-of-velora.kitchen-build.workers.dev/play/). The [public manifest](https://echoes-of-velora.kitchen-build.workers.dev/version.json) identifies the release version, source commit, UTC build time and expected origin.

## Local and CI builds

A checkout needs Git, Node.js 24 and npm. No hosting credentials are involved in development. Run the following in a fresh checkout.

```sh
npm ci
npm test
npm run build
npm run preview -- --port 4173 --strictPort
```

The [workflow](../.github/workflows/check.yml) runs the first three commands on pushes to main and pull requests with read-only repository access. Dependencies come from the lockfile. The [Vite configuration](../vite.config.ts) stamps a verified Git revision only when the working tree is clean. Dirty copies and source archives can be built, but they have no stamp. The UTC timestamp is generated for each build. Two independent builds therefore have different manifests and may have different hashed bundles.

[The audit](../tools/audit-dist.mjs) checks routes, licence texts, exact media and game asset inventories, self-contained GLBs, static bytes, version data and file sizes. It rejects symlinks, unknown paths and empty files. Keep every file below 25 MiB and the build at or below 20,000 files for [Workers Free](https://developers.cloudflare.com/workers/platform/limits/). The build prints a SHA-256 digest over ordered file paths and their bytes.

## Hosting

[Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) serves the contents of `dist` from the supplied workers.dev address. The [configuration](../wrangler.jsonc) specifies assets only. There is no Worker script, database, external asset bucket, custom domain or runtime model. Cloudflare describes the [static request billing and limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Recheck those limits before a new release.

- `/` and `/play/` are independent documents. [HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) canonicalizes direct requests. Unknown paths show `404.html` with HTTP 404. There is no single-page fallback to the game.
- [Headers](../public/_headers) restrict resources to the local origin and the small set of data and blob URLs needed for media and texture decoding. They disable embedding and unnecessary permissions. See [Cloudflare's header rules](https://developers.cloudflare.com/workers/static-assets/headers/).
- Hashed JavaScript and CSS can be cached for a year. Home, game and manifest require revalidation. Avoid immutable caching for named artwork that can change between builds.

## Maintainer release

1. Review the intended project, account and public origin. Review the full history for secrets and private files, check asset rights, push the reviewed commit to the public main branch and wait for CI. A fork needs its own name, origin, repository URLs and deployment checks.
2. Run `npm run deploy:check`. This runs tests, the production build and Wrangler's dry run. Verify the static asset inventory and target.
3. With the maintainer's existing Wrangler login, run `npm run deploy` in the same clean checkout. It runs tests and a new build, then [compares](../tools/preflight.mjs) the local revision with GitHub main and checks the static configuration before calling Wrangler. This is the publishing step. Store no token in the repository or client.
4. The last step runs `npm run check:live` against the exact deployed output. Preserve `dist` if retrying. [The checker](../tools/check-live.mjs) fetches public files anonymously, compares decoded body bytes, checks canonical redirects, headers, the custom 404 and the response to a movie byte-range request. [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests) serves the whole file with HTTP 200 in that case. The checker verifies the complete body, or the exact requested bytes and Content-Range if a host supplies HTTP 206. During propagation, two requests may reach different revisions. The checker retries missing files or stale content for a limited time and still requires a complete match. If it reports a mismatch, keep the same build and investigate before tagging. Rebuilding changes the timestamp, invalidating a byte comparison.
5. Check the actual site, fresh game, save, reload, final scene, recovery and release manifest using [the browser tests](testing.md). Record the real revision and measurement environment. Tag that revision and create the release only after acceptance. Attach the report separately so the commit it describes stays fixed.

A hosting login is only needed for publication. The local site, game, tests and build are independent of that login. To roll back a bad deployment, restore the previous healthy version of this Worker, verify its manifest and rerun browser checks. Keep release tags tied to the builds that were actually verified.

