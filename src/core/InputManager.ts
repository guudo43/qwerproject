import { type Command, type Move, type Side } from '../physics/PhysicsConfig'
import { type Action, type Keymap } from './Settings'
export class InputManager {
  private readonly keys = new Set<string>()
  private readonly taps = new Set<string>()
  private readonly pointers = new Map<number, Action>()
  private readonly touchTaps = new Set<Action>()
  constructor(private keymap: () => [Keymap, Keymap], private active: () => boolean, private onPause: () => void,
    private onBlur: () => void, private onBind: (event: KeyboardEvent) => boolean) {
    window.addEventListener('keydown', event => {
      if (this.onBind(event)) return
      if (!this.active()) return
      if (event.code === 'Escape' && !event.repeat) { event.preventDefault(); this.onPause(); return }
      const target = event.target
      if (target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement ||
          (target instanceof HTMLInputElement && target.type !== 'checkbox')) return
      if (target instanceof HTMLInputElement && target.type === 'checkbox' && event.code === 'Space') return
      if (this.keymap().some(map => Object.values(map).includes(event.code))) {
        event.preventDefault()
        if (!event.repeat && !this.keys.has(event.code)) this.taps.add(event.code)
        this.keys.add(event.code)
      }
    })
    window.addEventListener('keyup', event => this.keys.delete(event.code))
    const blur = () => { this.clear(); this.onBlur() }
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', () => { if (document.hidden) blur() })
    window.addEventListener('pointerup', event => this.endPointer(event.pointerId))
    window.addEventListener('pointercancel', event => this.endPointer(event.pointerId))
  }
  clear() {
    this.keys.clear()
    this.taps.clear()
    this.pointers.clear()
    this.touchTaps.clear()
    document.querySelectorAll('.touch-controls .pressed').forEach(button => button.classList.remove('pressed'))
  }
  startPointer(id: number, action: Action) {
    if (![...this.pointers.values()].includes(action)) this.touchTaps.add(action)
    this.pointers.set(id, action)
  }
  endPointer(id: number) {
    const action = this.pointers.get(id)
    this.pointers.delete(id)
    if (action && ![...this.pointers.values()].includes(action)) {
      document.querySelector(`[data-touch="${action}"]`)?.classList.remove('pressed')
    }
  }
  command(side: Side): Command {
    const map = this.keymap()[side]
    const down = (action: Action) => this.keys.has(map[action]) || (side === 0 && [...this.pointers.values()].includes(action))
    const press = (action: Action) => {
      const key = this.taps.delete(map[action])
      return (side === 0 && this.touchTaps.delete(action)) || key
    }
    return { move: (Number(down('right')) - Number(down('left'))) as Move, jump: press('jump'), attack: press('attack'), low: down('low') }
  }
}
