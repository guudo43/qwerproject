import { Ball, type Hit } from '../entities/Ball'
import { Player } from '../entities/Player'
import { net } from '../entities/Net'
import { attackZone, strike } from '../gameplay/Attack'
import { advanceBall, boundSpeed, circleRect, substeps } from './Collision'
import { clamp, FIELD, physics, type Command, type Side, sign } from './PhysicsConfig'

export type WorldEvent = { kind: Hit | 'jump' | 'land' | 'net' | 'floor' | 'dash'; x: number; y: number; side?: Side; dx?: number; dy?: number }
export const playerBox = (p: Player, x = p.x, y = p.y) => {
  const diving = p.dive > physics.diveRecovery
  const w = physics.playerWidth * (diving ? physics.diveWidth : .5)
  return { left: x - w, right: x + w, top: y - physics.playerHeight * (diving ? physics.diveHeight : 1), bottom: y }
}
const approach = (a: number, b: number, amount: number) => a + clamp(b - a, -amount, amount)

export class World {
  players = [new Player(0), new Player(1)] as const
  ball = new Ball(310, 400)
  events: WorldEvent[] = []
  floor: Side | null = null
  solo = false

  reset(side: Side) {
    this.players = [new Player(0), new Player(1)]
    this.ball = new Ball(this.players[side].x, 409)
    this.floor = null
    this.events.length = 0
  }
  launch(x: number, y: number, vx: number, vy: number) {
    this.ball = new Ball(x, y)
    this.ball.vx = vx
    this.ball.vy = vy
    this.floor = null
  }
  private hit(kind: Hit, side: Side) {
    const b = this.ball
    boundSpeed(b)
    b.kind = kind
    b.last = side
    b.strength = Math.hypot(b.vx, b.vy) / physics.maxBallSpeed
    b.spin = b.vx / (kind === 'perfect' ? 34 : 49)
    this.events.push({ kind, side, x: b.x, y: b.y, dx: b.vx, dy: b.vy })
  }
  private move(p: Player, c: Command, dt: number) {
    p.px = p.x
    p.py = p.y
    p.pose = Math.max(0, p.pose - dt)
    const swingEnd = physics.windup + physics.active + physics.recovery
    if (p.swing >= 0) p.swing = p.swing + dt < swingEnd ? p.swing + dt : -1
    p.dive = Math.max(0, p.dive - dt)
    if (c.jump) p.jumpBuffer = physics.jumpBuffer
    if (c.attack) p.attackBuffer = physics.attackBuffer
    if (p.jumpBuffer > 0 && p.grounded && !p.dive) {
      p.grounded = false
      p.vy = -physics.jumpSpeed
      p.jumpBuffer = 0
      p.action = 'jump'
      p.pose = .09
      this.events.push({ kind: 'jump', x: p.x, y: p.y, side: p.side })
    }
    if (p.attackBuffer > 0 && p.swing < 0 && p.dive === 0) {
      if (!p.grounded) {
        p.swing = 0
        p.struck = false
        p.attackBuffer = 0
      } else if (c.move) {
        p.dive = physics.diveTime + physics.diveRecovery
        p.diveDirection = c.move
        p.attackBuffer = 0
        this.events.push({ kind: 'dash', x: p.x, y: p.y, side: p.side })
      }
    }
    p.jumpBuffer -= dt
    p.attackBuffer -= dt
    if (c.move && c.move !== p.facing && !p.dive) {
      p.facing = c.move
      if (p.pose === 0) { p.pose = .075; p.action = 'turn' }
    }
    if (p.dive > physics.diveRecovery) p.vx = p.diveDirection * physics.diveSpeed
    else p.vx = approach(p.vx, c.move * physics.moveSpeed * (p.dive ? 0 : 1), dt *
      (p.grounded ? c.move && !p.dive ? physics.groundAccel : physics.groundBrake : physics.airAccel))
    const proposedX = p.x + p.vx * dt
    const half = physics.playerWidth * (p.dive > physics.diveRecovery ? physics.diveWidth : .5)
    p.x = p.side === 0 ? clamp(proposedX, FIELD.wall + half, net.left - half) : clamp(proposedX, net.right + half, FIELD.width - FIELD.wall - half)
    if (p.x !== proposedX) p.vx = 0
    if (!p.grounded) {
      p.vy += physics.playerGravity * dt
      p.y += p.vy * dt
      if (p.y >= FIELD.floor) {
        p.y = FIELD.floor
        p.grounded = true
        p.vy = 0
        p.swing = -1
        p.pose = .13
        p.action = 'land'
        this.events.push({ kind: 'land', x: p.x, y: p.y, side: p.side })
      }
    }
  }
  step(commands: readonly [Command, Command], dt = physics.step, live = true) {
    this.events.length = 0
    const b = this.ball
    b.px = b.x
    b.py = b.y
    b.previousAngle = b.angle
    for (const p of this.players) this.move(p, commands[p.side], dt)
    if (!live || this.floor !== null) return
    const count = substeps(dt)
    for (let i = 1; i <= count; i++) {
      advanceBall(b, dt / count, () => this.events.push({ kind: 'net', x: b.x, y: b.y }))
      for (const p of this.players) {
        if (this.solo && p.side === 1) continue
        const box = playerBox(p, p.px + (p.x - p.px) * i / count, p.py + (p.y - p.py) * i / count)
        const contact = circleRect(b.x, b.y, b.radius + physics.contactSlop, box)
        if (b.contact[p.side] && !contact && (!p.struck || !attackZone(p, b).inside)) b.contact[p.side] = false
        if (!b.contact[p.side]) {
          const attack = strike(p, b, commands[p.side])
          if (attack) {
            b.contact[p.side] = true
            this.hit(attack, p.side)
          } else if (contact) {
            const { nx, ny, depth } = contact
            b.x += nx * Math.max(0, depth - .65)
            b.y += ny * Math.max(0, depth - .65)
            if ((b.vx - p.vx) * nx + (b.vy - p.vy) * ny < 0) {
              const dive = p.dive > physics.diveRecovery
              b.contact[p.side] = true
              b.vx = clamp(nx * physics.receiveSpeedX + p.vx * .48 + sign(p.side) * physics.receiveBias, -640, 640)
              b.vy = -clamp(physics.receiveSpeedY + Math.max(0, -ny) * physics.receiveLift + Math.max(0, -p.vy) * .2, physics.receiveSpeedY, 645)
              p.pose = .18
              p.action = 'receive'
              this.hit(dive ? 'dive' : 'receive', p.side)
            }
          }
        } else if (contact) {
          b.x += contact.nx * Math.max(0, contact.depth - .55)
          b.y += contact.ny * Math.max(0, contact.depth - .55)
        }
      }
      b.angle += b.spin * dt / count
      b.spin += (b.vx / 61 - b.spin) * dt * .8
      if (b.y >= FIELD.floor - b.radius) {
        this.floor = b.x < FIELD.center ? 0 : 1
        b.y = FIELD.floor - b.radius
        this.events.push({ kind: 'floor', x: b.x, y: FIELD.floor, side: this.floor })
        break
      }
    }
  }
}
