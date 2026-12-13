import { add, at, dist, grown, has, living, other, type Position, type Save, type Text } from './types'
import { closestStation, stations } from '../world/plan'
export type Interaction = Position & {
  id: string
  action: Text
  kind: 'shift' | 'relic' | 'puzzle'
  range: number
}
export type Outcome = {
  line: Text
  sound: 'solve' | 'discovery' | 'nudge' | 'take' | 'shift' | 'water' | 'bell' | 'finale' | 'purr'
  note?: number
}
export type Relic = Position & {
  id: string
  era: 1926 | 2126
  title: Text
  detail: Text
  require?: (s: Save) => boolean
}
export const melody = [2, 0, 1] as const
const headings: Text[] = [
  ['Norden', 'North'],
  ['Osten', 'East'],
  ['Süden', 'South'],
  ['Westen', 'West'],
]
export const relics: Relic[] = [
  {
    id: 'watch',
    era: 1926,
    ...at(-1.65, 0, 4.2),
    title: ['Die Taschenuhr', 'The pocket watch'],
    detail: ['Ein winziges Haar hält den Zeiger fest.', 'A tiny hair has caught the hand.'],
  },
  {
    id: 'nests',
    era: 2126,
    ...at(-5.65, 0.36, -8.65),
    title: ['Ein weiches Nest', 'A soft nest'],
    detail: ['Zwischen den Zweigen glänzt ein Zahnrad.', 'A cog glints between the twigs.'],
  },
  {
    id: 'chimes',
    era: 1926,
    ...at(-23.35, 1.36, -3.13),
    title: ['Das Windspiel', 'Wind chimes'],
    detail: [
      'Ein Windstoß von Westen. Alle fünf Röhrchen singen.',
      'A gust from the west. All five pipes sing.',
    ],
  },
  {
    id: 'feather',
    era: 2126,
    ...at(-29.52, 1.89, -7.19),
    require: (s) => has(s, 'flock'),
    title: ['Die erste Feder', 'First feather'],
    detail: [
      'Hinter der Feder schneidet ein ganzer Schwarm durch die Luft.',
      'Beyond the feather a flock cuts through the sky.',
    ],
  },
  {
    id: 'lace',
    era: 1926,
    ...at(20.3, 0.95, -8.92),
    title: ['Blauer Faden', 'Blue thread'],
    detail: [
      'Eine halbe Socke. Auf dem anderen Dach fehlt die zweite.',
      'Half a sock. Somewhere across the rooftops its twin is missing.',
    ],
  },
  {
    id: 'fig',
    era: 1926,
    ...at(5.36, 0.36, -32.82),
    require: (s) => has(s, 'water'),
    title: ['Die letzte Feige', 'The last fig'],
    detail: ['Sie riecht nach warmem Holz und Bienen.', 'It smells of warm wood and bees.'],
  },
  {
    id: 'ticket',
    era: 2126,
    ...at(-20.67, 2.92, -56.18),
    require: (s) => has(s, 'tram'),
    title: ['Einzelfahrt', 'Single fare'],
    detail: [
      'Linie 7. Gültig bis zur letzten Fahrt am 13. Dezember 1926.',
      'Line 7. Valid until the last tram on 13 December 1926.',
    ],
  },
  {
    id: 'boat',
    era: 1926,
    ...at(39.15, 2.87, -48.12),
    require: (s) => has(s, 'water'),
    title: ['Ein gefaltetes Boot', 'A folded boat'],
    detail: [
      'Auf der Innenseite der Fahrkarte ist eine Katze gezeichnet.',
      'Inside the folded ticket is a drawing of a cat.',
    ],
  },
  {
    id: 'rain',
    era: 2126,
    ...at(9.37, 1.64, -40.17),
    require: (s) => has(s, 'sluice'),
    title: ['Regenfänger', 'Rain catcher'],
    detail: ['Ein Tropfen fällt. Der ganze Hof antwortet.', 'A single drop falls. The courtyard answers.'],
  },
  {
    id: 'orchid',
    era: 2126,
    ...at(38.88, 3.24, -80.27),
    require: (s) => has(s, 'sluice'),
    title: ['Die Nachtblüte', 'Night orchid'],
    detail: [
      'Nur die Spitzen der Schnurrhaare tragen jetzt etwas Gold.',
      'Only the tips of your whiskers carry a dusting of gold.',
    ],
  },
  {
    id: 'letter',
    era: 1926,
    ...at(-18.38, 3.28, -78.82),
    require: (s) => has(s, 'sluice'),
    title: ['Ohne Anschrift', 'No address'],
    detail: [
      '„Wenn du mich hören kannst, antworte mit einem Ton.“',
      '“If you can hear me, answer with a single note.”',
    ],
  },
  {
    id: 'moth',
    era: 2126,
    ...at(22.55, 3.54, -85.46),
    require: (s) => has(s, 'sluice'),
    title: ['Ein Stück Mond', 'A piece of the moon'],
    detail: [
      'Die Flügel falten sich. Zwei helle Augen werden eins.',
      'The wings fold. Two bright eyes become one.',
    ],
  },
  {
    id: 'weight',
    era: 1926,
    ...at(36.75, 7.82, -109.74),
    require: (s) => has(s, 'light'),
    title: ['Das Gegengewicht', 'The counterweight'],
    detail: [
      'Ein Abdruck im weichen Metall. Vier kleine Zehen.',
      'An imprint in the soft metal. Four little toes.',
    ],
  },
  {
    id: 'meteor',
    era: 2126,
    ...at(-12.15, 8.94, -124.64),
    require: (s) => has(s, 'light'),
    title: ['Sternschnuppe', 'A falling star'],
    detail: [
      'Einen Herzschlag lang spiegeln sich zwei Himmel im Glas.',
      'For a heartbeat the glass holds two skies.',
    ],
  },
  {
    id: 'twins',
    era: 1926,
    ...at(10.43, 9.96, -138.12),
    require: (s) => has(s, 'chord'),
    title: ['Zwillinge', 'Twins'],
    detail: [
      'Neben jedem Stern auf der Karte liegt eine zweite kleine Nadel.',
      'Beside each star on the chart there is a second little pin.',
    ],
  },
]
export function interactions(s: Save): Interaction[] {
  const all: Interaction[] = []
  function put(id: string, p: Position, action: Text, range = 1.42, kind: Interaction['kind'] = 'puzzle') {
    all.push({ ...p, id, kind, action, range })
  }
  for (const a of stations)
    put(
      a.id,
      a,
      living(s) ? ['Zurück nach 1926', 'Return to 1926'] : ['Ins Jahr 2126', 'Cross to 2126'],
      1.32,
      'shift',
    )
  if (living(s)) {
    if (!has(s, 'gap')) put('gap', at(0.8, 0.36, -11.55), ['Kübel beschnuppern', 'Sniff the planter'], 1.72)
  } else {
    if (!has(s, 'seed')) put('seed', at(1.42, 0.36, -11.33), ['Samen anstupsen', 'Nudge the seeds'], 1.6)
    if (!has(s, 'water')) put('water', at(4.62, 0.36, -11.05), ['Regenrinne kippen', 'Tip the gutter'], 1.65)
  }

  if (!has(s, 'vane') && !living(s))
    put('vane', at(-21.51, 1.36, -9.41), ['Wetterhahn drehen', 'Turn the weather vane'], 1.7)
  if (!has(s, 'flock') && living(s))
    put('flock', at(-21.51, 1.36, -9.41), ['Nach Schwalben rufen', 'Call the swallows'], 1.7)
  if (has(s, 'water')) {
    if (!living(s) && !has(s, 'brake'))
      put('brake', at(-19.1, 1.8, -30.37), ['Bremskeil anstupsen', 'Nudge the wheel chock'], 1.78)
    if (living(s) && !has(s, 'tram'))
      put('tram', at(-19.1, 1.8, -30.37), ['Fahrtglocke läuten', 'Ring the tram bell'], 1.78)
    if (!has(s, 'sluice')) {
      put('mark', at(18, 1.64, -49.46), ['Fließspuren lesen', 'Read the flow marks'], 2.26)
      if (!living(s)) {
        put('west', at(10.26, 1.64, -48.52), ['Westliche Rinne drehen', 'Turn the west spout'], 1.91)
        put('east', at(25.74, 1.64, -48.52), ['Östliche Rinne drehen', 'Turn the east spout'], 1.91)
      }
    }
  }
  if (has(s, 'sluice')) {
    if (!living(s) && !has(s, 'prism'))
      put('prism', at(36, 3.24, -78.02), ['Glasprisma aufnehmen', 'Pick up the prism'], 1.78)
    if (!living(s) && !has(s, 'cached'))
      put('cached', at(-4.32, 1.64, -74.7), ['Im Taubenhaus verbergen', 'Hide in the dovecote'], 1.87)
    if (living(s) && !has(s, 'retrieved'))
      put('retrieved', at(-4.32, 1.64, -74.7), ['Taubenhaus durchsuchen', 'Search the dovecote'], 1.87)
    if (!has(s, 'light'))
      put(
        'light',
        at(4.61, 3.54, -86.34),
        living(s) ? ['Prisma einsetzen', 'Fit the prism'] : ['Linse prüfen', 'Inspect the lens'],
        1.81,
      )
  }
  if (has(s, 'light')) {
    if (!living(s) && !has(s, 'score'))
      put('score', at(4.13, 5.54, -104.13), ['Sterntafel freilegen', 'Uncover the star chart'], 1.77)
    else put('record', at(4.13, 5.54, -104.13), ['Inschrift lesen', 'Read the inscription'], 1.77)
    if (living(s) && !has(s, 'chord')) {
      put('moonbell', at(-12, 7.3, -111.16), ['Mondglocke · tief', 'Moon bell · low'], 2)
      put('sunbell', at(7, 5.54, -111.12), ['Sonnenglocke · mittel', 'Sun bell · middle'], 2)
      put('starbell', at(26, 7.3, -111.16), ['Sternglocke · hoch', 'Star bell · high'], 2)
    }
  }
  if (has(s, 'chord'))
    put(
      'together',
      at(7, 9.96, -134),
      has(s, 'together')
        ? ['Noch einmal zusammen träumen', 'Dream together again']
        : ['Ins Licht legen', 'Lie down in the light'],
      1.77,
    )
  for (const a of relics)
    if (a.era === s.era && !s.found.includes(a.id) && (!a.require || a.require(s)))
      put(a.id, a, a.title, 1.26, 'relic')
  return all
}
export function nearby(all: Interaction[], p: Position) {
  let best,
    score = Infinity
  for (const a of all) {
    const r = dist(p, a)
    if (Math.abs(p.y - a.y) < 0.8 && r <= a.range && r < score) {
      score = r
      best = a
    }
  }
  return best
}
export const ok = (de: string, en: string, sound: Outcome['sound'] = 'nudge', note?: number): Outcome => ({
  line: [de, en],
  sound,
  note,
})
export function interact(s: Save, id: string, p: Position): Outcome | undefined {
  const a = interactions(s).find((i) => i.id === id)
  if (!a || dist(a, p) > a.range || Math.abs(a.y - p.y) > 0.8) return
  if (a.kind === 'shift') {
    s.era = other(s.era)
    if (!s.visited.includes(id)) s.visited.push(id)
    return ok(String(s.era), String(s.era), 'shift')
  }
  if (a.kind === 'relic') {
    const r = relics.find((i) => i.id === id)!
    s.found.push(r.id)
    return { line: r.detail, sound: 'discovery' }
  }
  switch (id) {
    case 'gap':
      add(s, 'gap')
      return ok(
        'Eine Wurzelspur. Hier hätte ein Baum stehen können.',
        'A root mark. A tree could have grown here.',
        'purr',
      )
    case 'seed':
      if (!has(s, 'gap'))
        return ok('Im Wasser bewegt sich ein fremdes Gesicht.', 'Another face stirs in the water.')
      add(s, 'seed')
      return ok('Ein Samenkorn landet in der Erde.', 'One seed tumbles into the soil.')
    case 'water':
      if (!has(s, 'seed')) return ok('Erst die Samen.', 'Seeds first.')
      add(s, 'water')
      return ok('Das erste Blatt. Wie groß wird es wohl?', 'The first leaf. How tall will it grow?', 'water')

    case 'vane':
      s.vane = (s.vane + 1) % 4
      if (s.vane === 3) {
        add(s, 'vane')
        return ok(
          'Westwind. Der kleine Flügel schwingt frei.',
          'West wind. The little wing swings free.',
          'solve',
        )
      }
      return ok(
        headings[s.vane][0] + '. Woher kommt der Wind?',
        'Facing ' + headings[s.vane][1] + '. Where does the wind come from?',
      )
    case 'flock':
      if (!has(s, 'vane'))
        return ok(
          'Kein Flügelschlag. Der Wetterhahn steckt fest.',
          'No wings. The weather vane is stuck.',
          'purr',
        )
      add(s, 'flock')
      return ok(
        'Die Schwalben kehren zum Westbalkon zurück.',
        'The swallows return to the west balcony.',
        'solve',
      )
    case 'brake':
      add(s, 'brake')
      return ok(
        'Der Keil sitzt fest. Die letzte Bahn bleibt.',
        'The chock holds. The last tram stays.',
        'nudge',
      )
    case 'tram':
      if (!has(s, 'brake'))
        return ok(
          'Nur ein Gleis. Was hätte die Bahn hier gehalten?',
          'Bare rails. What would have kept the tram here?',
        )
      add(s, 'tram')
      return ok(
        'Die alte Bahn öffnet den Steg zum hängenden Garten.',
        'The old tram unfolds a walkway to the hanging garden.',
        'solve',
      )
    case 'mark':
      add(s, 'mark')
      return ok(
        'Zwei Rinnen, ein Becken. Beide Ströme müssen zur Mitte.',
        'Two spouts, one pool. Both streams must meet in the middle.',
        'purr',
      )
    case 'west':
    case 'east': {
      s[id] = (s[id] + 1) % 4
      if (s.west === 1 && s.east === 3) {
        add(s, 'sluice')
        return ok(
          'Wasser füllt die Rinnen. Was wächst im Kanal?',
          'Water fills the channels. What will grow in the canal?',
          'water',
        )
      }
      const way = headings[s[id]]
      const aligned = id === 'west' ? s.west === 1 : s.east === 3
      return ok(
        way[0] + (aligned ? ' · Das Wasser erreicht die Mitte.' : ' · Der Strom fließt vorbei.'),
        way[1] + (aligned ? ' · Water reaches the centre.' : ' · The stream misses the pool.'),
        aligned ? 'water' : 'nudge',
      )
    }
    case 'prism':
      add(s, 'prism')
      return ok(
        'Kühles Glas. Wo überdauert es die Jahre?',
        'Cool glass. Where could it survive the years?',
        'take',
      )
    case 'cached':
      if (!has(s, 'prism'))
        return ok('Eine trockene Nische. Etwas fehlt.', 'A dry niche. Something is missing.')
      add(s, 'cached')
      return ok('Unter den Federn kann das Licht warten.', 'Light can wait beneath the feathers.', 'solve')
    case 'retrieved':
      if (!has(s, 'cached'))
        return ok(
          'Das Nest ist leer. Ein gutes Versteck für die andere Katze.',
          'An empty nest. A good hiding place for the other cat.',
          'purr',
        )
      add(s, 'retrieved')
      return ok('Zwischen zwei Federn glitzert das Prisma.', 'A prism gleams between two feathers.', 'take')
    case 'light':
      if (!living(s) && has(s, 'retrieved'))
        return ok(
          'Der graue Kater trägt das Prisma. Er wartet im Jahr 2126.',
          'The blue cat has the prism. He is waiting in 2126.',
          'purr',
        )
      if (!living(s) || !has(s, 'retrieved'))
        return ok('Für diese Linse fehlt ein kleines Prisma.', 'A small prism is missing from the lens.')
      add(s, 'light')
      return ok(
        'Das Licht lenkt die Glasplatten in eine Linie.',
        'The light turns the glass panels into a line.',
        'solve',
      )
    case 'score':
      add(s, 'score')
      return ok(
        'Unter dem Staub liegt die Melodie. Stern · Mond · Sonne.',
        'Dust lifts from the melody. Star · Moon · Sun.',
        'solve',
      )
    case 'record':
      return has(s, 'score')
        ? ok('Stern · Mond · Sonne.', 'Star · Moon · Sun.', 'purr')
        : ok(
            'Eine dicke Schicht aus Staub. Wer könnte sie fortwischen?',
            'Centuries of dust. Who could brush it away?',
            'purr',
          )
    case 'moonbell':
    case 'sunbell':
    case 'starbell': {
      const i = ['moonbell', 'sunbell', 'starbell'].indexOf(id)
      if (!has(s, 'score'))
        return ok(
          'Die Glocken warten auf die Sterntafel von 1926.',
          'The bells await the star chart of 1926.',
          'bell',
          i,
        )
      const hit = melody[s.bells] === i
      s.bells = hit ? s.bells + 1 : i === melody[0] ? 1 : 0
      if (s.bells === 3) {
        add(s, 'chord')
        return ok(
          'Drei Töne. Die Stufen der Sternwarte heben sich.',
          'Three notes. The observatory steps rise.',
          'bell',
          i,
        )
      }
      if (s.bells === 0)
        return ok('Der Ton verklingt. Beginne beim Stern.', 'The note fades. Start at the star.', 'bell', i)
      return s.bells === 1
        ? ok('I · Stern', 'I · Star', 'bell', i)
        : ok('II · Stern · Mond', 'II · Star · Moon', 'bell', i)
    }
    case 'together':
      add(s, 'together')
      return ok('Im selben Licht.', 'In the same light.', 'finale')
  }
}
export function target(s: Save, p: Position): [string, Text] {
  if (p.x < -10 && p.z > -14 && !has(s, 'flock')) {
    if (!living(s) && !has(s, 'vane') && !s.found.includes('chimes'))
      return [
        'chimes',
        [
          'Woher weht der Wind? Lausche am Windspiel.',
          'Which way is the wind blowing? Listen to the chimes.',
        ],
      ]
    if (living(s) && !has(s, 'vane'))
      return ['roost', ['Woher wehte 1926 der Wind?', 'Which way did the wind blow in 1926?']]
    return living(s)
      ? ['flock', ['Rufe die Schwalben am Wetterhahn.', 'Call the swallows at the vane.']]
      : has(s, 'vane')
        ? ['roost', ['Lausche dem Wind im Jahr 2126.', 'Listen to the wind in 2126.']]
        : ['vane', ['Dreh den Hahn in den Westwind.', 'Turn the vane into the west wind.']]
  }
  if (p.x < -10 && p.z > -14 && living(s) && has(s, 'flock') && !s.found.includes('feather'))
    return [
      'feather',
      ['Folge den Schwalben über den Sprung zum Westbalkon.', 'Leap to the west balcony after the swallows.'],
    ]
  if (p.x < -11 && p.z < -21 && p.z > -35 && !has(s, 'tram')) {
    if (living(s) && !has(s, 'brake'))
      return ['depot', ['Die letzte Bahn fuhr 1926.', 'The last tram ran in 1926.']]
    return living(s)
      ? ['tram', ['Folge dem Klang der alten Bahn.', 'Follow the sound of the old tram.']]
      : has(s, 'brake')
        ? ['depot', ['Was bleibt vom alten Gleis?', 'What remains of the tracks?']]
        : ['brake', ['Wie bleibt die letzte Bahn hier?', 'How can the last tram stay here?']]
  }
  if (p.x < -11 && p.z < -21 && p.z > -63 && living(s) && has(s, 'tram') && !s.found.includes('ticket'))
    return [
      'ticket',
      ['Folge dem alten Gleis in den hängenden Garten.', 'Follow the old track to the hanging garden.'],
    ]
  if (has(s, 'together')) {
    if (p.z <= -126)
      return ['together', ['Die ganze Stadt liegt unter euch.', 'The whole city lies below you.']]
    return [
      '',
      s.found.length === relics.length
        ? ['Alle Spuren gefunden. Die Dächer gehören dir.', 'All traces found. The rooftops are yours.']
        : [
            'Erkunde beide Zeiten. Finde die übrigen Spuren.',
            'Explore both eras. Find the remaining traces.',
          ],
    ]
  }

  if (p.z > -14 && Math.abs(p.x) > 10)
    return [
      'well',
      ['Zurück zur Mondschale vor der Werkstatt.', 'Return to the moon basin outside the workshop.'],
    ]
  if (!has(s, 'gap')) {
    if (living(s))
      return ['gap', ['Untersuche den Kübel an der Dachkante.', 'Inspect the planter at the roof edge.']]
    if (p.z > 0) return ['well', ['Durchs offene Fenster.', 'Slip through the open window.']]
    return ['well', ['Sieh in die Mondschale.', 'Look into the moon basin.']]
  }
  if (!grown(s)) {
    if (living(s)) return ['well', ['Kehre zur Mondschale zurück.', 'Return to the moon basin.']]
    if (!has(s, 'seed'))
      return ['seed', ['Stupse die Samen in den Kübel.', 'Nudge the seeds into the planter.']]
    return ['water', ['Wo fließt der Regen hin?', 'Where does the rain go?']]
  }
  if (s.era === 1926 && p.z > -17)
    return ['well', ['Gib dem Baum zweihundert Jahre.', 'Give the tree two hundred years.']]
  if (p.z > -21) return ['market', ['Balanciere über den Ast.', 'Balance along the branch.']]

  if (p.x < -11 && p.z > -63) {
    if (p.z < -35)
      return ['depot', ['Über das Gleis zurück zur Haltestelle.', 'Follow the track back to the tram stop.']]
    return ['market', ['Zur Zisterne über die Marktuhr.', 'Reach the cistern via the market clock.']]
  }
  if (p.z > -36)
    return ['cistern', ['Über den Oststeg in die Glasgärten.', 'Take the east walkway to the Glass Gardens.']]
  if (!has(s, 'sluice')) {
    if (living(s)) {
      if (!has(s, 'mark'))
        return ['mark', ['Lies die Spur am trockenen Kanal.', 'Read the marks at the dry canal.']]
      return [
        'cistern',
        ['Lenke beide Wasserläufe in der Vergangenheit um.', 'Redirect both streams in the past.'],
      ]
    }
    return [
      s.west === 1 ? 'east' : 'west',
      ['Dreh die Rinnen zum mittleren Becken.', 'Turn the spouts towards the central pool.'],
    ]
  }
  if (p.z > -63.98) {
    if (!living(s))
      return ['cistern', ['Sieh nach, was im Kanal gewachsen ist.', 'See what grew in the canal.']]
    return ['glasshouse', ['Springe vom Ufer über die Seerosen.', 'Jump across the lilies from the bank.']]
  }
  if (!has(s, 'light')) {
    // A carried object stays with its own cat. An early shift is reversible
    // at ANY nearby basin, including the one the player is still standing on.
    if (living(s) && has(s, 'prism') && !has(s, 'cached'))
      return [
        closestStation(p).id,
        ['Die Getigerte trägt das Prisma. Zurück nach 1926.', 'The tabby has the prism. Return to 1926.'],
      ]
    if (!living(s) && has(s, 'retrieved'))
      return [
        closestStation(p).id,
        ['Der Kater trägt das Prisma. Zurück nach 2126.', 'The blue cat has the prism. Return to 2126.'],
      ]
    if (!has(s, 'cached')) {
      if (living(s))
        return [
          'glasshouse',
          ['Suche das Prisma im Glashaus von 1926.', 'Find the prism in the 1926 glasshouse.'],
        ]
      if (!has(s, 'prism'))
        return [
          'prism',
          ['Durch die Beete im östlichen Glashaus.', 'Slip through the eastern glasshouse beds.'],
        ]
      return [
        'cached',
        ['Trage das Prisma ins Taubenhaus im Westen.', 'Carry the prism to the western dovecote.'],
      ]
    }
    if (!living(s)) return ['nest', ['Wechsle die Zeit beim Taubenhaus.', 'Cross time at the dovecote.']]
    if (!has(s, 'retrieved'))
      return ['retrieved', ['Suche unter den Federn.', 'Search beneath the feathers.']]
    return ['light', ['Trage das Prisma zur Linse im Lichtgarten.', 'Take the prism to the garden lens.']]
  }
  if (p.z > -97) {
    if (!living(s))
      return ['focus', ['Im Lichtgarten wartet das Jahr 2126.', 'Cross to 2126 in the garden of light.']]
    return ['summit', ['Über das Glas zur Sternenhöhe.', 'Cross the glass to Star Heights.']]
  }
  if (!has(s, 'score')) {
    if (living(s)) return ['summit', ['Suche die Sterntafel von 1926.', 'Seek the star chart of 1926.']]
    return ['score', ['Wische den Staub von der Sterntafel.', 'Brush the dust off the star chart.']]
  }
  if (!has(s, 'chord')) {
    if (!living(s))
      return ['summit', ['Wecke die drei Glocken im Jahr 2126.', 'Wake the three bells in 2126.']]
    return [
      ['starbell', 'moonbell', 'sunbell'][s.bells],
      ['Stern · Mond · Sonne  /  ' + s.bells + ' von 3', 'Star · Moon · Sun  /  ' + s.bells + ' of 3'],
    ]
  }
  return ['together', ['Steige zum Licht der Sternwarte hinauf.', 'Climb to the light of the observatory.']]
}
