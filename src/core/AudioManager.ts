import { type Settings } from './Settings'
import sunsetOpening from '../assets/sunset-bay-intro.mp3?inline'
import neonOpening from '../assets/neon-arena-intro.mp3?inline'
import gardenOpening from '../assets/sky-garden-intro.mp3?inline'

const openingClips = [sunsetOpening, neonOpening, gardenOpening]

type Voice = readonly [number, number, number, number, OscillatorType, number?]
const tones: Record<string, readonly Voice[]> = {
  select: [[410, 610, .037, .08, 'sine']],
  click: [[294, 482, .061, .13, 'triangle'], [583, 715, .055, .07, 'sine', .022]],
  jump: [[235, 442, .11, .13, 'triangle']],
  land: [[128, 54, .077, .12, 'sine']],
  receive: [[270, 116, .115, .24, 'triangle'], [660, 340, .049, .07, 'sine']],
  net: [[220, 142, .12, .08, 'triangle'], [700, 450, .083, .05, 'sine']],
  smash: [[186, 53, .169, .34, 'triangle'], [940, 278, .105, .12, 'sawtooth']],
  perfect: [[243, 45, .22, .32, 'triangle'], [511, 870, .14, .13, 'triangle'], [942, 1570, .19, .12, 'sine', .045]],
  feint: [[530, 257, .13, .17, 'sine']],
  dive: [[180, 57, .14, .24, 'triangle'], [340, 130, .096, .10, 'sine']],
  dash: [[280, 70, .14, .1, 'triangle']],
  toss: [[210, 370, .11, .085, 'sine']],
  serve: [[310, 122, .14, .23, 'triangle'], [730, 385, .064, .08, 'sine']],
  point: [[467, 493, .11, .15, 'triangle'], [702, 872, .15, .12, 'sine', .09]],
  start: [[294, 309, .11, .13, 'triangle'], [590, 760, .17, .12, 'sine', .09]],
  win: [[392, 410, .18, .15, 'triangle'], [587, 605, .21, .14, 'triangle', .13], [784, 800, .3, .17, 'triangle', .26]],
  lose: [[378, 353, .22, .13, 'triangle'], [242, 195, .34, .16, 'triangle', .175]],
}
export class AudioManager {
  private ctx?: AudioContext
  private mix?: GainNode
  private noise?: AudioBuffer
  private openingBuffers: Array<Promise<AudioBuffer | undefined>> = []
  private opening?: GainNode
  private last = new Map<string, number>()
  constructor(private readonly settings: () => Settings) {}
  unlock() {
    if (!this.ctx) {
      const NativeAudio = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!NativeAudio) return
      this.ctx = new NativeAudio()
      this.mix = this.ctx.createGain()
      const compressor = this.ctx.createDynamicsCompressor()
      compressor.threshold.value = -17
      this.mix.connect(compressor).connect(this.ctx.destination)
      this.noise = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * .11), this.ctx.sampleRate)
      const channel = this.noise.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
      const ctx = this.ctx
      this.openingBuffers = openingClips.map(clip => fetch(clip)
        .then(response => response.arrayBuffer())
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => undefined))
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  play(key: string) {
    const settings = this.settings()
    const { ctx, mix } = this
    if (!ctx || !mix || settings.mute || ctx.state === 'closed' || !tones[key]) return
    const now = ctx.currentTime
    if (now - (this.last.get(key) ?? -1) < .029) return
    this.last.set(key, now)
    mix.gain.setTargetAtTime(settings.volume * settings.sfx, now, .02)
    const variance = 1 + (Math.random() - .5) * .085
    for (const [start, end, duration, volume, type, delay = 0] of tones[key]) {
      const at = now + delay
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(start * variance, at)
      osc.frequency.exponentialRampToValueAtTime(end * variance, at + duration)
      gain.gain.setValueAtTime(.0001, at)
      gain.gain.exponentialRampToValueAtTime(volume, at + .012)
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration)
      osc.connect(gain).connect(mix)
      osc.start(at); osc.stop(at + duration + .01)
    }
    if (this.noise && ['smash','perfect','receive','dash','land','net','dive','serve'].includes(key)) {
      const source = ctx.createBufferSource()
      source.buffer = this.noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = key === 'perfect' ? 1500 : key === 'land' ? 250 : 790
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(key === 'smash' || key === 'perfect' ? .28 : .07, now)
      gain.gain.exponentialRampToValueAtTime(.0001, now + .08)
      source.connect(filter).connect(gain).connect(mix)
      source.start(); source.stop(now + .1)
    }
  }
  beginOpening(arena: number, elapsed = 0) {
    this.stopOpening()
    const { ctx, mix } = this
    if (!ctx || !mix) return
    const bus = this.opening = ctx.createGain()
    const start = ctx.currentTime - elapsed
    bus.connect(mix)
    this.sync()
    void this.openingBuffers[arena]?.then(buffer => {
      if (!buffer || this.opening !== bus) return
      const offset = ctx.currentTime - start
      if (offset >= buffer.duration) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(bus)
      source.start(0, offset)
    })
  }
  stopOpening() {
    if (!this.ctx || !this.opening) return
    const bus = this.opening
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, .015)
    this.opening = undefined
    window.setTimeout(() => bus.disconnect(), 100)
  }
  sync() {
    const s = this.settings()
    if (this.ctx && this.mix) this.mix.gain.setTargetAtTime(s.mute ? 0 : s.volume * s.sfx, this.ctx.currentTime, .015)
  }
}
