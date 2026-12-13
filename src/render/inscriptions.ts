import * as T from 'three'
import { rng } from '../core/types'

export const signs = {
  fare: ['7   LA  SERRA', '13   XII   1926     •     00871', '#7b4930'],
  waterworks: ['ACQUEDOTTO', 'VELORA   ·   1887', '#214342'],
  tickets: ['BIGLIETTI', 'ORTO   ·   BOTANICO', '#65332a'],
  groceries: ['FRUTTA', 'CASA   •   1893', '#7c3023'],
  bakery: ['FORNO', 'VELORA   ·   1902', '#2a494a'],
  glasshouse: ['ORANGERIE', 'HORTUS   ·   VELORA', '#24534a'],
  terminus: ['7   LA  SERRA', 'TRAMVIE   DI   VELORA', '#172b34'],
  market: ['MERCATO', 'M D C C C L I I', '#20443c'],
  stars: ['SPECOLA', 'VELORA   ·   1826', '#1b334d'],
}
export type Sign = keyof typeof signs
export const isSign = (key: string): key is Sign => Object.hasOwn(signs, key)
export function inscription(key: Sign) {
  const [title, date, paint] = signs[key]
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const g = canvas.getContext('2d')!
  g.fillStyle = paint
  g.fillRect(0, 0, 1024, 256)
  const rand = rng(1134)
  for (let i = 0; i < 60; i++) {
    const stop = rand() * 1024
    const p = g.createLinearGradient(stop, 0, stop + 32, 0)
    p.addColorStop(0, '#0000')
    p.addColorStop(0.4, '#140c0813')
    p.addColorStop(1, '#0000')
    g.fillStyle = p
    g.fillRect(stop, 0, 32, 256)
  }
  g.strokeStyle = '#e2bc73'
  for (const [w, y] of [
    [5, 9],
    [2, 18],
  ]) {
    g.lineWidth = w
    g.strokeRect(y, y, 1024 - y * 2, 256 - y * 2)
  }
  for (const i of [60, 964]) {
    g.fillStyle = '#ffda90'
    g.beginPath()
    g.moveTo(i, 86)
    g.lineTo(i + 7, 120)
    g.lineTo(i + 26, 128)
    g.lineTo(i + 7, 136)
    g.lineTo(i, 170)
    g.lineTo(i - 7, 136)
    g.lineTo(i - 26, 128)
    g.lineTo(i - 7, 120)
    g.fill()
    g.beginPath()
    g.arc(i, 128, 25, 0, Math.PI * 2)
    g.stroke()
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '600 136px Georgia, serif'
  g.fillStyle = '#120905'
  g.fillText(title, 516, 120, 810)
  g.fillStyle = '#f8e6bb'
  g.fillText(title, 512, 114, 810)
  g.font = 'bold 32px Georgia, serif'
  g.fillStyle = '#efc773'
  g.fillText(date, 512, 207, 680)
  for (let i = 0; i < 12080; i++) {
    g.fillStyle = i % 4 ? '#26180e30' : '#f3d9b746'
    const u = rand(),
      v = rand()
    g.fillRect(u * 1024, v * 256, 0.4 + rand() * 1.7, 0.35 + (v > 0.91 ? 5 : 1.55) * rand())
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
