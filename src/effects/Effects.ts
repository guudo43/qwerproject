import { type MatchEvent } from '../gameplay/Match'
import { FIELD } from '../physics/PhysicsConfig'
import { ellipse } from '../rendering/Brush'

interface Particle { x: number; y: number; vx: number; vy: number; life: number; total: number; size: number; color: string; square: boolean }
interface Ring { x: number; y: number; age: number; life: number; radius: number; color: string; floor: boolean }
export class Effects {
  private readonly particles: Particle[] = Array.from({ length: 160 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, total: 0, size: 0, color: '', square: false }))
  private readonly rings: Ring[] = Array.from({ length: 12 }, () => ({ x: 0, y: 0, age: 0, life: 0, radius: 0, color: '', floor: false }))
  private cursor = 0
  private ringCursor = 0
  net = 0
  shake = 0
  flash = 0
  freeze = 0
  impact = 0
  title = 0
  streak = 0
  rallyText = 0
  rallyCount = 0
  private fx = 0
  private fy = 0
  private fa = 0
  private eventX = 0
  private eventY = 0
  reset() {
    this.net = this.shake = this.flash = this.freeze = this.impact = this.title = this.streak = this.rallyText = 0
    for (const p of this.particles) p.life = 0
    for (const r of this.rings) r.life = 0
  }
  burst(x: number, y: number, count: number, color: string, spread: number, heading: number | null = null, square = false) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor++ % this.particles.length]
      const angle = heading === null ? Math.random() * Math.PI * 2 : heading + (Math.random() - .5) * 1.5
      const speed = spread * (.3 + Math.random() * .7)
      p.x = x; p.y = y; p.vx = Math.cos(angle) * speed; p.vy = Math.sin(angle) * speed
      p.life = p.total = square ? 1.8 + Math.random() : .15 + Math.random() * .37
      p.size = square ? 4 + Math.random() * 7 : 1.5 + Math.random() * 5
      p.color = color; p.square = square
    }
  }
  ring(x: number, y: number, radius: number, life: number, color: string, floor = false) {
    Object.assign(this.rings[this.ringCursor++ % this.rings.length], { x, y, age: 0, life, radius, color, floor })
  }
  onEvent(e: MatchEvent, intensity: number, angle: number, allowMotion: boolean) {
    const { kind, x, y, dx, dy } = 'dx' in e ? e : { ...e, dx: 0, dy: 0 }
    const full = intensity === 2
    const perfect = kind === 'perfect'
    const smash = perfect || kind === 'smash'
    if (smash) {
      this.shake = perfect ? .32 : .19
      this.streak = perfect ? .47 : .28
      this.impact = .15
      if (perfect) {
        this.title = .78; this.flash = .17
        this.eventX = x; this.eventY = y
        if (allowMotion) { this.freeze = .043; this.fx = x; this.fy = y; this.fa = angle }
      }
      if (intensity) {
        this.ring(x, y, perfect ? 106 : 65, perfect ? .43 : .25, perfect ? '#fff5a5' : '#86f8ed')
        this.burst(x, y, full ? perfect ? 28 : 18 : 10, perfect ? '#ffe68c' : '#7ffff2', 350, Math.atan2(dy ?? 0, dx ?? 1))
      }
    } else if (kind === 'serve') {
      this.impact = .075
      if (intensity && allowMotion) this.ring(x, y, 27, .14, '#fff3c6')
    } else if (kind === 'receive' || kind === 'dive' || kind === 'feint') {
      this.impact = .105
      if (intensity) {
        this.ring(x, y, kind === 'dive' ? 45 : 37, .2, '#e8ffdf')
        this.burst(x, y, full ? 9 : 4, '#affbea', 115)
      }
    } else if (kind === 'net') {
      this.net = .29
      if (intensity) this.burst(x, y, 5, '#ffe7b9', 95)
    } else if (kind === 'land' || kind === 'dash') {
      if (intensity) this.burst(x, y - 5, kind === 'dash' ? 12 : 7, '#ffe5b5', 125, -Math.PI / 2)
    } else if (kind === 'point') {
      if (intensity && allowMotion) {
        this.ring(x, y, full ? 116 : 88, .56, '#e1ebff', true)
        this.burst(x, y - 4, full ? 16 : 8, '#dce9ff', 140, -Math.PI / 2)
      }
    } else if (kind === 'floor') {
      if (intensity) {
        this.ring(x, y, 78, .36, '#ffe6a7', true)
        this.burst(x, y - 4, 14, '#ffe6a7', 102, -Math.PI / 2)
      }
    } else if (kind === 'end' && intensity) {
      for (const color of ['#ffbf69', '#8bffdc', '#ff909d', '#c8b5ff']) this.burst(FIELD.center, 199, full ? 29 : 14, color, 335, -Math.PI / 2, true)
    }
  }
  ball(x: number, y: number, a: number) {
    return this.freeze > 0 ? { x: this.fx, y: this.fy, a: this.fa } : { x, y, a }
  }
  update(dt: number) {
    this.net = Math.max(0, this.net - dt)
    this.shake = Math.max(0, this.shake - dt)
    this.flash = Math.max(0, this.flash - dt)
    this.freeze = Math.max(0, this.freeze - dt)
    this.impact = Math.max(0, this.impact - dt)
    this.title = Math.max(0, this.title - dt)
    this.streak = Math.max(0, this.streak - dt)
    this.rallyText = Math.max(0, this.rallyText - dt)
    for (const p of this.particles) {
      if (p.life <= 0) continue
      p.life -= dt
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.square ? 140 : 290) * dt
      if (p.x < -20 || p.x > 1300 || p.y > 740) p.life = 0
    }
    for (const r of this.rings) if (r.age < r.life) r.age += dt
  }
  paint(c: CanvasRenderingContext2D) {
    c.save()
    for (const r of this.rings) {
      if (r.age >= r.life) continue
      const t = r.age / r.life
      c.globalAlpha = (1 - t) * .95
      c.strokeStyle = r.color; c.lineWidth = 4 * (1 - t) + .8
      c.beginPath()
      const spread = r.radius * (r.floor ? t * (2 - t) : t)
      c.ellipse(r.x, r.y, 9 + spread, r.floor ? 3 + spread * .18 : 9 + spread, 0, 0, Math.PI * 2)
      c.stroke()
    }
    for (const p of this.particles) {
      if (p.life <= 0) continue
      c.globalAlpha = Math.min(1, p.life / p.total * 1.6)
      if (!p.square) ellipse(c, p.x, p.y, p.size, p.size * .58, p.color)
      else {
        c.fillStyle = p.color; c.save(); c.translate(p.x, p.y); c.rotate(p.life * p.size); c.fillRect(-p.size / 2, -3, p.size, 6); c.restore()
      }
    }
    if (this.flash > 0) {
      c.globalAlpha = this.flash * 3.6
      ellipse(c, this.eventX, this.eventY, 31, 31, '#fff3c2')
    }
    if (this.title > 0) {
      c.globalAlpha = Math.min(1, this.title * 5)
      c.font = 'italic 900 53px "Barlow Condensed", sans-serif'
      c.textAlign = 'center'
      c.lineWidth = 6; c.strokeStyle = '#192539'; c.fillStyle = '#fff1a8'
      const x = Math.min(1140, Math.max(140, this.eventX)), y = Math.max(135, this.eventY - 60 - (.78 - this.title) * 32)
      c.strokeText('PERFECT', x, y); c.fillText('PERFECT', x, y)
    }
    if (this.rallyText > 0) {
      c.globalAlpha = Math.min(1, this.rallyText * 3.5)
      c.font = 'italic 800 25px "Barlow Condensed", sans-serif'
      c.textAlign = 'center'; c.fillStyle = '#e6ffed'
      c.fillText(`RALLY ×${this.rallyCount}`, 640, 120)
    }
    c.restore()
  }
}
