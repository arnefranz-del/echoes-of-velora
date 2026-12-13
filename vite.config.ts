import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const git = (...args: string[]) => {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}
const hash = git('rev-parse', '--verify', 'HEAD')
const commit = hash && !git('status', '--porcelain', '--untracked-files=normal') ? hash : ''
const builtAt = new Date().toISOString()
const siteURL = 'https://echoes-of-velora.kitchen-build.workers.dev'
process.env.VITE_SITE_URL = siteURL
const info = { version, commit, builtAt, siteURL }
export default defineConfig({
  appType: 'mpa',
  define: { __VELORA__: JSON.stringify(info) },
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: { home: resolve('index.html'), play: resolve('play/index.html'), missing: resolve('404.html') },
    },
  },
  plugins: [
    {
      name: 'velora-provenance',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info, null, 2) })
      },
    },
  ],
})
