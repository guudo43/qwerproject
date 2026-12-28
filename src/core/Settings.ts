import { type Target } from '../gameplay/Rules'
export const actions = ['left', 'right', 'jump', 'attack', 'low'] as const
export type Action = typeof actions[number]
export type Keymap = Record<Action, string>
export type PlayerNames = [string, string]
export const PLAYER_NAME_LIMIT = 24
export const playerNameInput = (value: unknown) => typeof value === 'string' ? value.slice(0, PLAYER_NAME_LIMIT).replace(/[\uD800-\uDBFF]$/, '') : ''
export interface Settings {
  language: 'en' | 'ko'
  volume: number
  sfx: number
  mute: boolean
  shake: number
  graphics: number
  particles: number
  keys: [Keymap, Keymap]
  playerNames: PlayerNames
  target: Target
  sets: boolean
  vibration: boolean
  touchSize: number
  touchOpacity: number
}
export function defaults(): Settings {
  return {
    language: typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('ko') ? 'ko' : 'en',
    volume: .65, sfx: .8, mute: false, shake: 2, graphics: 2, particles: 2, target: 7,
    sets: false, vibration: false, touchSize: 1, touchOpacity: .8,
    playerNames: ['', ''],
    keys: [
      { left: 'KeyA', right: 'KeyD', jump: 'KeyW', attack: 'KeyF', low: 'KeyS' },
      { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', attack: 'ControlRight', low: 'ArrowDown' },
    ],
  }
}
export function validKey(code: string) {
  return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Left|Right|Up|Down)|(?:Shift|Control)(?:Left|Right)|Space|Enter|Backspace|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal|Backquote)$/.test(code)
}
export const SETTINGS_KEY = 'rally-rush.settings.v1'
export function loadSettings(): Settings {
  const result = defaults()
  try {
    const data = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    if (!data || typeof data !== 'object') return result
    for (const k of ['mute', 'sets', 'vibration'] as const) if (typeof data[k] === 'boolean') result[k] = data[k]
    for (const k of ['volume', 'sfx', 'shake', 'graphics', 'particles', 'touchSize', 'touchOpacity'] as const) {
      const value: unknown = data[k]
      if (typeof value !== 'number' || !Number.isFinite(value)) continue
      if (k === 'touchSize' && value >= .75 && value <= 1.35) result[k] = value
      else if (k === 'touchOpacity' && value >= .25 && value <= 1) result[k] = value
      else if ((k === 'volume' || k === 'sfx') && value >= 0 && value <= 1) result[k] = value
      else if ((k === 'shake' || k === 'graphics' || k === 'particles') && [0, 1, 2].includes(value)) result[k] = value
    }
    if ([5, 7, 11, 15].includes(data.target)) result.target = data.target
    if (['en', 'ko'].includes(data.language)) result.language = data.language
    if (Array.isArray(data.playerNames)) {
      result.playerNames = [playerNameInput(data.playerNames[0]), playerNameInput(data.playerNames[1])]
    }
    if (Array.isArray(data.keys) && data.keys.length === 2) {
      const codes: unknown[] = data.keys.flatMap((map: Keymap | null) => actions.map(action => map?.[action]))
      if (codes.every(code => typeof code === 'string' && validKey(code)) && new Set(codes).size === 10) {
        result.keys = [0, 1].map(side => Object.fromEntries(actions.map(action => [action, data.keys[side][action]]))) as [Keymap, Keymap]
      }
    }
  } catch { /* Unavailable storage and malformed settings use the defaults. */ }
  return result
}
export function saveSettings(settings: Settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch { /* Gameplay remains available. */ }
}
export const keyName = (key: string) => key.replace(/^Key|^Digit/, '').replace('ArrowLeft', '←').replace('ArrowRight', '→')
  .replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ControlRight', 'R Ctrl').replace('ControlLeft', 'L Ctrl')
  .replace('ShiftRight', 'R Shift').replace('ShiftLeft', 'L Shift')
