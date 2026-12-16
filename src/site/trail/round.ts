// Both shots of a district have exactly the same camera. Coordinates refer
// to the entire uncropped 16:9 frame, including on small touch screens.
export type Point = readonly [number, number]
export const places = [
  {
    image: 'copper',
    de: 'Kupfermarkt',
    en: 'Copper Market',
    marks: [
      [10, 17],
      [40, 26],
      [90, 43],
      [29, 8],
      [52, 59],
      [78, 47],
      [14, 43],
      [60, 44],
      [35, 44],
      [66, 27],
      [81, 69],
      [51, 36],
      [28, 54],
    ],
  },
  {
    image: 'glass',
    de: 'Glasgärten',
    en: 'Glass Gardens',
    marks: [
      [82, 17],
      [49, 73],
      [30, 11],
      [58, 46],
      [67, 25],
      [86, 45],
      [38, 31],
      [17, 26],
      [75, 82],
      [93, 34],
      [9, 41],
      [53, 26],
      [65, 48],
      [34, 52],
    ],
  },
  {
    image: 'stars',
    de: 'Sternenhöhe',
    en: 'Star Heights',
    marks: [
      [54, 11],
      [21, 33],
      [37, 17],
      [51, 49],
      [68, 61],
      [25, 30],
      [40, 36],
      [55, 59],
      [84, 55],
      [72, 81],
      [20, 52],
      [49, 27],
      [12, 65],
      [35, 56],
      [51, 79],
    ],
  },
] as const
const day = 86400000
export function dayKey(requested: string | null, now = new Date()) {
  const today = now.toISOString().slice(0, 10)
  if (requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today) {
    const date = Date.parse(requested)
    if (Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === requested) return requested
  }
  return today
}

// A different step for each coprime set gives 2730 distinct daily triples.
// The interval and order are stable, so an old challenge link is replayable.
export function dailyRound(date: string) {
  const n = Math.floor(Date.parse(date) / day)
  return places.map((scene, i) => {
    const count = scene.marks.length
    const index = (((n * [5, 9, 7][i] + i * 11) % count) + count) % count
    return { scene, target: scene.marks[index] as Point }
  })
}
export function pin(x: number, y: number): Point {
  return [Math.min(100, Math.max(0, x)), Math.min(100, Math.max(0, y))]
}
export function score(goal: Point, point: Point) {
  const distance = Math.hypot(goal[0] - point[0], ((goal[1] - point[1]) * 9) / 16)
  // 2.5% of the width is the same radius at every device pixel ratio.
  return Math.max(0, 100 - Math.ceil(Math.max(0, distance - 2.5) * 5))
}
export function challengeLink(origin: string, english: boolean, date: string) {
  const url = new URL(english ? '/en/trail/' : '/spur/', origin)
  url.searchParams.set('d', date)
  return url.href
}
