/** Plays buzzer tones with Web Audio. One oscillator per sounding buzzer. */
export class BuzzerAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private voices = new Map<string, { osc: OscillatorNode; gain: GainNode; freq: number }>()
  enabled = true

  /** Must be called from a click so the browser allows sound. */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.06
      this.master.connect(this.ctx.destination)
    }
    void this.ctx.resume()
  }

  /** id → frequency (0 = silent). */
  set(tones: Record<string, number>) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const now = ctx.currentTime
    for (const [id, v] of this.voices) {
      const f = this.enabled ? (tones[id] ?? 0) : 0
      if (f <= 0) {
        v.gain.gain.setTargetAtTime(0, now, 0.01)
        v.osc.stop(now + 0.08)
        this.voices.delete(id)
      } else if (f !== v.freq) {
        v.osc.frequency.setValueAtTime(f, now)
        v.freq = f
      }
    }
    if (!this.enabled) return
    for (const [id, f] of Object.entries(tones)) {
      if (f <= 0 || this.voices.has(id)) continue
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.value = f
      gain.gain.value = 0
      gain.gain.setTargetAtTime(1, now, 0.005)
      osc.connect(gain)
      gain.connect(master)
      osc.start()
      this.voices.set(id, { osc, gain, freq: f })
    }
  }

  stopAll() {
    this.set({})
  }

  /** Silences everything; the context is kept so a remount can reuse it. */
  close() {
    this.stopAll()
    void this.ctx?.suspend()
  }
}
