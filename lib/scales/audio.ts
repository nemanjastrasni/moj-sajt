export const midiFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
type Settings = { notes: readonly number[]; bpm: number; volume: number; click: boolean; loop: boolean }
// Bounded look-ahead scheduling: audio timing does not depend on rendering a fretboard.
export class ScaleAudio {
  private voices = new Set<OscillatorNode>()
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private clock: ReturnType<typeof setInterval> | null = null
  private stopped = false
  constructor(private context: AudioContext, private step: (midi: number, index: number) => void, private complete: () => void) {}
  start(settings: Settings) {
    if (!settings.notes.length || settings.notes.length > 64 || settings.notes.some(midi=>!Number.isInteger(midi)||midi<0||midi>127) || !Number.isFinite(settings.bpm) || settings.bpm<40 || settings.bpm>240 || !Number.isFinite(settings.volume) || settings.volume<0 || settings.volume>100) throw Error("Invalid scale audio settings")
    if (this.clock || this.stopped) throw Error("Scale audio already used")
    let index = 0, next = this.context.currentTime + .06
    const beat = 60 / settings.bpm
    const schedule = () => {
      if (this.stopped) return
      // A stalled main thread must not replay a backlog of notes at once.
      if (next < this.context.currentTime) {
        const skipped = Math.ceil((this.context.currentTime-next)/beat)
        index += skipped; next += skipped*beat
      }
      while (next < this.context.currentTime + .18) {
        if (index >= settings.notes.length && !settings.loop) {
          if (this.clock) clearInterval(this.clock)
          this.clock = null
          this.later(next, () => { this.dispose(); this.complete() })
          return
        }
        const midi = settings.notes[index % settings.notes.length], time = next
        this.voice(midiFrequency(midi), time, Math.min(.8,beat*.8), settings.volume/100*.12, "triangle")
        if (settings.click) this.voice(index % 4 === 0 ? 1320 : 880,time,.025,settings.volume/100*.07,"sine")
        const stepIndex = index % settings.notes.length
        this.later(time,()=>{if(this.context.currentTime-time<.2)this.step(midi,stepIndex)})
        index++; next += beat
      }
    }
    this.clock = setInterval(schedule,25)
    schedule()
  }
  private later(time: number, action: () => void) {
    const timer = setTimeout(()=>{this.timers.delete(timer);if(!this.stopped)action()},Math.max(0,(time-this.context.currentTime)*1000))
    this.timers.add(timer)
  }
  private voice(frequency: number, time: number, duration: number, volume: number, type: OscillatorType) {
    const oscillator = this.context.createOscillator(), gain = this.context.createGain()
    oscillator.type = type; oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0,time); gain.gain.linearRampToValueAtTime(volume,time+.008)
    gain.gain.linearRampToValueAtTime(0,time+duration)
    oscillator.connect(gain);gain.connect(this.context.destination)
    this.voices.add(oscillator)
    oscillator.onended=()=>{this.voices.delete(oscillator);oscillator.disconnect();gain.disconnect()}
    oscillator.start(time);oscillator.stop(time+duration+.015)
  }
  dispose() {
    if(this.stopped)return
    this.stopped=true
    if(this.clock)clearInterval(this.clock)
    this.clock=null
    for(const timer of this.timers)clearTimeout(timer)
    this.timers.clear()
    for(const voice of this.voices){try{voice.stop()}catch{};voice.disconnect()}
    this.voices.clear()
    if(this.context.state!=="closed")void this.context.close().catch(()=>{})
  }
}
