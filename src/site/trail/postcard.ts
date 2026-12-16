// The link preview and the downloadable score card use the same camera cut.
// Only the two public game frames and, optionally, the score and day are drawn.
export async function postcard(result?: { date: string; title: string; total: number }) {
  const market = async (suffix: string) => {
    const image = new Image()
    image.src = '/media/copper' + suffix + '.webp'
    await image.decode()
    return image
  }
  const [past, future] = await Promise.all([
    market('-1926'),
    market(''),
    document.fonts.load('600 80px Cormorant'),
    document.fonts.load('700 26px Manrope'),
  ])
  const card = document.createElement('canvas')
  card.width = 1200
  card.height = 630
  const ctx = card.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  const gold = '#f5cb86'
  const paper = '#fff6e3'
  const ink = '#061a1df5'
  ctx.drawImage(past, 0, 0, 960, 1080, 0, -38, 600, 675)
  ctx.drawImage(future, 960, 0, 960, 1080, 600, -38, 600, 675)
  const shade = ctx.createLinearGradient(0, 0, 0, 630)
  shade.addColorStop(0, ink)
  shade.addColorStop(0.31, '#07131800')
  shade.addColorStop(0.61, '#07131800')
  shade.addColorStop(0.87, '#06171cee')
  shade.addColorStop(1, '#06171c')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1200, 630)
  ctx.textAlign = 'center'
  ctx.shadowColor = '#06181b'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 3
  const text = (message: string, font: string, x: number, y: number, color = paper) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(message, x, y)
  }
  text('1926', '600 78px Cormorant', 300, 92, gold)
  text('2126', '600 78px Cormorant', 900, 92, '#b2f6ec')
  ctx.fillStyle = gold
  ctx.fillRect(599, 0, 2, 435)
  const star = new Path2D('M0 -12Q1 -1 12 0Q1 1 0 12Q-1 1 -12 0Q-1 -1 0 -12Z')
  ctx.save()
  ctx.translate(600, 445)
  ctx.fill(star)
  ctx.restore()
  // The paw is a printed emblem, independent of the day's three hidden spots.
  ctx.save()
  ctx.translate(600, 249)
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.arc(0, 0, 46, 0, 2 * Math.PI)
  ctx.fill()
  ctx.shadowBlur = ctx.shadowOffsetY = 0
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, 41, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.rotate(0.22)
  ctx.scale(1.95, 1.95)
  ctx.translate(-18, -18)
  ctx.fillStyle = ink
  for (const [x, y, a] of [
    [13, 8, -0.2],
    [23, 8, 0.2],
    [6, 15, -0.43],
    [30, 15, 0.43],
  ]) {
    ctx.beginPath()
    ctx.ellipse(x, y, 3, 4.5, a, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fill(new Path2D('M7 25c1-3 4-4 6-8s8-4 10 0 5 5 6 8c2 6-4 8-8 6q-3-1.6-6 0c-4 2-10 0-8-6Z'))
  ctx.restore()
  if (result) {
    text(result.title + '   ·   ' + result.total + ' / 300', '600 80px Cormorant', 600, 528)
    text('Echoes of Velora   ·   ' + result.date, '700 26px Manrope', 600, 582, gold)
  } else {
    text('Echoes of Velora', '600 98px Cormorant', 600, 555)
    ctx.fillStyle = gold
    ctx.fillRect(155, 525, 108, 1)
    ctx.fillRect(937, 525, 108, 1)
  }
  return card
}
