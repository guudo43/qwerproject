import { ellipse, gradient, line, shape, surface } from './Brush'
export const athletes = [
  { name: 'MOKI', color: '#65f1dc', en: 'Reef rider', ko: '파도를 타는 선수' },
  { name: 'BOLT', color: '#ffad54', en: 'Court machine', ko: '코트의 스포츠 로봇' },
  { name: 'PIP', color: '#c5a4ff', en: 'Orbit ace', ko: '우주에서 온 에이스' },
  { name: 'BUMO', color: '#ffe3a8', en: 'Bay champion', ko: '만의 해달 챔피언' },
] as const
const edge = '#172139'
const deep = '#101a30'
export type Expression = 'focus' | 'joy' | 'sad' | 'blink'
const cached = new Map<string, HTMLCanvasElement>()

function eyes(c: CanvasRenderingContext2D, x: number, y: number, mood: Expression, look: number, width = 5) {
  for (const dx of [0, 16]) {
    if (mood === 'blink' || mood === 'joy') line(c, `M${x + dx - 4} ${y + 2} q4 -7 8 0`, deep, 2.5)
    else {
      ellipse(c, x + dx, y, width + 1, 8, '#fff9db')
      ellipse(c, x + dx + look * 1.2, y + (mood === 'sad' ? 2 : 0), width - 1, 6, deep)
      ellipse(c, x + dx + 1 + look, y - 2, 1.5, 2, '#fff')
    }
  }
}
function moki(c: CanvasRenderingContext2D, mood: Expression, look: number) {
  shape(c, 'M-30 -21 C-45 -29 -52 -45 -45 -46 Q-33 -42 -25 -31 Z', '#19897f', edge, 3)
  shape(c, 'M-25 -61 Q-24 -83 -10 -91 Q1 -86 4 -68 Q-1 -91 11 -87 Q24 -79 21 -63', '#289e98', edge, 3)
  shape(c, 'M-33 -12 C-44 -23 -38 -45 -31 -56 C-24 -73 -5 -81 12 -75 C37 -70 43 -48 39 -28 C36 -12 27 -4 4 -4 Q-21 -4 -33 -12 Z', gradient(c, -76, -5, ['#62e3cf', '#249f98', '#196477']), edge, 3.5)
  shape(c, 'M-23 -27 C-6 -38 6 -27 17 -34 Q40 -46 37 -26 C35 -10 19 -8 4 -7 Q-17 -6 -23 -27', gradient(c, -39, -5, ['#dbffe9', '#69cdb6']))
  shape(c, 'M-33 -29 Q-23 -15 -14 -10 L-19 -5 Q-34 -9 -35 -24 Z', '#20777e')
  line(c, 'M-28 -52 Q-22 -68 -4 -71', '#d2ffeb', 2.5)
  for (const [x, y] of [[-29, -46], [-25, -53], [-33, -41]]) ellipse(c, x, y, 1.7, 1.6, '#94eee1')
  eyes(c, 9, -49, mood, look)
  ellipse(c, 0, -39, 5, 2.8, '#ffa38b')
  ellipse(c, 33, -42, 4, 2.3, '#ffa38b')
  line(c, mood === 'sad' ? 'M13 -31 q4 -5 9 -1' : 'M11 -35 q5 6 12 -1', deep, 2)
  shape(c, 'M-11 -19 l6 -5 -1 4 7 -1 -7 8 1 -5 Z', '#eeffac')
}
function bolt(c: CanvasRenderingContext2D, mood: Expression) {
  line(c, 'M-15 -78 l-5 -13', edge, 4)
  ellipse(c, -21, -92, 4, 4, '#a7fffe', edge)
  shape(c, 'M-30 -34 Q-30 -46 -20 -47 H24 Q35 -44 33 -33 L28 -12 Q24 -5 10 -5 H-18 Q-28 -8 -30 -19 Z', gradient(c, -46, -3, ['#ffcc73', '#ef773b', '#a84143']), edge, 3)
  shape(c, 'M-38 -68 L-28 -78 Q-20 -83 5 -83 H21 Q36 -82 40 -69 L40 -48 Q36 -38 24 -37 H-22 Q-38 -41 -39 -52 Z', gradient(c, -83, -35, ['#fff2bd', '#ffa24b', '#e35935']), edge, 3.5)
  shape(c, 'M-22 -69 Q-16 -73 -8 -73 H25 Q33 -72 35 -63 V-53 Q35 -46 24 -45 H-15 Q-26 -46 -26 -54 V-62 Z', gradient(c, -75, -45, ['#122a43', '#273850']), edge, 2)
  shape(c, 'M-20 -67 H24 Q27 -67 28 -63 L-22 -58 Z', '#3b5967')
  const lights = mood === 'sad' ? 'M1 -54 l7 -4 M21 -58 l6 4' : mood === 'joy' ? 'M1 -55 q4 -9 8 0 M20 -55 q4 -9 8 0' : 'M5 -61 v8 M24 -61 v8'
  line(c, lights, '#42d9e6', 6.5)
  line(c, lights, '#b9ffff', 3)
  ellipse(c, -32, -55, 5, 9, '#f6713a', edge)
  line(c, 'M-28 -73 q10 -6 26 -6', '#fff7c5', 2)
  shape(c, 'M-8 -28 L6 -28 L1 -20 L13 -21 L-3 -9 L0 -19 L-10 -18 Z', '#fff2a5', '#934951', 1.4)
}
function pip(c: CanvasRenderingContext2D, mood: Expression, look: number) {
  shape(c, 'M-26 -22 Q-26 -42 0 -44 Q29 -43 28 -18 L21 -8 Q1 0 -24 -10 Z', gradient(c, -45, -6, ['#fcf6ff', '#b5a4ef', '#735eb8']), edge, 3)
  ellipse(c, 0, -52, 39, 35, gradient(c, -85, -16, ['#d0fff4', '#9ed8f2', '#565ab7']), edge, 3.5)
  shape(c, 'M-30 -38 Q-32 -57 -22 -67 Q-19 -73 -11 -77 L-6 -67 Q-3 -71 2 -69 L10 -79 Q20 -76 20 -65 Q33 -57 34 -41 Q29 -24 11 -23 L-9 -24 Q-26 -28 -30 -38 Z', gradient(c, -81, -24, ['#ecd1ff', '#bd9be8', '#8362bf']), edge, 1.8)
  eyes(c, 2, -51, mood, look, 4)
  ellipse(c, -9, -43, 4, 2.5, '#f797c9')
  ellipse(c, 29, -45, 4, 2.5, '#f797c9')
  line(c, mood === 'sad' ? 'M7 -37 q6 -6 9 -1' : 'M7 -39 q4 5 9 0', deep, 2)
  line(c, 'M-31 -62 q5 -15 25 -18 M-34 -56 l0 3', '#fff', 3)
  shape(c, 'M-34 -24 Q-13 -14 33 -25 L29 -16 Q4 -7 -28 -16 Z', '#ebe4ff', edge, 2)
  shape(c, 'M-4 -12 l5 -9 4 8 7 1 -6 5 -10 0 -6 -5 Z', '#a7ffee', '#675cb0', 1)
}
function bumo(c: CanvasRenderingContext2D, mood: Expression, look: number) {
  shape(c, 'M-25 -12 Q-55 -7 -55 -20 Q-48 -28 -30 -24 L-21 -22 Z', '#b87650', edge, 2.5)
  ellipse(c, -25, -66, 11, 12, '#be815a', edge, 3)
  ellipse(c, 27, -69, 10, 10, '#ca946e', edge, 3)
  ellipse(c, -26, -66, 4, 5, '#ffba9c')
  shape(c, 'M-36 -17 C-44 -39 -35 -67 -17 -75 C0 -86 30 -76 36 -60 C45 -41 40 -19 28 -10 C17 -1 -24 -2 -36 -17 Z', gradient(c, -80, -5, ['#ffedb3', '#ebc38b', '#bc8058']), edge, 3.5)
  shape(c, 'M-23 -12 Q-37 -31 -19 -44 Q-7 -49 0 -43 Q10 -55 27 -50 Q42 -45 35 -31 Q29 -21 20 -24 Q25 -7 -6 -7 Z', gradient(c, -49, -7, ['#fff9d6', '#f2d098']))
  shape(c, 'M-38 -58 Q-14 -73 33 -69 L38 -61 Q6 -65 -35 -49 Z', '#dc4d61', edge, 2)
  line(c, 'M-31 -57 Q-4 -69 28 -66', '#ffb39c', 2)
  shape(c, 'M-35 -54 Q-45 -51 -49 -59 L-46 -48 -38 -46 -49 -41 Q-43 -35 -33 -47 Z', '#f76b73', edge, 1.8)
  eyes(c, 1, -52, mood, look, 4)
  ellipse(c, 18, -41, 7, 4, '#613a39')
  ellipse(c, 18, -43, 2.7, 1.1, '#e5a27d')
  line(c, mood === 'sad' ? 'M15 -29 q3 -8 10 -4' : 'M18 -38 v5 q5 6 11 -1 M18 -33 q-6 6 -9 0', '#643c3f', 1.7)
  if (mood === 'joy') shape(c, 'M16 -31 Q21 -27 26 -32 Q24 -20 18 -24 Z', '#f99586', '#643c3f', 1.5)
  for (const [x, y] of [[5, -37], [0, -35], [6, -33], [30, -41], [34, -39], [30, -36]]) ellipse(c, x, y, 1.1, 1.1, '#af7760')
}
function body(index: number, mood: Expression, look: number, density: number) {
  const key = index + '/' + mood + '/' + look + '/' + density
  const existing = cached.get(key)
  if (existing) return existing
  const { canvas, ctx } = surface(112 * density, 115 * density)
  ctx.scale(density, density)
  ctx.translate(58, 100)
  ;[moki, bolt, pip, bumo][index](ctx, mood, look)
  cached.set(key, canvas)
  return canvas
}
const limbColors = [
  ['#207f82', '#61d6bd', '#b7f7d9'], ['#c3533e', '#fb923d', '#ffe1a4'],
  ['#7567b7', '#bd9ce5', '#f0ddff'], ['#c89163', '#ebbc83', '#fff1c3'],
]
export const serveRigs = [
  { shoulder: [25, -23], grip: [63, -28] },
  { shoulder: [22, -41], grip: [40, -65] },
  { shoulder: [19, -17], grip: [60, -25] },
  { shoulder: [24, -20], grip: [63, -28] },
] as const
export interface AthletePose { x: number; y: number; face: number; stretch: number; squash: number; tilt: number; stride: number; arm: number; airborne: boolean; charge: number; mood: Expression; look: number; size?: number; serveHand?: readonly [number, number] }
export function paintAthlete(c: CanvasRenderingContext2D, index: number, pose: AthletePose) {
  const { x, y, face, stretch, squash, tilt, stride, arm, airborne, charge, mood, look, size = 1, serveHand } = pose
  const [dark, base, light] = limbColors[index]
  c.save()
  c.translate(x, y)
  c.scale(face * squash * size, stretch * size)
  c.rotate(tilt)
  const foot = (dx: number, by: number, offset: number) => {
    c.save()
    c.translate(dx, by)
    c.rotate(offset)
    shape(c, 'M-11 -2 Q-15 -11 -8 -16 Q-2 -20 4 -14 Q9 -10 13 -8 Q19 -5 16 0 Q6 4 -8 2 Z', gradient(c, -16, 2, [light, base, dark]), edge, 2.5)
    line(c, 'M-5 -4 Q2 -9 10 -6', light, 1.5)
    c.restore()
  }
  foot(-21 + stride, -1 - (airborne ? 8 : Math.max(0, stride * .25)), stride * .019)
  foot(15 - stride, -1 - (airborne ? 3 : Math.max(0, -stride * .25)), -stride * .017)
  const serveArm = () => {
    if (!serveHand) return
    const [handX, handY] = serveHand
    const [shoulderX, shoulderY] = serveRigs[index].shoulder
    const reach = Math.max(0, shoulderY - handY - 16)
    const elbowX = index === 1 ? (handX + 21) / 2 + 10 : Math.max(shoulderX + 14, handX + 5) + reach * .72
    const elbowY = index === 1 ? (handY - 40) / 2 + 10 : Math.max(handY, shoulderY + 7)
    const path = `M${shoulderX} ${shoulderY} Q${elbowX} ${elbowY} ${handX} ${handY}`
    line(c, path, edge, 17)
    line(c, path, base, 12)
  }
  if (!serveHand) {
    c.save()
    c.translate(27, -42)
    c.rotate(arm)
    shape(c, 'M-5 -9 Q7 -16 23 -10 Q35 -4 27 5 Q20 11 5 10 Q-5 6 -5 -9 Z', gradient(c, -14, 10, [light, base, dark]), edge, 2.5)
    c.restore()
  }
  if (serveHand && index !== 1) serveArm()
  c.drawImage(body(index, mood, look, size >= 3 ? 5 : 2), -58, -100, 112, 115)
  c.save()
  c.translate(-27, -27)
  c.rotate(-arm * .57)
  shape(c, 'M-5 -9 Q4 -11 10 -4 Q15 3 21 6 Q23 13 14 15 Q-3 14 -10 2 Q-13 -5 -5 -9 Z', gradient(c, -9, 15, [light, base, dark]), edge, 2.2)
  if (index === 1) {
    ellipse(c, 13, 8, 8, 6, charge ? '#a6ffff' : '#6bd9df', '#263b54', 2)
    if (charge > 0) {
      c.globalAlpha = Math.min(charge, .9)
      c.shadowColor = '#67ffff'
      c.shadowBlur = 13
      ellipse(c, 13, 8, 5, 3, '#deffff')
    }
  }
  c.restore()
  if (serveHand) {
    if (index === 1) serveArm()
    const [handX, handY] = serveHand
    ellipse(c, handX, handY, 11, 9, gradient(c, handY - 9, handY + 9, [light, base, dark]), edge, 2.3)
  }
  c.restore()
}
export function portrait(index: number) {
  const { canvas, ctx } = surface(300, 230)
  paintAthlete(ctx, index, { x: 146, y: 214, face: 1, stretch: 1, squash: 1, tilt: -.1, stride: 7, arm: -.54, airborne: false, charge: .5, mood: 'joy', look: 1, size: 2.05 })
  return canvas.toDataURL()
}
