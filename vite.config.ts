import { edition, discovery } from './tools/editions.ts'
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
      input: {
        home: resolve('index.html'),
        english: resolve('en/index.html'),
        trail: resolve('spur/index.html'),
        englishTrail: resolve('en/trail/index.html'),
        play: resolve('play/index.html'),
        missing: resolve('404.html'),
      },
    },
  },
  plugins: [
    {
      name: 'velora-provenance',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          if (ctx.filename === resolve('en/trail/index.html'))
            return edition(readFileSync('spur/index.html', 'utf8'), true, siteURL, true)
          if (ctx.filename === resolve('spur/index.html')) return edition(html, false, siteURL, true)
          if (ctx.filename === resolve('en/index.html'))
            return edition(readFileSync('index.html', 'utf8'), true, siteURL)
          if (ctx.filename === resolve('index.html')) return edition(html, false, siteURL)
        },
      },
      generateBundle() {
        for (const [fileName, source] of Object.entries(discovery(siteURL))) {
          this.emitFile({ type: 'asset', fileName, source })
        }
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info, null, 2) })
      },
    },
  ],
})
