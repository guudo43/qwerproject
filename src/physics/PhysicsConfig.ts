export const FIELD = { width: 1280, height: 720, floor: 560, center: 640, wall: 58, ceiling: 94, netTop: 415, netWidth: 14 } as const
export const physics = {
  step: 1 / 120, playerWidth: 72, playerHeight: 76, moveSpeed: 400, groundAccel: 4200,
  groundBrake: 4800, airAccel: 2200, jumpSpeed: 680, playerGravity: 1550,
  radius: 22, ballGravity: 900, maxBallSpeed: 1500, wallBounce: .8, netBounce: .55,
  jumpBuffer: .08, attackBuffer: .07, windup: .025, active: .11, recovery: .18,
  diveSpeed: 645, diveTime: .24, diveRecovery: .28, smashMin: 850, smashMax: 1400,
  attackReach: 83, attackBack: 37, attackAbove: 92, attackBelow: 30, attackHeight: .67,
  sweetTime: .026, sweetForward: 65, sweetUp: 64, sweetWidth: 23, sweetHeight: 31,
  feintClearance: 26, downClearance: 16, diveWidth: .71, diveHeight: .53, receiveSpeedX: 585, receiveSpeedY: 420,
  receiveLift: 147, receiveBias: 180, contactSlop: .75, separationSlop: .02,
  substepDistance: 7, serveDelay: 2.3, serveWindup: .35,
  serveY: 391, serveSpeed: 465, serveLift: 700, rallyLimit: 45, pointDelay: .9,
}
export type Side = 0 | 1
export type Move = -1 | 0 | 1
export interface Command { move: Move; jump: boolean; attack: boolean; low: boolean }
export const idle: Command = { move: 0, jump: false, attack: false, low: false }
export const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
export const sign = (side: Side) => side === 0 ? 1 : -1
