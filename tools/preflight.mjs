/** This command is specific to the public Velora site. Forks can build and
 * serve the entire game without it. Review names and origins before deploying. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const info = JSON.parse(await readFile('dist/version.json', 'utf8'))
const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'))
const remote = 'https://github.com/arnefranz-del/echoes-of-velora.git'
assert.equal(config.name, 'echoes-of-velora')
assert.deepEqual(config.assets, {
  directory: './dist',
  html_handling: 'auto-trailing-slash',
  not_found_handling: '404-page',
})
assert.deepEqual(Object.keys(config).sort(), [
  '$schema',
  'assets',
  'compatibility_date',
  'name',
  'preview_urls',
  'workers_dev',
])
assert.equal(config.workers_dev, true)
assert.equal(config.preview_urls, false)
assert.equal(info.siteURL, 'https://echoes-of-velora.kitchen-build.workers.dev')
assert.equal(git('status', '--porcelain', '--untracked-files=normal'), '', 'Use a clean checkout for release')
assert.equal(git('rev-parse', '--verify', 'HEAD'), info.commit, 'An unmodified release build is required')
const tip = git('ls-remote', '--exit-code', remote, 'refs/heads/main').split(/\s/)[0]
assert.equal(tip, info.commit, 'The build must match the published main branch')
console.log('Public main and the static release agree on', tip)
