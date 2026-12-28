import { FIELD, type Side, sign } from '../physics/PhysicsConfig'
export class Player {
  x: number
  y = FIELD.floor as number
  px: number
  py = this.y
  vx = 0
  vy = 0
  grounded = true
  jumpBuffer = 0
  attackBuffer = 0
  dive = 0
  diveDirection = 0
  swing = -1
  struck = false
  facing: number
  pose = 0
  action: 'land' | 'receive' | 'hit' | 'jump' | 'turn' = 'land'
  constructor(readonly side: Side) {
    this.x = this.px = FIELD.center - sign(side) * 330
    this.facing = sign(side)
  }
}
