'use client'

let initialized = false

const SOUNDS: Record<string, { src: string; volume: number }> = {
  coin: { src: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...', volume: 0.5 },
}

// We use Web Audio API to generate simple sounds since we can't load external files
let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  }
  return audioCtx
}

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.3) {
  const ctx = getAudioContext()
  if (!ctx || !initialized) return

  const oscillator = ctx.createOscillator()
  const gainNode = ctx.createGain()

  oscillator.connect(gainNode)
  gainNode.connect(ctx.destination)

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime)
  gainNode.gain.setValueAtTime(volume, ctx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

  oscillator.start(ctx.currentTime)
  oscillator.stop(ctx.currentTime + duration)
}

export function initSounds() {
  const ctx = getAudioContext()
  if (ctx && ctx.state === 'suspended') {
    ctx.resume()
  }
  initialized = true
}

export function setSoundEnabled(enabled: boolean) {
  initialized = enabled
  if (enabled) {
    const ctx = getAudioContext()
    if (ctx?.state === 'suspended') ctx.resume()
  }
}

export function playCoinWin() {
  playTone(880, 0.1, 'sine', 0.3)
  setTimeout(() => playTone(1100, 0.15, 'sine', 0.2), 80)
  setTimeout(() => playTone(1320, 0.2, 'sine', 0.25), 160)
}

export function playBigWin() {
  playTone(523, 0.1, 'sine', 0.4)
  setTimeout(() => playTone(659, 0.1, 'sine', 0.4), 100)
  setTimeout(() => playTone(784, 0.1, 'sine', 0.4), 200)
  setTimeout(() => playTone(1047, 0.3, 'sine', 0.5), 300)
}

export function playLose() {
  playTone(300, 0.1, 'sawtooth', 0.2)
  setTimeout(() => playTone(220, 0.3, 'sawtooth', 0.15), 100)
}

export function playCardDeal() {
  playTone(600, 0.05, 'triangle', 0.15)
}

export function playDiceRoll() {
  const ctx = getAudioContext()
  if (!ctx || !initialized) return
  // White noise burst
  const bufferSize = ctx.sampleRate * 0.1
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const gainNode = ctx.createGain()
  gainNode.gain.setValueAtTime(0.2, ctx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
  source.connect(gainNode)
  gainNode.connect(ctx.destination)
  source.start()
}

export function playClick() {
  playTone(400, 0.03, 'square', 0.1)
}

export function playExplosion() {
  const ctx = getAudioContext()
  if (!ctx || !initialized) return
  const bufferSize = ctx.sampleRate * 0.3
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const gainNode = ctx.createGain()
  gainNode.gain.setValueAtTime(0.4, ctx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
  source.connect(gainNode)
  gainNode.connect(ctx.destination)
  source.start()
}

export function playSlotSpin() {
  playTone(200, 0.05, 'sawtooth', 0.1)
}

export function playSlotStop() {
  playTone(440, 0.1, 'triangle', 0.2)
  setTimeout(() => playTone(550, 0.15, 'triangle', 0.15), 80)
}
