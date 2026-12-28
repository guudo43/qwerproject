import { ellipse } from './Brush'

const seats = Array.from({ length: 5 }, (_, row) => Array.from({ length: 56 }, (_, seat) => {
  const seed = (row * 4177 + seat * 1349) % 1471 / 1471
  const x = 12 + seat * 22.5 + (seed - .5) * 9
  const y = 307 + row * 26 + 13 * Math.max(0, 1 - Math.min(x, 1280 - x) / 232) + seed * 6
  return { x, y, seed, row, seat, size: 3.2 + row * .46 + seed * 1.3 }
})).flat()
const shirts = ['#754b99', '#54608b', '#a665a2', '#3e6288', '#795da8']
const hair = ['#16152c', '#211f3b', '#58385d', '#171e3e']
const faces = ['#c7979a', '#966e87', '#ceadc4', '#775777']
const sticks = ['#f8a9ee', '#97c5ff', '#80f2dc', '#e0b8ff', '#ffdb99']

export function paintAudience(c: CanvasRenderingContext2D) {
  for (const { x, y, size, row, seat } of seats) {
    c.beginPath()
    c.moveTo(x - size * 1.27, y + 6)
    c.quadraticCurveTo(x - size * 1.15, y - 1, x - size * .45, y - 1)
    c.lineTo(x + size * .48, y - 1)
    c.quadraticCurveTo(x + size * 1.1, y - 2, x + size * 1.26, y + 6)
    c.fillStyle = shirts[(row * 3 + seat) % shirts.length]
    c.fill()
    ellipse(c, x + .5, y - size * .78, size * .66, size * .71, hair[(seat + row) % hair.length])
    ellipse(c, x + 1, y - size * .61, size * .44, size * .46, faces[(seat * 3 + row) % faces.length])
  }
}

export function paintCrowdCheer(c: CanvasRenderingContext2D, time: number, strength: number, opening = false) {
  if (strength <= 0) return
  c.save()
  c.beginPath()
  c.rect(0, 282, 1280, 148)
  c.clip()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.globalAlpha = strength
  for (const { x, y, size, seed, row, seat } of seats) {
    if (opening ? seed < .49 : seed < .71) continue
    const direction = seat % 2 ? 1 : -1
    const wave = Math.sin(time * (7 + seed * 2.5) + seat * .44 + row * 1.1)
    const armX = x + direction * (size + 2 + wave * 3)
    const armY = y - size * (1.45 + wave * .28)
    const tipX = armX + direction * (wave * 6 + 2)
    const tipY = armY - 6 - size * .65
    c.beginPath()
    c.moveTo(x + direction * size * .7, y + 1)
    c.lineTo(armX, armY)
    c.strokeStyle = faces[(seat * 3 + row) % faces.length]
    c.lineWidth = 1.85
    c.stroke()
    c.beginPath()
    c.moveTo(armX, armY)
    c.lineTo(tipX, tipY)
    c.strokeStyle = opening ? '#d8c1f94f' : '#d8c1f933'
    c.lineWidth = 6
    c.stroke()
    c.strokeStyle = sticks[(row + seat * 2) % sticks.length]
    c.lineWidth = 2.45
    c.stroke()
  }
  c.restore()
}
