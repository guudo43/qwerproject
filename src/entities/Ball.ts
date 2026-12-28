import { physics, type Side } from '../physics/PhysicsConfig'
export type Hit = 'receive' | 'smash' | 'perfect' | 'feint' | 'dive' | 'serve'
export class Ball {
  px: number
  py: number
  vx = 0
  vy = 0
  ax = 0
  get ay() { return physics.ballGravity }
  get radius() { return physics.radius }
  angle = 0
  previousAngle = 0
  spin = 0
  last: Side | null = null
  kind: Hit = 'serve'
  strength = 0
  contact = [false, false]
  constructor(public x: number, public y: number) {
    this.px = x
    this.py = y
  }
}
