import { mix } from '../animation/Pose'
import { clamp } from '../physics/PhysicsConfig'
import { openingDuration, openingEase as smooth, venueShotDuration } from '../scenes/Opening'
import { athletes, paintAthlete } from './Athletes'
import { ellipse, gradient, line, shape, surface } from './Brush'
import { paintCourtBackground, paintCourtDetails } from './Courts'
import { paintCrowdCheer } from './Crowd'

const palettes = [
  ['#231830', '#ff9b6a', '#78e3cc'], ['#15112b', '#c59bff', '#64c4e8'], ['#0d282d', '#a7ecd3', '#9fd9ff'],
] as const

function gull(c: CanvasRenderingContext2D, x: number, y: number, size: number, flight: number) {
  const wing = Math.sin(flight) * 17
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  shape(c, `M-6 2 Q-32 ${-15 + wing} -59 ${-4 + wing} Q-31 ${-1 + wing} -14 10 L0 10 Z`, '#444361')
  shape(c, `M-13 2 Q13 ${-27 - wing} 61 ${-16 - wing} Q34 ${-8 - wing} 20 ${6 - wing * .27} Q6 14 -10 10 Z`, '#fff0d8', '#504966', 1.8)
  shape(c, `M34 ${-13 - wing * .73} Q47 ${-19 - wing} 61 ${-16 - wing} L46 ${-11 - wing * .62} Z`, '#58516b')
  shape(c, 'M-24 4 Q-9 4 -2 0 Q4 -9 15 -6 Q22 -2 20 2 L28 4 L20 8 Q4 20 -20 11 L-29 14 Z', '#fff8e4', '#504966', 1.8)
  ellipse(c, 17, -.5, 1.6, 1.6, '#332b48')
  line(c, 'M22 5 L30 4', '#f7b965', 3)
  c.restore()
}

function driftWind(c: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 12; i++) {
    const x = (i * 167 + t * (70 + i * 1.8)) % 1540 - 150
    const y = 119 + (i * 43) % 285 + Math.sin(t * 2.8 + i) * 12
    const span = 65 + i % 4 * 24
    line(c, `M${x} ${y} q${span * .32} -22 ${span * .63} -10 t${span * .37} 2`, i % 3 ? '#edfff5a5' : '#c6fff66b', i % 3 ? 2 : 3.5)
    if (i % 2 === 0) {
      c.save(); c.translate(x + span * .6, y + 15); c.rotate(t * 6 + i)
      shape(c, 'M-7 0 Q-1 -7 8 -2 Q7 5 -7 0 Z', i % 3 ? '#7ac4a8' : '#ffeeaf')
      c.restore()
    }
  }
}

export class OpeningScene {
  private readonly backdrop = surface(1280, 720)
  private arena = -1

  draw(c: CanvasRenderingContext2D, arena: number, roster: [number, number], elapsed: number, reduced: boolean) {
    if (this.arena !== arena) {
      paintCourtBackground(this.backdrop.ctx, arena)
      this.arena = arena
    }
    if (elapsed < venueShotDuration) this.venue(c, arena, elapsed, reduced)
    else this.versus(c, arena, roster, elapsed - venueShotDuration, reduced)

    if (!reduced) {
      const [dark, accent] = palettes[arena]
      const shift = (elapsed - venueShotDuration) / .26
      if (Math.abs(shift) < 1) {
        const x = mix(-1830, 1530, smooth((shift + 1) / 2))
        shape(c, `M${x-122} 0 H${x+1740} l-190 720 h-1862 Z`, dark)
        shape(c, `M${x+1724} 0 h16 l-190 720 h-16 Z`, accent)
      }
      const fade = smooth((elapsed - openingDuration + .21) / .21)
      if (fade > 0) {
        c.fillStyle = dark
        c.globalAlpha = fade
        c.fillRect(0, 0, 1280, 720)
        c.globalAlpha = 1
      }
    }
  }

  private venue(c: CanvasRenderingContext2D, arena: number, elapsed: number, reduced: boolean) {
    const t = reduced ? .8 : elapsed
    const dive = smooth((t - 1.48) / .53)
    const zoom = arena === 0 ? mix(1.69, 1.18, dive) : arena === 1 ? mix(2.22, 1.86, t / 2.4) : mix(1.36, 1.22, t / 2.4)
    const offsetX = arena === 0 ? mix(-733, -151, dive) : arena === 1 ? mix(-700, -588, t / 2.4) : mix(-200, -239, t / 2.4)
    const offsetY = arena === 0 ? mix(-11, -134, dive) : arena === 1 ? -418 : mix(-45, -104, t / 2.4)
    c.save()
    c.translate(clamp(offsetX, 1280 * (1 - zoom), 0), clamp(offsetY, 720 * (1 - zoom), 0))
    c.scale(zoom, zoom)
    c.drawImage(this.backdrop.canvas, 0, 0)
    paintCourtDetails(c, arena, t)
    if (arena === 0) {
      gull(c, 827 + t * 83, 167 - t * 9 + Math.sin(t * 3) * 8, .83, t * 7.2)
      gull(c, 690 + t * 85, 221 - t * 13 + Math.sin(t * 3 + .8) * 11, 1.42, t * 6.7 + .4)
      gull(c, 841 + t * 107, 256 - t * 12, .56, t * 9.1 + 3)
      if (!reduced && dive > 0 && dive < 1) {
        c.globalAlpha = Math.sin(dive * Math.PI) * .56
        for (const x of [280, 311, 490, 907, 982, 1145]) line(c, `M${x} 310 l-15 108`, '#fef2e1', 2.7)
        c.globalAlpha = 1
      }
    } else if (arena === 1) {
      paintCrowdCheer(c, t, .94, true)
    } else {
      driftWind(c, t)
    }
    c.restore()
    c.fillStyle = gradient(c, 40, 720, ['#0b112542', '#0b112500', '#0b112506', '#0b1125d9'])
    c.fillRect(0, 0, 1280, 720)
  }

  private versus(c: CanvasRenderingContext2D, arena: number, roster: [number, number], t: number, reduced: boolean) {
    const [dark, accent, cool] = palettes[arena]
    c.drawImage(this.backdrop.canvas, 0, 0)
    c.fillStyle = gradient(c, 0, 720, [dark, dark + 'bd', '#0a1021'])
    c.fillRect(0, 0, 1280, 720)
    const entry = reduced ? 1 : smooth(t / .42)
    const settle = reduced ? 0 : Math.sin(t * 4) * (1 - Math.min(t / 1.6, 1))
    c.globalAlpha = .22
    shape(c, 'M-85 720 L234 0 H764 L513 720 Z', gradient(c, 0, 720, [accent, dark]))
    shape(c, 'M768 0 H1380 L1044 720 H517 Z', gradient(c, 0, 720, [cool, dark]))
    c.globalAlpha = .64
    line(c, 'M454 720 L778 0 M465 720 L789 0', accent, 2)
    line(c, 'M542 720 L864 0', cool, 2.3)
    c.globalAlpha = 1
    for (const [side, x] of [[0, 308], [1, 958]] as const) {
      const athlete = roster[side]
      const face = side === 0 ? 1 : -1
      const color = athletes[athlete].color
      const light = c.createRadialGradient(x, 350, 8, x, 350, 320)
      light.addColorStop(0, color + '67')
      light.addColorStop(1, color + '00')
      ellipse(c, x, 350, 320, 320, light)
      for (let i = 0; i < 5; i++) {
        const start = x - face * (133 + i * 30)
        line(c, `M${start} ${548 - i * 31} l${face * (45 + i * 7)} -18`, color + '86', 2.5)
      }
      paintAthlete(c, athlete, {
        x: x - face * (1 - entry) * 240, y: 565 + (1 - entry) * 54 + settle * 9,
        face, stretch: 1, squash: 1, tilt: -.16 + entry * .13, stride: 4, arm: -1.18 + entry * .31,
        airborne: false, charge: .75, mood: 'focus', look: 1, size: mix(3.3, 4.65, entry),
      })
    }
    c.fillStyle = gradient(c, 512, 720, ['#0a102100', '#0a1021f0'])
    c.fillRect(0, 512, 1280, 208)
  }
}
