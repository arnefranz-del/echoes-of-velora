import { add, at, dist, grown, has, living, other, type Position, type Save, type Text } from './types'
import { letters } from '../world/letters'
import { alarm, closestStation, rainPull, stations } from '../world/plan'
export type Interaction = Position & {
  id: string
  action: Text
  kind: 'shift' | 'relic' | 'puzzle' | 'play'
  range: number
}
export type Outcome = {
  line: Text
  sound:
    | 'paper'
    | 'greet'
    | 'chimes'
    | 'solve'
    | 'discovery'
    | 'nudge'
    | 'take'
    | 'shift'
    | 'water'
    | 'bell'
    | 'alarm'
    | 'finale'
    | 'purr'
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
    detail: ['Ein Katzenhaar hält den Minutenzeiger fest.', 'A cat hair has caught the minute hand.'],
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
    title: ['Die erste Feder', 'The first feather'],
    detail: ['Am Federkiel klebt noch feuchter Lehm.', 'Damp clay still clings to the quill.'],
  },
  {
    id: 'lace',
    era: 1926,
    ...at(20.3, 0.95, -8.92),
    title: ['Blauer Faden', 'Blue thread'],
    detail: ['Ein loser Faden kitzelt dich an der Nase.', 'A loose thread tickles your nose.'],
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
    title: ['Einzelfahrt', 'Single ticket'],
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
    title: ['Das Papierboot', 'The paper boat'],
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
    detail: ['Goldener Blütenstaub an den Schnurrhaaren.', 'Gold dust on the tips of your whiskers.'],
  },
  {
    id: 'letter',
    era: 1926,
    ...at(-18.38, 3.28, -78.82),
    require: (s) => has(s, 'sluice'),
    title: ['Ohne Anschrift', 'No address'],
    detail: [
      '„Wenn du vor mir oben bist, halt mir einen Platz neben dir frei.“',
      '“If you reach the top first, save me a spot beside you.”',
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
      'Dasselbe Sternbild zweimal. Einmal in Gold, einmal in Blau.',
      'The same constellation twice. Once in gold, once in blue.',
    ],
  },
]
export function interactions(s: Save): Interaction[] {
  const all: Interaction[] = []
  function put(id: string, p: Position, action: Text, range = 1.42, kind: Interaction['kind'] = 'puzzle') {
    all.push({ ...p, id, kind, action, range })
  }
  for (const note of letters)
    if (!note.after || has(s, note.after))
      put(
        note.id,
        at(note.x, note.y, note.z),
        ['Papierflieger starten', 'Launch the paper plane'],
        1.23,
        'play',
      )
  put('flowers', at(-2.28, 0.36, -12.91), ['Am Blumenstand miauen', 'Meow at the flower stall'], 1.65, 'play')
  if (has(s, 'water'))
    put('tickets', at(19.74, 1.64, -30.74), ['Am Schalter miauen', 'Meow at the ticket window'], 1.54, 'play')
  if (has(s, 'light'))
    put('observer', at(-14.55, 8.94, -124.94), ['Am Fernrohr miauen', 'Meow by the telescope'], 1.97, 'play')
  if (living(s) || s.found.includes('chimes'))
    put('ribbon', at(-23.35, 1.36, -3.13), ['Am roten Band ziehen', 'Tug the red ribbon'], 1.26, 'play')
  put('alarm', alarm, ['Wecker anstupsen', 'Tap the alarm clock'], 1.13, 'play')
  for (const a of stations)
    put(
      a.id,
      a,
      living(s) ? ['Zurück nach 1926', 'Return to 1926'] : ['Ins Jahr 2126', 'Cross to 2126'],
      1.32,
      'shift',
    )
  if (living(s)) {
    if (!has(s, 'gap') && !grown(s))
      put('gap', at(0.8, 0.36, -11.55), ['Kübel untersuchen', 'Inspect the planter'], 1.72)
  } else {
    if (!has(s, 'seed')) put('seed', at(1.42, 0.36, -11.33), ['Samenkorn anstupsen', 'Nudge the seed'], 1.6)
    if (!has(s, 'water'))
      put(
        'water',
        rainPull,
        has(s, 'seed')
          ? ['Regenrinne kippen', 'Tip the gutter']
          : ['Regenrinne ansehen', 'Inspect the gutter'],
        1.65,
      )
  }

  if (!has(s, 'vane') && !living(s))
    put('vane', at(-21.51, 1.36, -9.41), ['Wetterhahn drehen', 'Turn the weather vane'], 1.7)
  if (!has(s, 'flock') && living(s))
    put('flock', at(-21.51, 1.36, -9.41), ['Nach Schwalben rufen', 'Call the swallows'], 1.7)
  if (has(s, 'water')) {
    if (!living(s) && !has(s, 'brake'))
      put('brake', at(-19.1, 1.8, -30.37), ['Bremskeil anstupsen', 'Nudge the wheel chock'], 1.78)
    if (living(s) && !has(s, 'tram'))
      put(
        'tram',
        at(-19.1, 1.8, -30.37),
        has(s, 'brake') ? ['Glocke läuten', 'Ring the tram bell'] : ['Glocke prüfen', 'Inspect the bell'],
        1.78,
      )
    if (!has(s, 'sluice')) {
      put('mark', at(18, 1.64, -49.46), ['Wasserspuren prüfen', 'Inspect the water marks'], 2.26)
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
      put(
        'cached',
        at(-4.32, 1.64, -74.7),
        has(s, 'prism') ? ['Prisma verstecken', 'Hide the prism'] : ['Nest untersuchen', 'Inspect the nest'],
        1.87,
      )
    if (living(s) && !has(s, 'retrieved'))
      put('retrieved', at(-4.32, 1.64, -74.7), ['Taubenhaus durchsuchen', 'Search the dovecote'], 1.87)
    if (!has(s, 'light'))
      put(
        'light',
        at(4.61, 3.54, -86.34),
        living(s) && has(s, 'retrieved')
          ? ['Prisma einsetzen', 'Fit the prism']
          : ['Linse prüfen', 'Inspect the lens'],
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
        : ['Im Licht hinlegen', 'Lie down in the light'],
      1.77,
    )
  for (const a of relics)
    if (a.era === s.era && !s.found.includes(a.id) && (!a.require || a.require(s)))
      put(
        a.id,
        a,
        a.id === 'chimes' ? ['Am roten Band ziehen', 'Tug the red ribbon'] : a.title,
        1.26,
        'relic',
      )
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
    // The branch itself reveals the crossing to players who planted first.
    if (living(s) && grown(s)) add(s, 'gap')
    if (!s.visited.includes(id)) s.visited.push(id)
    return ok(String(s.era), String(s.era), 'shift')
  }
  if (a.kind === 'relic') {
    const r = relics.find((i) => i.id === id)!
    s.found.push(r.id)
    return { line: r.detail, sound: id === 'chimes' ? 'chimes' : 'discovery' }
  }
  const letter = letters.find((it) => it.id === id)
  if (letter) return { line: living(s) ? letter.future : letter.past, sound: 'paper' }
  switch (id) {
    case 'flowers':
      if (living(s))
        return grown(s)
          ? ok(
              '„Tayo, du kennst doch den Ast. Immer den Blättern nach!“',
              '“Follow the leaves, Tayo. You know the way.”',
              'greet',
            )
          : ok(
              '„Na, Tayo? Der Kübel ist schon ewig leer.“',
              '“Hello, Tayo. That pot’s been empty for ages.”',
              'greet',
            )
      return has(s, 'water')
        ? ok(
            '„Feli, wenn das ein Baum wird, gehört er dir.“',
            '“Feli, if that grows into a tree, it’s yours.”',
            'greet',
          )
        : has(s, 'seed')
          ? ok(
              '„Jetzt fehlt noch ein Schluck aus der Regentonne.“',
              '“Now for a drop of water from the rain barrel.”',
              'greet',
            )
          : ok(
              '„Feli! Hast du mein letztes Samenkorn gesehen?“',
              '“Feli! Have you seen my last seed?”',
              'greet',
            )
    case 'tickets':
      return living(s)
        ? ok('„Schon wieder ohne Fahrkarte, Tayo?“', '“No ticket again, Tayo?”', 'greet')
        : ok(
            '„Katzen fahren umsonst. Aber nicht auf dem Dach!“',
            '“Cats ride free. Just stay off the roof!”',
            'greet',
          )
    case 'observer':
      return living(s)
        ? ok(
            '„Siehst du den kleinen Stern? Wir nennen ihn Feli.“',
            '“See that little star? We call it Feli.”',
            'greet',
          )
        : ok('„He, dein Schwanz hängt vor dem Mond.“', '“Your tail’s blocking the moon.”', 'greet')
    case 'ribbon':
      return living(s)
        ? ok('Die tiefste Röhre klingt noch lange nach.', 'The lowest note hangs in the air.', 'chimes')
        : ok('Der Wind kommt von Westen.', 'The wind is blowing from the west.', 'chimes')
    case 'alarm':
      return living(s)
        ? ok('Zweihundert Jahre zu spät.', 'Two hundred years late.', 'alarm')
        : ok('Nur noch fünf Minuten.', 'Five more minutes.', 'alarm')
    case 'gap':
      add(s, 'gap')
      if (has(s, 'seed'))
        return ok('Staubtrocken. Wo blieb der Regen?', 'Bone dry. What happened to the rain?', 'purr')
      return ok(
        'Zu weit für einen Sprung. Aber für einen Ast?',
        'Too far to jump. Could a branch reach across?',
        'purr',
      )
    case 'seed':
      add(s, 'seed')
      return ok(
        'Das Korn liegt im Kübel. Jetzt fehlt nur noch Wasser.',
        'The seed is in the soil. All it needs is water.',
      )
    case 'water':
      if (!has(s, 'seed'))
        return ok(
          'Links vom Fass liegt ein Samenkorn auf der Kiste.',
          'There’s a seed on the crate to the left of the barrel.',
          'purr',
        )
      add(s, 'water')
      return ok(
        'Ein grüner Trieb! Was wächst hier in 200 Jahren?',
        'A green shoot! What will be here in 200 years?',
        'water',
      )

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
        'Facing ' + headings[s.vane][1].toLowerCase() + '. Where’s the wind coming from?',
      )
    case 'flock':
      if (!has(s, 'vane'))
        return ok(
          'Kein Flügelschlag. Der Wetterhahn steckt fest.',
          'Not a wingbeat. The weather vane is stuck.',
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
        'Der Keil sitzt. Die letzte Bahn kann nicht mehr wegrollen.',
        'The chock keeps the last tram from rolling away.',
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
        'Hinter der Bahn führt ein Steg zum hängenden Garten.',
        'A walkway behind the tram leads to the hanging garden.',
        'solve',
      )
    case 'mark':
      add(s, 'mark')
      return ok(
        'Beide Rinnen führten einmal ins selbe Becken.',
        'Both spouts once fed the same pool.',
        'purr',
      )
    case 'west':
    case 'east': {
      s[id] = (s[id] + 1) % 4
      if (s.west === 1 && s.east === 3) {
        add(s, 'sluice')
        return ok(
          'Der Kanal füllt sich. Was wird hier wachsen?',
          'The canal is filling up. What will grow here?',
          'water',
        )
      }
      const way = headings[s[id]]
      const aligned = id === 'west' ? s.west === 1 : s.east === 3
      return ok(
        way[0] + (aligned ? ' · Das Wasser erreicht die Mitte.' : ' · Das Wasser fließt am Becken vorbei.'),
        way[1] + (aligned ? ' · Water reaches the centre.' : ' · The stream misses the pool.'),
        aligned ? 'water' : 'nudge',
      )
    }
    case 'prism':
      add(s, 'prism')
      return ok(
        'Kühles Glas. Wo überdauert es die Jahre?',
        'Cool glass. Where could it last two hundred years?',
        'take',
      )
    case 'cached':
      if (!has(s, 'prism')) return ok('Hier bliebe das Prisma trocken.', 'The prism would stay dry here.')
      add(s, 'cached')
      return ok('Unter den Federn kann das Licht warten.', 'Light can wait beneath the feathers.', 'solve')
    case 'retrieved':
      if (!has(s, 'cached'))
        return ok(
          'Ein leeres Nest. Was könnte Feli hier verstecken?',
          'An empty nest. What could Feli hide here?',
          'purr',
        )
      add(s, 'retrieved')
      return ok(
        'Das Prisma liegt noch unter den Federn.',
        'The prism is still there, tucked under the feathers.',
        'take',
      )
    case 'light':
      if (!living(s) && has(s, 'retrieved'))
        return ok(
          'Tayo hat das Prisma. Wechsle ins Jahr 2126.',
          'Tayo has the prism. Return to 2126.',
          'purr',
        )
      if (!living(s) && has(s, 'prism') && !has(s, 'cached'))
        return ok('Das Prisma muss zweihundert Jahre überdauern.', 'The prism has to last two hundred years.')
      if (has(s, 'cached') && !has(s, 'retrieved'))
        return ok('Im Jahr 2126 liegt das Prisma im Taubenhaus.', 'In 2126 the prism is in the dovecote.')
      if (!has(s, 'retrieved')) return ok('Der Linse fehlt ein Prisma.', 'The lens needs a prism.')
      add(s, 'light')
      return ok('Die Glasplatten bilden eine Brücke.', 'The glass panels line up to form a bridge.', 'solve')
    case 'score':
      add(s, 'score')
      return ok(
        'Drei Zeichen unter dem Staub. Stern · Mond · Sonne',
        'Three symbols beneath the dust. Star · Moon · Sun',
        'solve',
      )
    case 'record':
      return has(s, 'score')
        ? ok('Stern · Mond · Sonne', 'Star · Moon · Sun', 'purr')
        : ok(
            'Zweihundert Jahre Staub. Was stand hier 1926?',
            'Two centuries of dust. What did it say in 1926?',
            'purr',
          )
    case 'moonbell':
    case 'sunbell':
    case 'starbell': {
      const i = ['moonbell', 'sunbell', 'starbell'].indexOf(id)
      if (!has(s, 'score'))
        return ok(
          'Die Sterntafel von 1926 verrät die Reihenfolge.',
          'The star chart in 1926 shows the order of the bells.',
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
          'Woher weht der Wind? Untersuche das Windspiel.',
          'Which way is the wind blowing? Inspect the chimes.',
        ],
      ]
    if (living(s) && !has(s, 'vane'))
      return ['roost', ['Woher wehte der Wind im Jahr 1926?', 'Which way did the wind blow in 1926?']]
    return living(s)
      ? ['flock', ['Rufe die Schwalben am Wetterhahn.', 'Call the swallows at the vane.']]
      : has(s, 'vane')
        ? ['roost', ['Kehren die Schwalben im Jahr 2126 zurück?', 'Will the swallows return in 2126?']]
        : ['vane', ['Dreh den Hahn in den Westwind.', 'Turn the vane into the west wind.']]
  }
  if (p.x < -10 && p.z > -14 && living(s) && has(s, 'flock') && !s.found.includes('feather'))
    return [
      'feather',
      ['Spring zu den Schwalben auf den Westbalkon.', 'Jump across to the swallows on the west balcony.'],
    ]
  if (p.x < -11 && p.z < -21 && p.z > -35 && !has(s, 'tram')) {
    if (living(s) && !has(s, 'brake'))
      return [
        'depot',
        ['Die letzte Straßenbahn hielt hier 1926.', 'The last streetcar stopped here in 1926.'],
      ]
    return living(s)
      ? ['tram', ['Läute die Glocke an der alten Bahn.', 'Ring the bell on the old tram.']]
      : has(s, 'brake')
        ? ['depot', ['Steht die Bahn im Jahr 2126 noch hier?', 'Will the tram still be here in 2126?']]
        : ['brake', ['Was hält die letzte Bahn an der Haltestelle?', 'How can you keep the last tram here?']]
  }
  if (p.x < -11 && p.z < -21 && p.z > -63 && living(s) && has(s, 'tram') && !s.found.includes('ticket'))
    return [
      'ticket',
      ['Nimm den Steg hinter der Bahn zum Garten.', 'Cross the walkway behind the tram to the garden.'],
    ]
  if (has(s, 'together')) {
    if (p.z <= -126)
      return ['together', ['Die ganze Stadt liegt unter euch.', 'The whole city lies below you.']]
    return [
      '',
      s.found.length === relics.length
        ? ['Du hast alle Erinnerungen gefunden. Wohin jetzt?', 'You’ve found every memory. Where to next?']
        : [
            'Im Stadtjournal siehst du, was dir noch fehlt.',
            'Check your journal for any memories you missed.',
          ],
    ]
  }

  if (p.z > 10 || (p.z > 0 && Math.abs(p.x) > 4))
    return [
      'well',
      ['Die Katzenklappe führt in die Werkstatt.', 'The cat flap leads back into the workshop.'],
    ]
  if (p.z > -14 && Math.abs(p.x) > 10)
    return ['well', ['Vom Nachbardach sieht man die Werkstatt.', 'The workshop is just across the way.']]
  if (!has(s, 'gap') && !grown(s)) {
    if (living(s))
      return ['gap', ['Untersuche den Kübel an der Dachkante.', 'Inspect the planter at the roof edge.']]
    if (p.z > 0 && !has(s, 'seed'))
      return [
        'well',
        ['Draußen miaut jemand. Schlüpf durchs Fenster.', 'A meow outside. Slip through the window.'],
      ]
    if (!has(s, 'seed') && p.z > -9.65)
      return [
        'well',
        [
          'Das Miauen kommt aus der Mondschale. Sieh hinein.',
          'The meow came from the moon basin. Look inside.',
        ],
      ]
  }
  if (!grown(s)) {
    if (living(s))
      return ['well', ['Wechsle an der Mondschale ins Jahr 1926.', 'Return to 1926 at the moon basin.']]
    if (!has(s, 'seed'))
      return ['seed', ['Stups das Samenkorn in den Kübel.', 'Nudge the seed into the planter.']]
    return [
      'water',
      ['Kipp die Rinne am Regenfass zum Kübel.', 'Tip the gutter by the barrel towards the planter.'],
    ]
  }
  if (s.era === 1926 && p.z > -17)
    return ['well', ['Wechsle an der Mondschale ins Jahr 2126.', 'Visit 2126 at the moon basin.']]
  if (p.z > -21)
    return [
      'market',
      [
        'Der Ast reicht bis zur Marktuhr. Balanciere hinüber.',
        'The branch reaches the market clock. Walk across.',
      ],
    ]

  if (p.x < -11 && p.z > -63) {
    if (p.z < -35)
      return ['depot', ['Über den Steg zurück zur Haltestelle.', 'Cross the walkway back to the tram stop.']]
    return ['market', ['Über die Marktuhr zur Zisterne.', 'Cross the market clock to reach the cistern.']]
  }
  if (p.z > -38) {
    if (p.x < 7)
      return [
        'cistern',
        ['Such den Steg hinter den Marktständen.', 'Look for the walkway behind the market stalls.'],
      ]
    if (p.x < 14)
      return [
        'cistern',
        [
          'Am anderen Ende des Stegs ist der Fahrkartenschalter.',
          'There’s a ticket window across the walkway.',
        ],
      ]
    return [
      'cistern',
      [
        'Geh am Schalter vorbei durch den Bogen zur Zisterne.',
        'Go past the booth and under the arch to the cistern.',
      ],
    ]
  }
  if (!has(s, 'sluice')) {
    if (living(s)) {
      if (!has(s, 'mark'))
        return [
          'mark',
          ['Prüfe die Wasserspuren am trockenen Kanal.', 'Inspect the water marks by the dry canal.'],
        ]
      return [
        'cistern',
        ['Lenke im Jahr 1926 beide Rinnen zur Mitte.', 'In 1926, turn both spouts towards the middle.'],
      ]
    }
    return [
      s.west === 1 ? 'east' : 'west',
      ['Dreh die Rinnen zum mittleren Becken.', 'Turn the spouts towards the central pool.'],
    ]
  }
  if (p.z > -63.98) {
    if (!living(s))
      return ['cistern', ['Was wächst im Jahr 2126 im Kanal?', 'What grows in the canal in 2126?']]
    return [
      'glasshouse',
      ['Spring über die Seerosen ans andere Ufer.', 'Jump across the lily pads to the far bank.'],
    ]
  }
  if (!has(s, 'light')) {
    // A carried object stays with its own cat. An early shift is reversible
    // at ANY nearby basin, including the one the player is still standing on.
    if (living(s) && has(s, 'prism') && !has(s, 'cached'))
      return [
        closestStation(p).id,
        ['Feli trägt das Prisma. Zurück nach 1926.', 'Feli has the prism. Return to 1926.'],
      ]
    if (!living(s) && has(s, 'retrieved'))
      return [
        closestStation(p).id,
        ['Tayo trägt das Prisma. Zurück nach 2126.', 'Tayo has the prism. Return to 2126.'],
      ]
    if (!has(s, 'cached')) {
      if (living(s))
        return [
          'glasshouse',
          ['Such das Prisma im Glashaus von 1926.', 'Go back to 1926 and search the glasshouse.'],
        ]
      if (!has(s, 'prism'))
        return [
          'prism',
          ['Such das Prisma in den Beeten im Osten.', 'Look for the prism in the beds to the east.'],
        ]
      return [
        'cached',
        ['Trag das Prisma ins Taubenhaus im Westen.', 'Carry the prism to the western dovecote.'],
      ]
    }
    if (!living(s))
      return ['nest', ['Wechsle am Taubenhaus ins Jahr 2126.', 'Cross to 2126 at the dovecote.']]
    if (!has(s, 'retrieved')) return ['retrieved', ['Such unter den Federn.', 'Search beneath the feathers.']]
    return [
      'light',
      ['Trag das Prisma zur Linse im Lichtgarten.', 'Take the prism to the lens in the Garden of Light.'],
    ]
  }
  if (p.z > -97) {
    if (!living(s))
      return ['focus', ['Wechsle im Lichtgarten ins Jahr 2126.', 'Cross to 2126 in the Garden of Light.']]
    return ['summit', ['Über das Glas zur Sternenhöhe.', 'Cross the glass to Star Heights.']]
  }
  if (!has(s, 'score')) {
    if (living(s)) return ['summit', ['Such die Sterntafel im Jahr 1926.', 'Find the star chart in 1926.']]
    return ['score', ['Wisch den Staub von der Sterntafel.', 'Brush the dust off the star chart.']]
  }
  if (!has(s, 'chord')) {
    if (!living(s))
      return ['summit', ['Läute die drei Glocken im Jahr 2126.', 'Ring the three bells in 2126.']]
    return [
      ['starbell', 'moonbell', 'sunbell'][s.bells],
      ['Stern · Mond · Sonne  /  ' + s.bells + ' von 3', 'Star · Moon · Sun  /  ' + s.bells + ' of 3'],
    ]
  }
  return ['together', ['Steig zum Licht der Sternwarte hinauf.', 'Climb to the light of the observatory.']]
}
