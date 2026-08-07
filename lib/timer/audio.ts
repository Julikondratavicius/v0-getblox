// ════════════════════════════════════════════════════════════════════════════
// Cronómetro — audio.
//
// LA IDEA CENTRAL: los beeps NO se disparan con setTimeout. Se pre-agendan en
// el reloj del AudioContext, que es un reloj de hardware independiente del
// event loop de JavaScript. Cuando el sistema congela el JS (pantalla
// bloqueada, pestaña en background), el audio ya está en la cola y suena igual.
//
// Además mantenemos un <audio> silencioso en loop mientras el timer corre. Eso
// hace dos cosas: le avisa al sistema operativo que la pestaña está
// reproduciendo audio (para que no suspenda el AudioContext), y habilita el
// widget de Media Session en la pantalla de bloqueo.
//
// Ver docs/cronometros.md §7 (capas B y C).
// ════════════════════════════════════════════════════════════════════════════

import type { Cue, CueSound } from './types'

type ToneSpec = { freq: number; durMs: number; gain: number }

/** Un sonido = una o dos ondas. Sintetizadas: cero assets, cero KB de bundle. */
const TONES: Record<CueSound, ToneSpec[]> = {
  tick:  [{ freq: 880,  durMs: 60,  gain: 0.22 }],
  beep:  [{ freq: 1320, durMs: 160, gain: 0.45 }],
  final: [
    { freq: 660, durMs: 220, gain: 0.5 },
    { freq: 440, durMs: 420, gain: 0.5 },
  ],
}

/** Tope de nodos agendados. Un death by de 60 rondas da ~240 cues. */
const MAX_SCHEDULED = 400

// ── WAV silencioso generado en runtime (no pesa nada en el bundle) ──────────
//
// Dura 10 segundos y NO por capricho: Chrome solo publica el widget de la
// pantalla de bloqueo si el medio dura más de 5 segundos. Con el loop de 1s que
// había antes, el sistema lo descartaba como un "sonidito de UI" y no mostraba
// nada. A 8 kHz, 16 bits y mono son ~160 KB en memoria: barato.

function silentWavUrl(seconds = 10): string {
  const sampleRate = 8000
  const numSamples = sampleRate * seconds
  const dataLen = numSamples * 2 // 16-bit mono
  const buf = new ArrayBuffer(44 + dataLen)
  const view = new DataView(buf)

  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }

  ascii(0, 'RIFF')
  view.setUint32(4, 36 + dataLen, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)      // tamaño del bloque fmt
  view.setUint16(20, 1, true)       // PCM
  view.setUint16(22, 1, true)       // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // byte rate
  view.setUint16(32, 2, true)       // block align
  view.setUint16(34, 16, true)      // bits por sample
  ascii(36, 'data')
  view.setUint32(40, dataLen, true)
  // El resto queda en ceros = silencio.

  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

// ── Scheduler ───────────────────────────────────────────────────────────────

export class TimerAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private scheduled: OscillatorNode[] = []
  private keepAlive: HTMLAudioElement | null = null
  private keepAliveUrl: string | null = null
  private muted = false

  /**
   * Crea el AudioContext. TIENE que llamarse desde un gesto del usuario (el tap
   * de "Empezar"). Si se crea en el montaje del componente, iOS lo deja
   * suspendido para siempre y no suena nada nunca.
   */
  async unlock(): Promise<void> {
    if (typeof window === 'undefined') return

    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 1
      this.master.connect(this.ctx.destination)
    }

    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume() } catch { /* el navegador decide */ }
    }

    this.startKeepAlive()
  }

  /** Reloj del AudioContext, en segundos. `null` si todavía no se desbloqueó. */
  get now(): number | null {
    return this.ctx ? this.ctx.currentTime : null
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running'
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.master) this.master.gain.value = muted ? 0 : 1
  }

  /**
   * Agenda todos los cues futuros.
   *
   * @param cues       la hoja de sonidos completa (offsets desde el arranque)
   * @param elapsedMs  cuánto lleva corriendo el timer AHORA
   */
  schedule(cues: Cue[], elapsedMs: number): void {
    const ctx = this.ctx
    if (!ctx) return

    this.cancel()

    // El instante del reloj de audio que corresponde a elapsed = 0.
    const origin = ctx.currentTime - elapsedMs / 1000
    // Un pelín de margen: agendar en el pasado inmediato no suena.
    const floor = ctx.currentTime + 0.02

    let count = 0
    for (const cue of cues) {
      if (count >= MAX_SCHEDULED) break
      const at = origin + cue.atMs / 1000
      if (at < floor) continue
      this.emit(cue.sound, at)
      count++
    }
  }

  /** Cancela todo lo agendado (al pausar, reiniciar o saltar). */
  cancel(): void {
    for (const osc of this.scheduled) {
      try { osc.stop() } catch { /* ya terminó */ }
      try { osc.disconnect() } catch { /* ya se desconectó */ }
    }
    this.scheduled = []
  }

  /** Un sonido ya mismo (feedback de un tap, fin manual). */
  play(sound: CueSound): void {
    const ctx = this.ctx
    if (!ctx) return
    this.emit(sound, ctx.currentTime + 0.01)
  }

  /** Suelta todo. Al desmontar la pantalla. */
  dispose(): void {
    this.cancel()
    this.stopKeepAlive()
    if (this.ctx) {
      try { void this.ctx.close() } catch { /* ya cerrado */ }
      this.ctx = null
      this.master = null
    }
  }

  // ── Internals ─────────────────────────────────────────────────────────────

  private emit(sound: CueSound, at: number): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return

    let cursor = at
    for (const tone of TONES[sound]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const dur = tone.durMs / 1000

      osc.type = 'sine'
      osc.frequency.setValueAtTime(tone.freq, cursor)

      // Envolvente corta: sin esto cada beep arranca con un click audible.
      gain.gain.setValueAtTime(0, cursor)
      gain.gain.linearRampToValueAtTime(tone.gain, cursor + 0.008)
      gain.gain.setValueAtTime(tone.gain, cursor + dur - 0.03)
      gain.gain.linearRampToValueAtTime(0, cursor + dur)

      osc.connect(gain)
      gain.connect(master)
      osc.start(cursor)
      osc.stop(cursor + dur + 0.02)

      osc.onended = () => {
        try { osc.disconnect() } catch { /* noop */ }
        try { gain.disconnect() } catch { /* noop */ }
        this.scheduled = this.scheduled.filter((o) => o !== osc)
      }

      this.scheduled.push(osc)
      cursor += dur
    }
  }

  private startKeepAlive(): void {
    if (this.keepAlive) {
      void this.keepAlive.play().catch(() => { /* el navegador decide */ })
      return
    }
    try {
      this.keepAliveUrl = silentWavUrl(10)
      const el = new Audio(this.keepAliveUrl)
      el.loop = true
      // Volumen al máximo sobre silencio digital real (los samples son ceros).
      // Bajarlo a 0.001 hacía que el sistema lo tratara como medio silenciado y
      // no publicara la sesión de audio — justo lo contrario de lo que queremos.
      el.volume = 1
      el.setAttribute('playsinline', 'true')
      el.setAttribute('aria-hidden', 'true')
      // Va enganchado al documento: un <audio> suelto (creado con new Audio()
      // y nunca insertado) no siempre entra en la sesión de medios del sistema,
      // que es de donde sale el widget de la pantalla de bloqueo. Sin `controls`
      // no dibuja nada, así que no molesta.
      document.body.appendChild(el)
      void el.play().catch(() => { /* sin gesto todavía; se reintenta */ })
      this.keepAlive = el
    } catch { /* sin keep-alive, el timer igual anda con la pantalla prendida */ }
  }

  private stopKeepAlive(): void {
    if (this.keepAlive) {
      try { this.keepAlive.pause() } catch { /* noop */ }
      this.keepAlive.src = ''
      this.keepAlive.remove()
      this.keepAlive = null
    }
    if (this.keepAliveUrl) {
      URL.revokeObjectURL(this.keepAliveUrl)
      this.keepAliveUrl = null
    }
  }

  /** El <audio> que sostiene la sesión de audio (lo necesita Media Session). */
  get keepAliveElement(): HTMLAudioElement | null {
    return this.keepAlive
  }

  get isMuted(): boolean {
    return this.muted
  }
}

// ── Vibración ───────────────────────────────────────────────────────────────

const VIBRATE_PATTERN: Record<CueSound, number | number[]> = {
  tick:  12,
  beep:  [0, 90],
  final: [0, 140, 80, 140],
}

/** Android sí, iOS no expone la API. Falla en silencio, como corresponde. */
export function vibrate(sound: CueSound): void {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  try { navigator.vibrate(VIBRATE_PATTERN[sound]) } catch { /* noop */ }
}
