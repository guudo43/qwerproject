import { type Screen, type Mode } from '../core/GameState'
import { actions, type Settings, keyName, PLAYER_NAME_LIMIT, type Action, type PlayerNames } from '../core/Settings'
import { difficulty, type Difficulty } from '../gameplay/AIController'
import { wins } from '../gameplay/Rules'
import { type Match } from '../gameplay/Match'
import { athletes, portrait } from '../rendering/Athletes'
import { courts, courtThumbnail } from '../rendering/Courts'
import { drills, lesson, type Drill, type Practice } from '../scenes/Practice'
import { openingDuration, openingEase, venueShotDuration } from '../scenes/Opening'
import { icon } from './Icons'

export interface UIState {
  screen: Screen; mode: Mode; settings: Settings; characters: [number, number]; arena: number; level: Difficulty
  drill: Drill; training: Practice | null; match: Match | null; matchNames: PlayerNames; returnScreen: Screen
}
export const escapeHTML = (s: string) => s.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const word = (en: string, ko: string) => [en, ko] as const
const modes = { ai: word('AI MATCH', 'AI 대전'), local: word('LOCAL VERSUS', '2인 대전'), practice: word('PRACTICE', '연습 모드') }
const actionNames = { left: word('Left', '왼쪽'), right: word('Right', '오른쪽'), jump: word('Jump', '점프'), attack: word('Attack', '공격'), low: word('Aim low', '낮게 조준') }
const levels = { easy: word('Easy', '쉬움'), normal: word('Normal', '보통'), hard: word('Hard', '어려움'), master: word('Master', '마스터') }
const levelHints = {
  easy: word('Slower, receive-focused play', '느린 반응과 리시브 위주'),
  normal: word('Defense and basic smashes', '수비와 기본 스매시'),
  hard: word('Fast defense and diving saves', '빠른 수비와 다이빙'),
  master: word('Extreme challenge with predictive play', '정밀 예측과 극한 난이도'),
}
const drillNames: Record<Drill, readonly [string, string]> = {
  free: word('Free play', '자유 연습'), receive: word('Receiving', '기본 리시브'), jump: word('Jump timing', '점프 타이밍'),
  smash: word('Smash', '스매시'), dive: word('Dive save', '다이빙'), feint: word('Feint', '페인트 공격'),
}
const primary = (action: string, title: string, mark = 'chevron') => `<button type="button" class="primary" data-do="${action}">${title}${icon(mark, 20)}</button>`

export class UI {
  readonly canvas: HTMLCanvasElement
  readonly shell: HTMLElement
  private readonly stage: HTMLElement
  private readonly panel: HTMLElement
  private readonly hud: HTMLElement
  private readonly scoreboard: HTMLElement
  private readonly pauseButton: HTMLButtonElement
  private readonly opening: HTMLElement
  private readonly overlay: HTMLElement
  private readonly utilities: HTMLElement
  private readonly help: HTMLElement
  private readonly portraits = athletes.map((_, index) => portrait(index))
  private paintedArena = -1
  private lastHud = ''
  private lastBanner = ''
  private lastHelp = ''
  private lastPracticeCount = -1
  constructor(readonly root: HTMLElement, private readonly state: UIState) {
    root.innerHTML = `<main class="app-shell" data-screen="menu">
        <header class="topbar"><div class="brand"></div><div class="utilities"></div></header>
        <section class="stage"><div class="venue-art" aria-hidden="true"></div><div class="hero-art" aria-hidden="true"></div>
          <div class="field"><canvas class="court" width="1280" height="720" aria-label="RALLY RUSH court"></canvas>
            <div class="hud" hidden><div class="scoreboard"></div><button class="utility pause-button" type="button" data-do="pause">${icon('pause', 19)}</button></div>
            <section class="opening" hidden></section>
            <div class="event-banner" aria-live="polite" aria-atomic="true"></div></div><div class="touch-controls"></div>
          <div class="panel"></div><div class="practice-bar"></div>
        </section><footer class="bottombar"></footer></main>`
    this.shell = root.querySelector<HTMLElement>('.app-shell')!
    this.stage = root.querySelector<HTMLElement>('.stage')!
    this.canvas = root.querySelector<HTMLCanvasElement>('.court')!
    this.panel = root.querySelector<HTMLElement>('.panel')!
    this.hud = root.querySelector<HTMLElement>('.hud')!
    this.scoreboard = root.querySelector<HTMLElement>('.scoreboard')!
    this.pauseButton = root.querySelector<HTMLButtonElement>('.pause-button')!
    this.opening = root.querySelector<HTMLElement>('.opening')!
    this.overlay = root.querySelector<HTMLElement>('.event-banner')!
    this.utilities = root.querySelector<HTMLElement>('.utilities')!
    this.help = root.querySelector<HTMLElement>('.bottombar')!
  }
  l(en: string, ko: string) { return this.state.settings.language === 'ko' ? ko : en }
  private from(pair: readonly [string, string]) { return this.l(...pair) }
  private playerLabel(side: 0 | 1) {
    return this.l(`Player ${side + 1}`, `플레이어 ${side + 1}`)
  }
  private matchPlayerName(side: 0 | 1) {
    return side === 1 && this.state.mode === 'ai'
      ? this.l('CPU', '컴퓨터')
      : this.state.matchNames[side].trim() || this.playerLabel(side)
  }
  private playerNames() {
    const nameField = (side: 0 | 1) => `<label class="name-entry">
      <span>${this.playerLabel(side)}</span>
      <input type="text" data-player-name="${side}" dir="auto" maxlength="${PLAYER_NAME_LIMIT}" autocomplete="off"
        placeholder="${this.l('Enter a name', '이름 입력')}" value="${escapeHTML(this.state.settings.playerNames[side])}" />
    </label>`
    return `<fieldset class="player-names">
      <legend>${this.l('Player names (optional)', '플레이어 이름 (선택)')}</legend>
      <div class="name-fields">${nameField(0)}${this.state.mode === 'local' ? nameField(1) : ''}</div>
    </fieldset>`
  }
  private title(title: string) {
    return `<button class="back-link" data-do="back">${icon('back', 18)}${this.l('BACK', '뒤로')}</button><h1 class="view-title">${title}</h1>`
  }
  private menuButton(action: string, title: string, mark: string, featured = false) {
    return `<button class="menu-button${featured ? ' featured' : ''}" data-do="${action}"><span class="mode-icon">${icon(mark, 22)}</span><span class="menu-text"><strong>${title}</strong></span><span class="arrow">${icon(featured ? 'play' : 'chevron', 18)}</span></button>`
  }
  private menu() {
    return `<section class="menu-content"><div class="menu-category"><span></span>${this.l('ARCADE VOLLEYBALL', '아케이드 배구')}</div>
      <h1 class="wordmark" aria-label="RALLY RUSH"><span>RALLY</span><span>RUSH<span class="wordmark-bolt">${icon('bolt', 57)}</span></span></h1>
      <nav class="menu-stack" aria-label="${this.l('Main menu', '메인 메뉴')}">
      ${this.menuButton('ai', this.from(modes.ai), 'ai', true)}
      ${this.menuButton('local', this.from(modes.local), 'local')}
      ${this.menuButton('practice', this.from(modes.practice), 'practice')}
      ${this.menuButton('settings', this.l('SETTINGS', '설정'), 'settings')}
      </nav></section>`
  }
  private mode() {
    const s = this.state
    return `<section class="screen-content compact">${this.title(this.from(modes[s.mode]))}
      <h2 class="section-label">${this.l('CHOOSE DIFFICULTY', '난이도 선택')}</h2>
      <div class="difficulty-grid">${difficulty.map((level, i) => `<button class="choice difficulty ${s.level === level ? 'selected' : ''}" data-do="level:${level}" aria-pressed="${s.level === level}"><span class="difficulty-bars">${[1,2,3,4].map(n => `<i class="${n <= i+1 ? 'lit' : ''}" style="--i:${n}"></i>`).join('')}</span><strong>${this.from(levels[level])}</strong><small>${this.from(levelHints[level])}</small></button>`).join('')}</div>
      ${primary('characters', this.l('CHOOSE ATHLETES', '선수 선택'))}</section>`
  }
  private roster(side: 0 | 1) {
    const { characters, mode } = this.state
    const label = mode === 'ai' && side === 1 ? this.l('CPU', '컴퓨터') : this.playerLabel(side)
    const selected = characters[side]
    return `<section class="roster" aria-labelledby="roster-${side}">
      <header class="roster-head"><h2 id="roster-${side}">${label}</h2><span>${athletes[selected].name}</span></header>
      <div class="athlete-grid">${athletes.map((athlete, i) => `<button type="button" class="choice athlete ${selected === i ? 'selected' : ''}" style="--accent:${athlete.color}" data-do="athlete:${side}:${i}" aria-pressed="${selected === i}">
        <div class="athlete-portrait"><img src="${this.portraits[i]}" alt="" /></div>
        <strong>${athlete.name}</strong>${mode === 'practice' ? `<small>${this.l(athlete.en, athlete.ko)}</small>` : ''}
      </button>`).join('')}</div>
    </section>`
  }
  private characters() {
    const solo = this.state.mode === 'practice'
    return `<section class="screen-content wide">${this.title(this.l('CHOOSE ATHLETES', '선수 선택'))}
      <div class="roster-layout${solo ? '' : ' roster-layout--pair'}">${this.roster(0)}${solo ? '' : this.roster(1)}</div>
      <div class="screen-actions">${primary('arenas', this.l('CHOOSE COURT', '코트 선택'))}</div></section>`
  }
  private arenas() {
    return `<section class="screen-content wide">${this.title(this.l('CHOOSE COURT', '코트 선택'))}<div class="arena-grid">
      ${courts.map((court, i) => `<button class="choice arena ${this.state.arena === i ? 'selected' : ''}" data-venue="${court.theme}" data-do="arena:${i}" aria-pressed="${this.state.arena === i}"><img src="${courtThumbnail(i)}" alt="" /><span class="arena-copy"><strong>${court.name}</strong><small>${this.l(court.en, court.ko)}</small></span></button>`).join('')}
      </div>${this.playerNames()}<div class="screen-actions">${primary('start', this.state.mode === 'practice' ? this.l('START PRACTICE', '연습 시작') : this.l('START MATCH', '경기 시작'), 'play')}</div></section>`
  }
  private practice() {
    return `<section class="screen-content compact">${this.title(this.l('PRACTICE', '연습 모드'))}<div class="drill-grid">
      ${drills.map(drill => `<button class="choice drill ${this.state.drill === drill ? 'selected' : ''}" aria-pressed="${this.state.drill === drill}" data-do="drill:${drill}">${this.from(drillNames[drill])}</button>`).join('')}
    </div>${primary('characters', this.l('CHOOSE ATHLETE', '선수 선택'))}</section>`
  }
  private settings() {
    const s = this.state.settings
    const select = (name: string, label: string, current: string | number | boolean, options: Array<[string | number | boolean, string]>) =>
      `<label class="setting-row"><span>${label}</span><select data-setting="${name}">${options.map(([value, text]) => `<option value="${value}" ${value === current ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`
    const slider = (name: string, label: string, value: number, min = 0, max = 1) =>
      `<label class="setting-row"><span>${label}</span><input type="range" data-setting="${name}" min="${min}" max="${max}" step=".05" value="${value}"/><output>${Math.round(value * 100)}%</output></label>`
    const toggle = (name: string, label: string, enabled: boolean) => `<label class="setting-row"><span>${label}</span><input type="checkbox" data-setting="${name}" ${enabled ? 'checked' : ''}/></label>`
    const off = this.l('Off', '끄기'), low = this.l('Low', '낮음'), normal = this.l('Normal', '보통'), high = this.l('High', '높음')
    return `<section class="screen-content settings-content">${this.title(this.l('SETTINGS', '설정'))}
    <div class="settings-grid">
      <section class="settings-group"><h2>${this.l('SOUND & DISPLAY', '소리와 화면')}</h2>
      ${select('language', this.l('Language', '언어'), s.language, [['en','English'],['ko','한국어']])}
      ${slider('volume', this.l('Master volume', '전체 음량'), s.volume)}${slider('sfx', this.l('Effects volume', '효과음 음량'), s.sfx)}
      ${toggle('mute', this.l('Mute', '음소거'), s.mute)}
      ${select('shake', this.l('Screen shake', '화면 흔들림'), s.shake, [[0,off],[1,low],[2,normal]])}
      ${select('graphics', this.l('Graphics', '그래픽 품질'), s.graphics, [[0,low],[1,normal],[2,high]])}
      ${select('particles', this.l('Particles', '파티클 효과'), s.particles, [[0,off],[1,low],[2,normal]])}</section>
      <section class="settings-group"><h2>${this.l('MATCH & TOUCH', '경기와 터치')}</h2>
      ${select('target', this.l('Points to win', '승리 목표 점수'), s.target, [5,7,11,15].map(n => [n, String(n)]))}
      ${toggle('sets', this.l('Best of 3', '3판 2선승'), s.sets)}
      ${toggle('vibration', this.l('Vibration', '진동'), s.vibration)}
      ${slider('touchSize', this.l('Touch size', '터치 버튼 크기'), s.touchSize, .75, 1.35)}
      ${slider('touchOpacity', this.l('Touch opacity', '터치 버튼 투명도'), s.touchOpacity, .25)}
      <p class="setting-note">${this.l('Vibration requires a supported device.', '진동은 지원 기기에서만 작동합니다.')}</p></section>
      <section class="settings-group key-settings"><h2>${this.l('KEYBOARD', '키보드')}</h2>
      <div class="mapping"><strong></strong><strong>${this.l('PLAYER 1', '플레이어 1')}</strong><strong>${this.l('PLAYER 2', '플레이어 2')}</strong>
      ${actions.map(action => `<span>${this.from(actionNames[action])}</span>${s.keys.map((keys, side) => `<button class="key-button" data-do="bind:${side}:${action}">${escapeHTML(keyName(keys[action]))}</button>`).join('')}`).join('')}</div><p class="setting-note" role="status" id="key-status"></p></section>
    </div><button class="secondary" data-do="defaults">${icon('rotate', 17)}${this.l('RESTORE DEFAULTS', '기본값 복원')}</button></section>`
  }
  private result() {
    const m = this.state.match
    if (!m || m.winner === null) return ''
    const winner = m.winner
    const name = escapeHTML(this.matchPlayerName(winner))
    const time = `${Math.floor(m.elapsed / 60)}:${String(Math.floor(m.elapsed % 60)).padStart(2, '0')}`
    const values = [
      [this.l('Match time', '경기 시간'), time], [this.l('Longest rally', '최장 랠리'), m.longest],
      [this.l('Smashes', '스매시'), `${m.smashes[0]} / ${m.smashes[1]}`], [this.l('Perfect smashes', '퍼펙트 스매시'), `${m.perfect[0]} / ${m.perfect[1]}`],
      [this.l('Dive saves', '다이빙 리시브'), `${m.saves[0]} / ${m.saves[1]}`],
    ]
    return `<section class="result-card"><div class="result-left"><span class="section-label">${courts[this.state.arena].name}</span><h1><bdi>${name}</bdi> ${this.l('wins', '승리')}</h1>
      <div class="final-score"><b class="${winner === 0 ? 'winning-score' : ''}">${m.score[0]}</b><i>:</i><b class="${winner === 1 ? 'winning-score' : ''}">${m.score[1]}</b></div>${m.bestOfThree ? `<p class="set-result">${this.l('SETS', '세트')} ${m.sets.join(' : ')}</p>` : ''}
      <dl>${values.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl></div>
      <div class="result-actions">${primary('rematch', this.l('REMATCH', '재경기'), 'rotate')}
      <button class="secondary" data-do="result-characters">${this.l('CHANGE ATHLETES', '선수 변경')}</button>
      <button class="secondary" data-do="result-arenas">${this.l('CHANGE COURT', '코트 변경')}</button>
      <button class="secondary" data-do="menu">${this.l('MAIN MENU', '메인 메뉴')}</button></div></section>`
  }
  private paused() {
    return `<section class="pause-card"><span class="pause-emblem">${icon('pause', 30)}</span><h1>${this.l('PAUSED', '일시 정지')}</h1>
      ${primary('resume', this.l('RESUME', '계속하기'), 'play')}
      <button class="secondary" data-do="rematch">${this.l('RESTART', '다시 시작')}</button>
      <button class="secondary" data-do="settings">${this.l('SETTINGS', '설정')}</button>
      <button class="secondary" data-do="menu">${this.l('MAIN MENU', '메인 메뉴')}</button></section>`
  }
  private practiceBar() {
    const p = this.state.training
    if (!p) return ''
    return `<div class="practice-tools"><label><input type="checkbox" data-practice="path" ${p.path ? 'checked' : ''}/> ${this.l('Trajectory', '예상 궤적')}</label>
    <label><input type="checkbox" data-practice="tutorial" ${p.tutorial ? 'checked' : ''}/> ${this.l('Tutorial', '튜토리얼')}</label>
    <button class="mini" data-do="launch">${icon('ball', 16)}${this.l('LAUNCH BALL', '공 발사')}</button>
    <details><summary>${this.l('Launcher', '발사 설정')}</summary><div class="launcher">
    ${[['x',90,1190],['y',119,532],['vx',-1500,1500],['vy',-1500,1500]].map(([key,min,max]) =>
      `<label>${key}<input type="number" aria-label="${key}" data-launch="${key}" min="${min}" max="${max}" value="${p.launch[key as keyof typeof p.launch]}"/></label>`).join('')}
    </div></details><span class="lesson" role="status"></span></div>`
  }
  private openingContent() {
    const nameplate = (side: 0 | 1) => {
      const athlete = athletes[this.state.characters[side]]
      return `<div class="nameplate nameplate-${side}" style="--athlete-ink:${athlete.color}">
        <span>${athlete.name}</span><bdi dir="auto">${escapeHTML(this.matchPlayerName(side))}</bdi></div>`
    }
    return `<h1 class="opening-title">${courts[this.state.arena].name}</h1>
      <div class="face-off" role="group" aria-label="${this.l('Matchup', '대진')}">
        ${nameplate(0)}<span class="versus-mark">VS</span>${nameplate(1)}
      </div>
      <button class="skip-opening" type="button" data-do="skip-opening">${this.l('SKIP', '건너뛰기')}${icon('chevron', 14)}</button>`
  }
  paintOpening(elapsed: number, reduced: boolean) {
    const versus = elapsed >= venueShotDuration
    const shot = versus ? 'versus' : 'venue'
    if (this.opening.dataset.shot !== shot) this.opening.dataset.shot = shot
    const enter = reduced ? 1 : openingEase(versus ? (elapsed - venueShotDuration - .11) / .31 : elapsed / .4)
    const exit = reduced ? 0 : openingEase(versus ? (elapsed - openingDuration + .2) / .2 : (elapsed - venueShotDuration + .26) / .26)
    this.opening.style.setProperty('--shot-entry', String(enter))
    this.opening.style.setProperty('--shot-exit', String(exit))
    this.opening.style.setProperty('--shot-alpha', String(enter * (1 - exit)))
  }
  layout() {
    const {screen, settings, mode, arena} = this.state
    document.documentElement.lang = settings.language
    if (this.paintedArena !== arena) {
      this.shell.dataset.venue = courts[arena].theme
      this.stage.style.setProperty('--venue-art', `url("${courtThumbnail(arena)}")`)
      this.paintedArena = arena
    }
    this.shell.dataset.screen = screen
    this.shell.dataset.local = String(mode === 'local')
    this.shell.dataset.practice = String(mode === 'practice')
    this.shell.style.setProperty('--touch-scale', String(settings.touchSize))
    this.shell.style.setProperty('--touch-opacity', String(settings.touchOpacity))
    this.root.querySelector('.brand')!.innerHTML = `<button class="brand-button" data-do="${screen === 'game' ? 'pause' : 'menu'}" aria-label="${screen === 'game' ? this.l('Pause match', '경기 일시 정지') : this.l('Main menu', '메인 메뉴')}"><span class="brand-mark">${icon('bolt', 18)}</span><b>RALLY <em>RUSH</em></b></button>`
    this.utility()
    const content: Record<Screen, () => string> = {
      menu: () => this.menu(), mode: () => this.mode(), characters: () => this.characters(), arenas: () => this.arenas(),
      settings: () => this.settings(), practice: () => this.practice(), opening: () => '', game: () => '', paused: () => this.paused(), result: () => this.result(),
    }
    this.panel.innerHTML = content[screen]()
    this.panel.hidden = screen === 'game' || screen === 'opening'
    this.opening.hidden = screen !== 'opening'
    if (screen === 'opening') {
      this.opening.innerHTML = this.openingContent()
      this.paintOpening(0, false)
    }
    this.hud.hidden = screen !== 'game' && screen !== 'paused' && screen !== 'result'
    this.pauseButton.hidden = screen !== 'game'
    this.pauseButton.setAttribute('aria-label', this.l('Pause','일시 정지'))
    this.root.querySelector('.touch-controls')!.innerHTML = screen === 'game' && mode !== 'local' ?
      `<div>${this.touchButton('left','←')}${this.touchButton('right','→')}</div><div>${this.touchButton('low','↓')}${this.touchButton('jump','↑')}${this.touchButton('attack','⚡')}</div>` : ''
    this.root.querySelector('.practice-bar')!.innerHTML = screen === 'game' && mode === 'practice' ? this.practiceBar() : ''
    this.overlay.replaceChildren()
    this.lastHud = this.lastBanner = this.lastHelp = ''
    this.lastPracticeCount = -1
    this.paintHud()
    this.footer()
  }
  utility() {
    const { settings } = this.state
    this.utilities.innerHTML = `<button class="utility language" data-do="language" aria-label="${this.l('Switch to Korean', '영어로 변경')}">${settings.language.toUpperCase()}</button>
    <button class="utility" data-do="mute" aria-label="${settings.mute ? this.l('Unmute', '음소거 해제') : this.l('Mute', '음소거')}" aria-pressed="${settings.mute}">${icon(settings.mute ? 'mute' : 'sound', 20)}</button>
    <button class="utility" data-do="fullscreen" aria-label="${this.l('Fullscreen', '전체 화면')}">${icon('expand', 19)}</button>`
  }
  private touchButton(action: Action, label: string) {
    return `<button type="button" class="touch-button ${action}" data-touch="${action}" aria-label="${this.from(actionNames[action])}">${label}</button>`
  }
  private footer() {
    const k = this.state.settings.keys[0]
    const keys = (codes: string[]) => codes.map(code => `<kbd>${escapeHTML(keyName(code))}</kbd>`).join('')
    this.help.innerHTML = `<div class="keyboard-help">${icon('keyboard', 19)}<span>${keys([k.left,k.right])} ${this.l('MOVE','이동')}</span><span>${keys([k.jump])} ${this.l('JUMP','점프')}</span><span>${keys([k.attack])} ${this.l('ATTACK','공격')}</span>${this.state.mode === 'local' && this.state.screen === 'game' ? `<span class="p2-keys">P2 ${keys(Object.values(this.state.settings.keys[1]).slice(0,4))}</span>` : ''}</div>
    <div class="footer-court">${icon('flag', 15)}<span>${courts[this.state.arena].name}</span></div>
    <span class="orientation-note">${this.l('Rotate for the full court', '가로 화면을 권장합니다')}</span>`
  }
  status(text: string) {
    const el = this.root.querySelector<HTMLElement>('#key-status')
    if (el) el.textContent = text
  }
  paintHud() {
    const { screen, match: m, training, mode } = this.state
    if (this.hud.hidden || (!m && !training)) return
    const score = m?.score ?? [training!.count, 0]
    let status = courts[this.state.arena].name as string
    if (!m) status = this.from(drillNames[this.state.drill]).toUpperCase()
    else if (m.phase === 'serve') status = (m.server === 0 ? 'P1' : mode === 'ai' ? 'CPU' : 'P2') + ' ' + this.l('SERVE','서브')
    else if (m.phase === 'rally') {
      const close = ([0, 1] as const).filter(side => wins(m.score[side] + 1, m.score[1 - side], m.target))
      if (close.length) status = !m.bestOfThree || close.some(side => m.sets[side] === 1)
        ? this.l('MATCH POINT','매치 포인트') : this.l('SET POINT','세트 포인트')
      else if (m.bestOfThree) status = this.l('SETS','세트') + ' ' + m.sets.join(' : ')
    } else if (m.bestOfThree) status = this.l('SETS','세트') + ' ' + m.sets.join(' : ')
    const hudKey = `${status}:${score}:${m?.phase}:${m?.pointBy}`
    if (this.lastHud !== hudKey) {
      const player = (side: 0 | 1) => {
        const a = this.state.characters[side]
        const name = escapeHTML(this.matchPlayerName(side))
        const earnedPoint = screen === 'game' && m?.phase === 'point' && m.pointBy === side
        return `<div class="score-side side-${side}${earnedPoint ? ' earned-point' : ''}"><img src="${this.portraits[a]}" alt="${athletes[a].name}" /><bdi class="score-name" title="${name}">${name}</bdi><strong>${score[side]}</strong></div>`
      }
      this.scoreboard.innerHTML = `${player(0)}<div class="score-mid">${status}</div>${m ? player(1) : ''}`
      this.lastHud = hudKey
    }
    let banner = ''
    if (m && screen === 'game') {
      if (m.phase === 'countdown') {
        banner = `<span class="countdown">${Math.max(1, Math.ceil(m.time))}</span>`
      } else if (m.phase === 'point' && m.pointBy !== null) {
        const name = escapeHTML(this.matchPlayerName(m.pointBy))
        banner = `<div class="point-callout"><span class="point-label">${this.l('POINT', '득점')}</span>
          <bdi class="point-name">${name}</bdi></div>`
      } else if (m.phase === 'serve' && m.serveWindupLeft === null && (m.server === 0 || mode === 'local')) {
        const key = keyName(this.state.settings.keys[m.server].attack)
        const text = matchMedia('(pointer: coarse)').matches && mode !== 'local' ? this.l('TAP ATTACK TO SERVE','공격 버튼으로 서브') :
          this.l('PRESS ' + key + ' TO SERVE', key + ' 키로 서브')
        banner = `<span class="event-message">${escapeHTML(text)}</span>`
      }
    }
    if (this.lastBanner !== banner) {
      this.overlay.innerHTML = banner
      this.lastBanner = banner
    }
    if (training && (training.stage !== this.lastPracticeCount || this.lastHelp !== String(training.tutorial))) {
      const current = lesson[training.stage]
      const el = this.root.querySelector<HTMLElement>('.lesson')
      if (el) el.textContent = training.tutorial ? current ? this.l(current.en,current.ko) : this.l('Tutorial complete!','튜토리얼 완료!') : ''
      for (const input of this.root.querySelectorAll<HTMLInputElement>('[data-launch]')) {
        const key = input.dataset.launch as keyof typeof training.launch
        if (input !== document.activeElement) input.value = String(training.launch[key])
      }
      this.lastPracticeCount = training.stage
      this.lastHelp = String(training.tutorial)
    }
  }
}
