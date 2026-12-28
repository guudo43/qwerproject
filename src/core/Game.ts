import { GameLoop } from './GameLoop'
import { InputManager } from './InputManager'
import { AudioManager } from './AudioManager'
import { actions, defaults, loadSettings, saveSettings, playerNameInput, validKey, type Action, type Settings } from './Settings'
import { type Mode, type Screen } from './GameState'
import { AIController, aiProfiles, difficulty, type Difficulty } from '../gameplay/AIController'
import { Match, type MatchEvent } from '../gameplay/Match'
import { Practice, drills, type Drill, type Launch } from '../scenes/Practice'
import { openingDuration, venueShotDuration } from '../scenes/Opening'
import { clamp, physics, type Side } from '../physics/PhysicsConfig'
import { Renderer } from '../rendering/Renderer'
import { UI, type UIState } from '../ui/UI'

export class Game {
  readonly state: UIState = {
    screen: 'menu', mode: 'ai', settings: loadSettings(), characters: [0, 1], arena: 0, level: 'normal',
    drill: 'free', training: null, match: null, matchNames: ['', ''], returnScreen: 'menu',
  }
  private readonly ui: UI
  private readonly renderer: Renderer
  private readonly audio = new AudioManager(() => this.state.settings)
  private readonly input: InputManager
  private readonly demoPlayers = [new AIController('hard', 0, 4375), new AIController('master', 1, 23845)]
  private demo = new Match(7)
  private ai = new AIController(this.state.level)
  private binding?: { side: Side; action: Action }
  private resultEdit?: { screen: 'characters' | 'arenas'; roster: [number, number]; arena: number }
  private time = 0
  private menuIdle = 0
  private openingStartedAt = 0
  private openingHiddenAt = 0
  private debug = false
  private debugPanel?: HTMLElement
  private previousTouches = 0
  private pausedCanvasWidth = 0
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  constructor(root: HTMLElement) {
    this.ui = new UI(root, this.state)
    this.renderer = new Renderer(this.ui.canvas)
    this.input = new InputManager(
      () => this.state.settings.keys,
      () => this.state.screen === 'game' || this.state.screen === 'paused',
      () => this.pause(),
      () => { if (this.state.screen === 'game') this.navigate('paused') },
      event => this.rebind(event),
    )
    this.ui.layout()
    root.addEventListener('click', event => {
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]')
      if (!target) return
      this.audio.unlock()
      this.audio.play('click')
      this.action(target.dataset.do!)
    })
    root.addEventListener('pointerover', event => {
      const target = (event.target as HTMLElement).closest?.<HTMLElement>('.menu-button,.choice')
      if (target && (!event.relatedTarget || !target.contains(event.relatedTarget as Node))) this.audio.play('select')
    })
    root.addEventListener('input', event => this.edit(event.target))
    root.addEventListener('pointerdown', event => {
      this.audio.unlock()
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-touch]')
      if (!target || this.state.screen !== 'game') return
      event.preventDefault()
      if (event.pointerType !== 'mouse' || event.button === 0) {
        target.setPointerCapture(event.pointerId)
        target.classList.add('pressed')
        this.input.startPointer(event.pointerId, target.dataset.touch as Action)
      }
    })
    root.addEventListener('lostpointercapture', event => this.input.endPointer((event as PointerEvent).pointerId))
    document.addEventListener('visibilitychange', () => {
      if (this.state.screen !== 'opening') return
      const now = performance.now()
      if (document.hidden) {
        this.openingHiddenAt = now
        this.audio.stopOpening()
      } else if (this.openingHiddenAt) {
        this.openingStartedAt += now - this.openingHiddenAt
        this.openingHiddenAt = 0
        const elapsed = (now - this.openingStartedAt) / 1000
        if (elapsed < venueShotDuration) this.audio.beginOpening(this.state.arena, elapsed)
      }
    })
    window.addEventListener('keydown', event => {
      this.audio.unlock()
      if (event.code === 'Escape' && !event.defaultPrevented && !event.repeat) this.back()
      if (import.meta.env.DEV && event.code === 'F3' && !event.repeat) {
        event.preventDefault()
        this.debug = !this.debug
        this.debugUI()
      }
    })
    for (const type of ['pointermove','keydown'] as const) root.addEventListener(type, () => {
      this.menuIdle = 0
      this.ui.shell.dataset.attract = 'false'
    })
    new GameLoop(() => this.tick(), (alpha, dt, fps, ms) => this.draw(alpha, dt, fps, ms))
  }
  private navigate(screen: Screen) {
    if (this.state.screen === 'opening' && screen !== 'opening') this.audio.stopOpening()
    this.input.clear()
    this.binding = undefined
    this.state.screen = screen
    this.pausedCanvasWidth = 0
    this.menuIdle = 0
    this.ui.shell.dataset.attract = 'false'
    this.ui.layout()
    if (this.debugPanel) this.debugPanel.hidden = !this.debug || screen !== 'game'
  }
  private pause() {
    if (this.state.screen === 'game') this.navigate('paused')
    else if (this.state.screen === 'paused') this.navigate('game')
  }
  private back() {
    const { screen, mode, returnScreen } = this.state
    if (screen === 'opening') this.finishOpening()
    else if (screen === 'settings') this.navigate(returnScreen)
    else if (screen === this.resultEdit?.screen) {
      this.state.arena = this.resultEdit.arena
      this.state.characters = this.resultEdit.roster
      this.resultEdit = undefined
      this.navigate('result')
    } else if (screen === 'arenas') this.navigate('characters')
    else if (screen === 'characters') this.navigate(mode === 'ai' ? 'mode' : mode === 'practice' ? 'practice' : 'menu')
    else if (screen === 'game' || screen === 'paused') this.pause()
    else if (screen !== 'menu') this.navigate('menu')
  }
  private begin(showOpening: boolean) {
    const s = this.state
    s.matchNames = [...s.settings.playerNames]
    s.match = s.mode === 'practice' ? null : new Match(s.settings.target, s.settings.sets)
    s.training = s.mode === 'practice' ? new Practice(s.drill) : null
    this.ai = new AIController(s.level)
    this.previousTouches = 0
    this.resultEdit = undefined
    this.renderer.effects.reset()
    if (showOpening && s.match) {
      this.navigate('opening')
      this.openingStartedAt = performance.now()
      this.openingHiddenAt = 0
      this.audio.beginOpening(s.arena)
    } else {
      this.navigate('game')
      this.audio.play('start')
    }
  }
  private finishOpening() {
    if (this.state.screen === 'opening') this.navigate('game')
  }
  private async fullscreen() {
    const shell = this.ui.shell
    try {
      if (document.fullscreenElement && document.exitFullscreen) { await document.exitFullscreen(); return }
      if (shell.requestFullscreen) { await shell.requestFullscreen(); return }
      const webkit = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
      const element = shell as HTMLElement & { webkitRequestFullscreen?: () => void }
      if (webkit.webkitFullscreenElement && webkit.webkitExitFullscreen) { webkit.webkitExitFullscreen(); return }
      if (element.webkitRequestFullscreen) { element.webkitRequestFullscreen(); return }
    } catch { /* Safari and embedded browsers may deny full-screen. */ }
    shell.classList.toggle('fullscreen-fallback')
  }
  private action(value: string) {
    const [task, arg, sub] = value.split(':')
    const s = this.state
    switch (task) {
      case 'menu':
        this.resultEdit = undefined
        this.navigate('menu')
        break
      case 'back': this.back(); break
      case 'ai': case 'local': case 'practice':
        s.mode = task as Mode
        this.resultEdit = undefined
        this.navigate(task === 'ai' ? 'mode' : task === 'practice' ? 'practice' : 'characters')
        break
      case 'settings': s.returnScreen = s.screen; this.navigate('settings'); break
      case 'characters': this.navigate('characters'); break
      case 'arenas': this.navigate('arenas'); break
      case 'result-characters': case 'result-arenas': {
        const screen = task === 'result-characters' ? 'characters' : 'arenas'
        this.resultEdit = { screen, roster: [...s.characters], arena: s.arena }
        this.navigate(screen)
        break
      }
      case 'level':
        if (difficulty.includes(arg as Difficulty)) s.level = arg as Difficulty
        this.redrawAndFocus(value)
        break
      case 'drill':
        if (drills.includes(arg as Drill)) s.drill = arg as Drill
        this.redrawAndFocus(value)
        break
      case 'athlete':
        if (arg === '0' || (arg === '1' && s.mode !== 'practice')) {
          s.characters[arg === '1' ? 1 : 0] = clamp(Number(sub), 0, 3)
          this.redrawAndFocus(value)
        }
        break
      case 'arena': s.arena = clamp(Number(arg), 0, 2); this.redrawAndFocus(value); break
      case 'start': this.begin(true); break
      case 'rematch': this.begin(false); break
      case 'skip-opening': this.finishOpening(); break
      case 'pause': this.pause(); break
      case 'resume': this.navigate('game'); break
      case 'mute':
        s.settings.mute = !s.settings.mute
        this.persist()
        if (s.screen === 'settings') this.redrawAndFocus(value)
        else this.ui.utility()
        break
      case 'language':
        s.settings.language = s.settings.language === 'en' ? 'ko' : 'en'
        this.input.clear()
        this.persist()
        this.redrawAndFocus(value)
        break
      case 'fullscreen': void this.fullscreen(); break
      case 'defaults': s.settings = defaults(); this.binding = undefined; this.persist(); this.redrawAndFocus(value); break
      case 'bind':
        if (!actions.includes(sub as Action)) break
        this.binding = { side: arg === '1' ? 1 : 0, action: sub as Action }
        this.ui.status(this.ui.l('Press a key. Esc cancels.', '키를 누르세요. Esc로 취소합니다.'))
        break
      case 'launch':
        s.training?.fire()
        this.renderer.effects.reset()
        break
    }
  }
  private redrawAndFocus(value: string) {
    const panel = this.ui.root.querySelector('.panel')
    const y = panel?.scrollTop ?? 0
    this.ui.layout()
    if (panel) panel.scrollTop = y
    Array.from(this.ui.root.querySelectorAll<HTMLButtonElement>('[data-do]')).find(b => b.dataset.do === value)?.focus({ preventScroll: true })
  }
  private persist() { saveSettings(this.state.settings); this.audio.sync() }
  private rebind(event: KeyboardEvent) {
    if (!this.binding) return false
    event.preventDefault()
    const { side, action } = this.binding
    if (event.code === 'Escape') {
      this.binding = undefined
      this.ui.status(this.ui.l('Key change canceled.', '키 변경을 취소했습니다.'))
    } else if (event.repeat || !validKey(event.code)) {
      this.ui.status(this.ui.l('Choose a supported gameplay key.', '지원하는 조작 키를 선택하세요.'))
    } else if (this.state.settings.keys.some((map, i) => actions.some(a => (i !== side || a !== action) && map[a] === event.code))) {
      this.ui.status(this.ui.l('That key is already assigned.', '이미 사용 중인 키입니다.'))
    } else {
      this.state.settings.keys[side][action] = event.code
      this.binding = undefined
      this.persist()
      this.redrawAndFocus(`bind:${side}:${action}`)
      this.ui.status(this.ui.l('Key saved.', '키를 저장했습니다.'))
    }
    return true
  }
  private edit(target: EventTarget | null) {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    const settings = this.state.settings
    const nameSlot = target.dataset.playerName
    if (this.state.screen === 'arenas' && (nameSlot === '0' || nameSlot === '1')) {
      settings.playerNames[nameSlot === '0' ? 0 : 1] = playerNameInput(target.value)
      saveSettings(settings)
      return
    }
    const value = Number(target.value)
    const setting = target.dataset.setting as keyof Settings | undefined
    if (setting) {
      switch (setting) {
        case 'language':
          settings.language = target.value === 'ko' ? 'ko' : 'en'; this.ui.layout(); break
        case 'mute': case 'sets': case 'vibration':
          if (target instanceof HTMLInputElement) settings[setting] = target.checked
          if (setting === 'mute') this.ui.utility()
          break
        case 'target': if (value === 5 || value === 7 || value === 11 || value === 15) settings.target = value; break
        case 'volume': case 'sfx': case 'graphics': case 'particles': case 'shake': case 'touchOpacity': case 'touchSize':
          if (Number.isFinite(value)) settings[setting] = value
          if (target.nextElementSibling instanceof HTMLOutputElement) target.nextElementSibling.value = Math.round(value * 100) + '%'
          break
      }
      this.persist()
    }
    const training = this.state.training
    if (training && target instanceof HTMLInputElement) {
      if (target.dataset.practice === 'path') training.path = target.checked
      if (target.dataset.practice === 'tutorial') training.setTutorial(target.checked)
      const launch = target.dataset.launch as keyof Launch | undefined
      if (launch && target.value !== '' && Number.isFinite(value)) training.launch[launch] = clamp(value, Number(target.min), Number(target.max))
    }
  }
  private react(event: MatchEvent) {
    // A match floor contact is followed by a point event for the same impact.
    if (event.kind === 'floor' && this.state.match) return
    const { settings } = this.state
    this.renderer.effects.onEvent(event, settings.particles, this.state.match?.world.ball.angle ?? this.state.training?.world.ball.angle ?? 0, !this.reduced.matches)
    const sound = event.kind === 'end' ? event.side === 0 || this.state.mode === 'local' ? 'win' : 'lose' : event.kind
    this.audio.play(sound)
    if ((event.kind === 'point' || event.kind === 'perfect') && settings.vibration && navigator.vibrate) navigator.vibrate(event.kind === 'perfect' ? 28 : 17)
  }
  tick() {
    const { screen, match, training, mode } = this.state
    if (screen === 'menu' && this.menuIdle > 19 && !this.reduced.matches) {
      this.demo.step([this.demoPlayers[0].command(this.demo), this.demoPlayers[1].command(this.demo)])
      if (this.demo.phase === 'finished') this.demo = new Match(7)
      return
    }
    if (screen !== 'game') return
    const first = this.input.command(0)
    if (training) {
      for (const event of training.step(first)) this.react(event)
    } else if (match) {
      match.step([first, mode === 'local' ? this.input.command(1) : this.ai.command(match)])
      for (const event of match.events) this.react(event)
      if (match.touches !== this.previousTouches && match.touches >= 8 && match.touches % 4 === 0) {
        this.renderer.effects.rallyCount = match.touches
        this.renderer.effects.rallyText = 1
      }
      this.previousTouches = match.touches
      if (match.phase === 'finished') {
        this.state.settings.playerNames = ['', '']
        saveSettings(this.state.settings)
        this.navigate('result')
      }
    }
  }
  private draw(alpha: number, dt: number, fps: number, ms: number) {
    const { match, training, characters, arena, settings } = this.state
    let screen = this.state.screen
    this.time += dt
    if (screen === 'opening') {
      const elapsed = (performance.now() - this.openingStartedAt) / 1000
      if (elapsed >= openingDuration) {
        this.finishOpening()
        screen = 'game'
      } else {
        this.renderer.drawOpening(arena, characters, elapsed, settings.graphics, this.reduced.matches)
        this.ui.paintOpening(elapsed, this.reduced.matches)
        return
      }
    }
    if (screen === 'menu') {
      this.menuIdle += dt
      if (this.menuIdle > 19 && !this.reduced.matches) {
        if (this.ui.shell.dataset.attract !== 'true') {
          this.renderer.effects.reset()
          this.ui.shell.dataset.attract = 'true'
        }
        this.renderer.draw(this.demo.world, [0,1], arena, alpha, dt, this.time, settings, this.demo)
      }
      return
    }
    if (screen !== 'game' && screen !== 'paused' && screen !== 'result') return
    const world = training?.world ?? match?.world
    if (!world) return
    const frozen = screen === 'paused'
    if (frozen) {
      const width = this.ui.canvas.clientWidth * (window.devicePixelRatio || 1)
      if (width === this.pausedCanvasWidth) return
      this.pausedCanvasWidth = width
    }
    this.renderer.draw(world, characters, arena, frozen ? 1 : alpha, frozen ? 0 : dt, this.time, settings,
      match ?? undefined, training?.path, this.debug, this.state.mode === 'ai' ? this.ai : undefined, !!training)
    if (screen === 'game') this.ui.paintHud()
    if (this.debug && this.debugPanel) {
      const b = world.ball
      this.debugPanel.querySelector('output')!.textContent = `${fps} FPS · ${ms.toFixed(2)} ms · ${match?.phase ?? 'practice'}\nball ${b.x.toFixed(1)}, ${b.y.toFixed(1)} · v ${b.vx.toFixed(1)}, ${b.vy.toFixed(1)}\nAI ${this.ai.state} · target ${this.ai.target.toFixed(0)} · landing ${this.ai.landing?.x.toFixed(0) ?? '—'}`
    }
  }
  private debugUI() {
    if (!this.debugPanel) {
      const panel = document.createElement('aside')
      panel.className = 'debug-panel'
      const fields = [
        ['ballGravity', 'Ball gravity', 100, 3000], ['playerGravity', 'Player gravity', 500, 3500],
        ['jumpSpeed', 'Jump velocity', 100, 1500], ['moveSpeed', 'Movement speed', 100, 1200],
        ['smashMax', 'Smash power', physics.smashMin + 100, 1800], ['netBounce', 'Net restitution', 0, 1],
        ['wallBounce', 'Wall restitution', 0, 1], ['reaction', 'AI response (s)', .03, .8],
      ] as const
      panel.innerHTML = '<output style="white-space:pre-line"></output>' + fields.map(([key, label, min, max]) =>
        `<label>${label}<input type="number" data-debug="${key}" min="${min}" max="${max}" step="any" value="${key === 'reaction' ? aiProfiles[this.state.level].reaction : physics[key]}"/></label>`).join('')
      panel.addEventListener('input', event => {
        const target = event.target as HTMLInputElement
        const key = target.dataset.debug
        if (!key || !Number.isFinite(target.valueAsNumber)) return
        const value = clamp(target.valueAsNumber, Number(target.min), Number(target.max))
        if (key === 'reaction') aiProfiles[this.state.level].reaction = value
        else physics[key as keyof typeof physics] = value
      })
      this.ui.shell.append(panel)
      this.debugPanel = panel
    }
    this.debugPanel.hidden = !this.debug || this.state.screen !== 'game'
  }
}
