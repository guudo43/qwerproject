import { FIELD } from '../physics/PhysicsConfig'
import { ellipse, gradient, line, shape, surface } from './Brush'
export const courts = [
  { name: 'SUNSET BAY', color: '#ffc985', en: 'Coastal court', ko: '노을이 지는 해변' },
  { name: 'NEON ARENA', color: '#ca98ff', en: 'Night court', ko: '네온빛 실내 코트' },
  { name: 'SKY GARDEN', color: '#95efba', en: 'Cloud court', ko: '구름 위의 정원' },
] as const
const caches = new Map<number, string>()
const seeded = (n: number) => ((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1

function clouds(c: CanvasRenderingContext2D, x: number, y: number, size: number, tint: string, shade: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  shape(c, 'M-150 12 Q-142 -3 -124 0 Q-116 -19 -91 -18 Q-76 -47 -45 -39 Q-31 -60 -4 -51 Q14 -48 22 -33 Q44 -54 65 -39 Q84 -36 89 -21 Q119 -26 131 -10 Q158 -13 169 1 Q181 8 197 10 Q203 16 193 19 H-140 Q-153 17 -150 12 Z', tint)
  shape(c, 'M-141 12 Q-99 11 -76 0 Q-49 13 -25 0 Q26 14 55 2 Q93 13 126 7 Q160 17 196 14 L188 21 H-141 Z', shade)
  c.restore()
}
function palm(c: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string, bright: string) {
  c.save()
  c.translate(x, y)
  c.scale(scale, Math.abs(scale))
  shape(c, 'M-16 3 Q-19 -106 37 -258 Q-2 -173 1 -86 L5 4 Z', color)
  line(c, 'M-9 -4 q-7 -112 42 -242', bright, 3)
  c.translate(36, -256)
  for (const [angle, size] of [[-2.71, 1.01], [-2.19, .92], [-1.7, .78], [-1.16, .8], [-.58, .94], [.02, 1], [.53, .84], [1.10, .62]]) {
    c.save()
    c.rotate(angle)
    c.scale(size, size)
    shape(c, 'M0 1 C32 -25 80 -22 135 18 Q110 11 96 9 L112 17 L88 13 L73 7 L86 17 L62 9 L45 2 L52 11 L26 4 L2 7 Z', color)
    line(c, 'M2 1 Q59 -15 130 16', bright, 1.5)
    c.restore()
  }
  ellipse(c, -1, 6, 8, 11, color)
  ellipse(c, 12, 9, 9, 12, color)
  c.restore()
}
function sunset(c: CanvasRenderingContext2D) {
  c.fillStyle = gradient(c, 0, 487, ['#29335c', '#796380', '#f19a87', '#ffd198'])
  c.fillRect(0, 0, 1280, 530)
  const glow = c.createRadialGradient(982, 242, 18, 982, 242, 270)
  glow.addColorStop(0, '#ffebb0ba')
  glow.addColorStop(.35, '#ffb77970')
  glow.addColorStop(1, '#ff9a7800')
  ellipse(c, 982, 242, 270, 270, glow)
  ellipse(c, 982, 242, 86, 86, gradient(c, 150, 328, ['#fff7c4', '#ffd383', '#ff9a6e']))
  for (let i = 0; i < 12; i++) {
    const x = seeded(i) * 1280
    const y = seeded(i + 23) * 225 + 52
    c.save(); c.globalAlpha = .27
    c.translate(x, y); c.scale(.8 + seeded(i + 43), .27)
    clouds(c, 0, 0, 1, '#ffd1ae', '#ff949a')
    c.restore()
  }
  shape(c, 'M0 369 L0 340 Q58 335 102 310 Q161 270 226 295 Q269 318 299 318 Q346 329 430 350 L570 362 L710 354 Q775 341 804 339 Q849 325 876 344 Q955 363 1039 348 Q1113 327 1164 317 Q1208 302 1280 323 V449 H0Z', '#9a738a')
  shape(c, 'M0 361 Q117 339 207 347 L343 379 L547 386 Q639 366 757 381 L923 373 Q1001 354 1065 365 Q1113 346 1280 349 V494 H0 Z', '#596986')
  c.fillStyle = gradient(c, 379, 518, ['#565f81', '#547c89', '#54b5ad', '#8bd9b9'])
  c.fillRect(0, 385, 1280, 140)
  for (let i = 0; i < 90; i++) {
    const x = seeded(i + 191) * 1280, y = seeded(i + 77) * 124 + 387, w = (y - 360) * (.13 + seeded(i + 301) * .65)
    line(c, `M${x} ${y} h${w}`, i % 3 === 0 ? '#faeec74c' : '#c4fae636', 1 + (y - 390) / 100)
  }
  shape(c, 'M0 505 Q212 472 451 503 Q666 530 884 475 Q1062 441 1280 481 V720 H0 Z', gradient(c, 464, 710, ['#f7d6a6', '#deb181', '#a77068', '#55485d']))
  line(c, 'M0 506 Q212 473 451 504 Q666 531 884 476 Q1062 442 1280 482', '#e5ffe9c9', 5)
  palm(c, 30, 493, 1.13, '#3b5265', '#548080')
  palm(c, 132, 476, .72, '#4c6572', '#6c8d87')
  palm(c, 1242, 486, -.89, '#505467', '#768677')
  // The raised court deck uses the same in-bounds markings across all venues.
  shape(c, 'M59 560 L201 471 H1079 L1221 560 L1280 685 H0 Z', gradient(c, 470, 715, ['#e1a16f', '#efbd88', '#d39772', '#956477']))
  for (let i = 0; i < 270; i++) {
    const x = seeded(i + 11) * 1280, y = seeded(i + 429) * 241 + 479
    ellipse(c, x, y, 1 + seeded(i + 823) * 2.2, .48 + (y - 480) / 340, i % 3 ? '#ab775c44' : '#fff8d156')
  }
  line(c, 'M205 490 H1075 L1209 560 H71 Z', '#fff2bdcf', 3)
  line(c, 'M0 563 H1280 M0 642 H1280', '#7d556450', 2)
  shape(c, 'M0 646 L119 624 L238 688 L389 677 L466 720 H0 Z M1280 632 L1196 627 L1122 659 L1069 660 L969 720 H1280 Z', '#27344b89')
}
function neon(c: CanvasRenderingContext2D) {
  c.fillStyle = gradient(c, 0, 720, ['#090e25', '#211b44', '#39254e', '#141629'])
  c.fillRect(0, 0, 1280, 720)
  shape(c, 'M0 130 L330 35 H949 L1280 130 V340 L1024 260 H256 L0 340 Z', '#241c50', '#423467', 4)
  shape(c, 'M0 163 L265 92 H1015 L1280 163 V182 L1006 114 H274 L0 182 Z', '#7964d431')
  line(c, 'M0 201 L283 127 H998 L1280 201 M0 211 L283 137 H998 L1280 211', '#9269e6', 2)
  line(c, 'M0 91 L327 18 H953 L1280 91 M0 271 L256 198 H1024 L1280 271', '#cf70f1', 4)
  for (const x of [88, 275, 490, 790, 1005, 1192]) {
    const light = c.createLinearGradient(x, 119, x, 420)
    light.addColorStop(0, '#a06aff89')
    light.addColorStop(1, '#a06aff00')
    shape(c, `M${x-11} 111 H${x+11} L${x+130} 435 H${x-130} Z`, light)
    ellipse(c, x, 126, 16, 4, '#eecdff')
  }
  shape(c, 'M489 207 L512 175 H768 L791 207 L768 267 H512 Z', gradient(c, 172, 270, ['#6e4b97', '#252244', '#16182e']), '#8668b4', 2)
  shape(c, 'M513 202 H767 L753 251 H527 Z', '#10162e', '#bb82ee', 1.5)
  c.fillStyle = '#b7a1fc'
  c.font = 'italic 900 24px system-ui'
  c.textAlign = 'center'
  c.fillText('RALLY RUSH', 640, 234)
  for (let row = 0; row < 5; row++) {
    const y = 309 + row * 27
    line(c, `M0 ${y+13} L232 ${y} H1048 L1280 ${y+13}`, '#191a31', 7)
    for (let i = 0; i < 94; i++) {
      const x = 8 + i * 14 + seeded(i + row * 13) * 8, jitter = seeded(i + row * 311) * 8
      ellipse(c, x, y + jitter, 1.4 + seeded(i) * 2, 2.8, ['#c070c2bb', '#6b9cdb88', '#5a529a', '#edb3e1a0'][Math.floor(seeded(i + row * 77) * 4)])
    }
  }
  shape(c, 'M0 462 L184 430 H1096 L1280 462 V509 H0Z', '#1e2543')
  line(c, 'M0 463 L184 432 H1096 L1280 463', '#57dacd', 4)
  shape(c, 'M0 720 L59 560 L201 471 H1079 L1221 560 L1280 720Z', gradient(c, 460, 720, ['#555387', '#42436e', '#282a49', '#111a30']))
  shape(c, 'M201 483 H1079 L1210 560 H70 Z', '#68619c40', '#b5a8e5', 3)
  line(c, 'M58 560 H1220 M0 650 H1280', '#ad87ed70', 2)
  for (let i = 0; i < 8; i++) {
    const x = i * 180
    line(c, `M${x} 720 l${(640 - x) * .22} -160`, '#a385df31')
  }
  for (const y of [603, 637, 671]) line(c, `M${64-(y-600)*.7} ${y} h${1152+(y-600)*1.4}`, '#be8bff32')
  shape(c, 'M0 687 L174 688 L152 706 H0 Z M1280 687 H1106 L1128 706 H1280 Z', '#cc70f8')
}
function island(c: CanvasRenderingContext2D, x: number, y: number, size: number, pale: boolean) {
  c.save(); c.translate(x, y); c.scale(size, size)
  shape(c, 'M-92 -7 L-61 -23 L-42 -31 L-27 -27 L-10 -55 L14 -51 L23 -37 L54 -35 L91 -12 L81 3 L59 18 L42 44 L17 77 L1 60 L-15 63 L-39 29 L-57 17 Z', pale ? '#829fc9' : '#657d9a')
  shape(c, 'M-90 -7 L-60 -23 L-44 -28 L-23 -26 L-8 -54 L15 -49 L24 -34 L53 -32 L90 -12 L58 1 L46 -5 L20 8 L-19 0 L-42 6 L-56 -3 Z', pale ? '#b3ddad' : '#7ecfa7')
  shape(c, 'M-42 7 L-14 21 L17 75 L-15 63 L-38 29 L-58 15 Z M29 15 L42 7 L59 18 L43 40 L24 58 Z', pale ? '#95aed0' : '#829cad')
  line(c, 'M-78 -9 L-50 -19 L-20 -17 L-7 -36 M20 -18 L43 -22 L66 -13', '#e2f7b499', 2)
  c.restore()
}
function garden(c: CanvasRenderingContext2D) {
  c.fillStyle = gradient(c, 0, 720, ['#397bad', '#86cce4', '#c8e9ee', '#ebf2d7'])
  c.fillRect(0, 0, 1280, 720)
  ellipse(c, 1079, 103, 49, 49, '#fff2b6')
  for (let i = 0; i < 12; i++) {
    clouds(c, -105 + i * 144, 304 + seeded(i + 7) * 239, .55 + seeded(i) * .68, '#f5fef9c9', '#b4dfedaf')
  }
  for (const [x, y, s] of [[119, 329, .86], [339, 245, .61], [521, 360, .75], [785, 230, .48], [916, 302, .86], [1150, 347, 1.45]]) island(c, x, y, s, s < .8)
  shape(c, 'M0 558 L55 506 L132 491 L220 467 L318 473 L420 451 L535 469 L653 452 L769 468 L880 453 L1001 474 L1151 495 L1280 543 V720 H0 Z', gradient(c, 459, 720, ['#9cc99b', '#7c9f8e', '#514f69', '#333d57']))
  shape(c, 'M0 559 L84 508 L229 477 H1051 L1195 507 L1280 557 L1219 570 L1169 603 L1030 620 L874 605 L763 624 L653 603 L522 624 L401 603 L253 620 L99 600Z', gradient(c, 470, 625, ['#c2e5a2', '#8bcb97', '#418a80']))
  for (let i = 0; i < 83; i++) {
    const x = seeded(i + 410) * 1280, y = 588 + seeded(i + 221) * 103
    shape(c, `M${x} ${y+15} q-6 -17 -14 -20 q15 3 15 15 q5 -21 17 -25 q-6 11 -12 31 Z`, i % 3 ? '#4a9c8c' : '#a8df9b')
  }
  shape(c, 'M201 484 H1079 L1210 560 H70 Z', '#bcdfaa6c', '#f0ffcc', 3)
  line(c, 'M58 560 H1222 M112 611 l101 14 168 -9 144 21 128 -21 108 20 130 -20 145 14 131 -19', '#dcf2b9', 3)
  shape(c, 'M52 618 L125 664 L179 644 L225 719 H153 L91 673 Z M1193 629 L1169 670 L1156 684 L1107 722 H1073 L1103 678 Z', '#92d8b0')
}
export function courtThumbnail(index: number) {
  const existing = caches.get(index)
  if (existing) return existing
  const layer = surface(1280, 720)
  ;[sunset, neon, garden][index](layer.ctx)
  const image = layer.canvas.toDataURL('image/jpeg', .94)
  caches.set(index, image)
  return image
}
export function paintCourtDetails(c: CanvasRenderingContext2D, index: number, t: number, point = false) {
  if (index === 0) {
    for (let i = 0; i < 9; i++) {
      const x = (i * 187 + t * (6 + i % 3)) % 1430 - 100
      const y = 398 + i * 10 + Math.sin(t + i) * 2
      const width = 39 + i * 6
      line(c, `M${x} ${y} q${width*.3} -4 ${width*.58} -1 t${width*.42} 0`, '#e9ffdf5a', 1.4)
    }
  } else if (index === 1) {
    if (point) for (let i = 0; i < 21; i++) {
      const x = i * 66
      ellipse(c, x, 398 + Math.sin(i + t * 10) * 22, 12, 2.5, '#fad0fff0')
    }
  } else {
    c.save(); c.globalAlpha = .45
    clouds(c, (t * 13 + 162) % 1610 - 170, 390, .75, '#effff7', '#bbdfde')
    clouds(c, (t * 18 + 1020) % 1630 - 150, 430, .55, '#effff7', '#bbdfde')
    c.restore()
  }
}

const netSprites = new Map<number, HTMLCanvasElement>()
const netSprite = { left: FIELD.center - 24, top: FIELD.netTop - 7, width: 53, height: FIELD.floor - FIELD.netTop + 20 }
export function paintNet(c: CanvasRenderingContext2D, t: number, venue: number) {
  if (t > 0) {
    drawNet(c, t, venue)
    return
  }
  let sprite = netSprites.get(venue)
  if (!sprite) {
    const layer = surface(netSprite.width * 2, netSprite.height * 2)
    layer.ctx.scale(2, 2)
    layer.ctx.translate(-netSprite.left, -netSprite.top)
    drawNet(layer.ctx, 0, venue)
    sprite = layer.canvas
    netSprites.set(venue, sprite)
  }
  c.drawImage(sprite, netSprite.left, netSprite.top, netSprite.width, netSprite.height)
}
function drawNet(c: CanvasRenderingContext2D, t: number, venue: number) {
  const { center: x, netTop: y, floor } = FIELD
  const sway = Math.sin(t * 55) * t * 8
  const left = x - 7 + sway, right = x + 7 + sway
  ellipse(c, x, floor + 4, 22, 5, '#24253870')
  shape(c, `M${left} ${y} h14 l7 11 v${floor-y-11} h-21 Z`, '#1d304ef0')
  c.save()
  c.globalAlpha = .9
  for (let row = y + 11; row < floor - 7; row += 10) line(c, `M${left} ${row} l21 5`, '#c9e7db', 1.25)
  line(c, `M${left+5} ${y+6} V${floor} M${right} ${y+6} V${floor}`, '#a5c4c5', 1.2)
  c.restore()
  shape(c, `M${left-3} ${y+1} q0 -4 4 -4 h12 q5 0 5 5 v5 h-21 Z`, ['#fff2c5','#dfbfff','#e8ffd1'][venue], '#253752', 2)
  shape(c, `M${x-12} ${floor-15} q0 -6 6 -6 h15 q5 0 5 6 v16 h-26 Z`, '#293a55', '#1b243b', 2)
  line(c, `M${x-8} ${floor-15} v11`, '#92a8b6', 2)
}
