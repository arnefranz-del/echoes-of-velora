// Both human-readable pages are generated from the same controlled template.
// data-en marks a plain text node. Keep child markup outside translated spans.
const copy = {
  de: {
    title: 'Echoes of Velora – Ein 3D-Katzenspiel im Browser',
    intro:
      'Feli miaut 1926. Tayo antwortet aus dem Jahr 2126. Erkunde mit beiden Katzen die Dächer von Velora und löse Rätsel in zwei Zeiten. Kostenlos im Browser spielen.',
    image:
      'Tayo, der blaugraue Kater, und Feli, die braune Tigerkatze, sitzen im Abendlicht über den Dächern von Velora.',
    locale: 'de_DE',
  },
  en: {
    title: 'Echoes of Velora – A 3D cat adventure in your browser',
    intro:
      'Feli meows in 1926. Tayo answers from 2126. Explore the rooftops of Velora and solve puzzles as two cats, two centuries apart. Play free in your browser.',
    image:
      'Tayo, a blue-grey tom, and Feli, a brown tabby, sit side by side above the rooftops of Velora at sunset.',
    locale: 'en_GB',
  },
}

function metadata(en: boolean, base: string) {
  const page = en ? copy.en : copy.de
  const url = base + (en ? '/en/' : '/')
  const cover = base + '/media/share.jpg'
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: 'Echoes of Velora',
    description: page.intro,
    url,
    image: cover,
    inLanguage: ['de', 'en'],
    genre: ['Adventure', 'Puzzle'],
    playMode: 'https://schema.org/SinglePlayer',
    gamePlatform: 'Web browser',
    isAccessibleForFree: true,
    author: { '@type': 'Person', name: 'Arne Franz' },
  }
  return `    <title>${page.title}</title>
    <meta name="description" content="${page.intro}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="de" href="${base}/" />
    <link rel="alternate" hreflang="en" href="${base}/en/" />
    <link rel="alternate" hreflang="x-default" href="${base}/" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Echoes of Velora" />
    <meta property="og:locale" content="${page.locale}" />
    <meta property="og:locale:alternate" content="${en ? copy.de.locale : copy.en.locale}" />
    <meta property="og:title" content="${page.title}" />
    <meta property="og:description" content="${page.intro}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${cover}" />
    <meta property="og:image:width" content="1672" />
    <meta property="og:image:height" content="941" />
    <meta property="og:image:alt" content="${page.image}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${page.title}" />
    <meta name="twitter:description" content="${page.intro}" />
    <meta name="twitter:image" content="${cover}" />
    <meta name="twitter:image:alt" content="${page.image}" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>`
}

export function edition(source: string, en: boolean, base: string) {
  let page = source.replace('    <!-- velora-metadata -->', metadata(en, base))
  page = page.replace(
    /<([a-z][\w-]*)([^<>]*?)\sdata-en="([^"<>]*)"([^<>]*)>([^<>]*)<\/\1\s*>/gi,
    (_m, tag, before, translated, after, german) =>
      `<${tag}${before}${after}>${en ? translated : german.trim()}</${tag}>`,
  )
  const attributes = { 'en-label': 'aria-label', 'en-title': 'data-title', 'en-alt': 'alt' }
  page = page.replace(/<[^<>]+data-en-(?:label|title|alt)="[^<>]+>/g, (tag) => {
    for (const [key, name] of Object.entries(attributes)) {
      const match = new RegExp(`\\s+data-${key}="([^"]*)"`).exec(tag)
      if (!match) continue
      tag = tag.replace(match[0], '')
      const original = new RegExp(`(\\s)${name}="[^"]*"`)
      if (!original.test(tag)) throw Error(`Missing ${name} attribute in ${tag}`)
      if (en) tag = tag.replace(original, (_m, space) => `${space}${name}="${match[1]}"`)
    }
    return tag
  })
  if (/\sdata-en[-=]/.test(page) || !page.includes('<title>Echoes of Velora'))
    throw Error('Translation markup is incomplete. Use data-en on a plain text element.')
  if (en)
    page = page
      .replace('<html lang="de"', '<html lang="en"')
      .replace('aria-label="Deutsch" aria-current="true"', 'aria-label="Deutsch"')
      .replace('aria-label="English"', 'aria-label="English" aria-current="true"')
      .replaceAll('href="/play/?lang=de"', 'href="/play/?lang=en"')
  return page
}

export function discovery(base: string) {
  const entries = ['/', '/en/', '/play/'].map((path) => `  <url><loc>${base}${path}</loc></url>`)
  return {
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`,
    'robots.txt': `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml
`,
  }
}
