let context
let master
let demoNodes = []
let demoOscillators = []
let demoGain
let demoStartedAt = 0
let demoElapsed = 0
let demoTimer
let demoPaused = false
let crackleSource
let crackleGain
let cracklePopTimer
let crackleStopTimer
let crackleOutput
let crackleRequested = false
let fxEnabled = true
let rateAnimation = 0
const demoFrequencies = [110, 164.81, 220, 261.63, 55]

function getContext() {
  if (!context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.')
    context = new AudioContextClass()
    master = context.createGain()
    master.gain.value = 1
    master.connect(context.destination)
  }
  if (context.state === 'suspended') context.resume()
  return context
}

function tone(frequency, type, gain, destination, detune = 0) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  oscillator.detune.value = detune
  envelope.gain.value = gain
  oscillator.connect(envelope)
  envelope.connect(destination)
  oscillator.start()
  return [oscillator, envelope]
}

function stopNodes() {
  demoNodes.forEach((node) => {
    try { node.stop?.() } catch { /* already stopped */ }
    try { node.disconnect() } catch { /* already disconnected */ }
  })
  demoNodes = []
  demoOscillators = []
  demoGain = undefined
}

export function startDemo({ volume = 0.45, speed = 33, pitch = 0 } = {}) {
  const ctx = getContext()
  stopDemo()
  demoPaused = false
  demoGain = ctx.createGain()
  demoGain.gain.value = volume
  demoGain.connect(master)

  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 820
  lowpass.Q.value = 0.7
  lowpass.connect(demoGain)

  // A deliberately simple, original lo-fi bed: warm chord tones, a soft sub pulse,
  // and a little filtered noise. No external audio or media asset is required.
  const rate = (speed / 33) * (1 + pitch / 100)
  const chord = demoFrequencies.slice(0, 4)
  chord.forEach((frequency, index) => {
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    oscillator.type = index === 0 ? 'triangle' : 'sine'
    oscillator.frequency.value = frequency * rate
    oscillator.detune.value = index % 2 ? -4 : 4
    envelope.gain.value = index === 0 ? 0.12 : 0.035
    oscillator.connect(envelope)
    envelope.connect(lowpass)
    oscillator.start()
    demoOscillators.push(oscillator)
    demoNodes.push(oscillator, envelope)
  })
  const pulse = ctx.createOscillator()
  const pulseGain = ctx.createGain()
  pulse.type = 'sine'
  pulse.frequency.value = 55 * rate
  pulseGain.gain.value = 0.08
  pulse.connect(pulseGain)
  pulseGain.connect(lowpass)
  pulse.start()
  demoOscillators.push(pulse)
  demoNodes.push(pulse, pulseGain, lowpass, demoGain)

  demoStartedAt = Date.now()
  demoTimer = window.setInterval(() => { demoElapsed = (Date.now() - demoStartedAt) / 1000 }, 250)
}

export function stopDemo() {
  if (demoTimer) window.clearInterval(demoTimer)
  demoTimer = undefined
  if (demoStartedAt) demoElapsed = (Date.now() - demoStartedAt) / 1000
  demoStartedAt = 0
  demoPaused = false
  stopNodes()
}

export function pauseDemo() {
  if (!demoStartedAt || !context) return
  demoElapsed = (Date.now() - demoStartedAt) / 1000
  demoStartedAt = 0
  if (demoTimer) window.clearInterval(demoTimer)
  demoTimer = undefined
  demoPaused = true
  context.suspend()
}

export async function resumeDemo() {
  if (!demoPaused || !context) return false
  await context.resume()
  demoStartedAt = Date.now() - demoElapsed * 1000
  demoPaused = false
  demoTimer = window.setInterval(() => { demoElapsed = (Date.now() - demoStartedAt) / 1000 }, 250)
  return true
}

export function setDemoVolume(value) {
  if (demoGain && context) demoGain.gain.setTargetAtTime(value, context.currentTime, 0.04)
  if (master && context) master.gain.setTargetAtTime(1, context.currentTime, 0.04)
}

export function setFxEnabled(value) {
  fxEnabled = value
  if (!value) {
    const shouldResume = crackleRequested
    stopCrackle()
    crackleRequested = shouldResume
  }
  else if (crackleRequested) {
    startCrackle()
  }
}

export function setDemoSpeed(value, pitch = 0, ramp = 0.08) {
  if (!context || !demoOscillators.length) return
  const rate = (value / 33) * (1 + pitch / 100)
  demoOscillators.forEach((oscillator, index) => {
    oscillator.frequency.setTargetAtTime(demoFrequencies[index] * rate, context.currentTime, ramp)
  })
}

export function getDemoElapsed() {
  return demoStartedAt ? (Date.now() - demoStartedAt) / 1000 : demoElapsed
}

export function playNeedleClick() {
  playTonearmCue()
}

function makeNoiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  let pink = 0
  for (let index = 0; index < samples.length; index += 1) {
    const white = Math.random() * 2 - 1
    pink += (white - pink) * 0.075
    samples[index] = pink * 3.2
  }
  return buffer
}

function scheduleCracklePop() {
  if (!fxEnabled || !crackleRequested || !context || !crackleOutput) return
  const ctx = context
  const source = ctx.createBufferSource()
  const envelope = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  source.buffer = makeNoiseBuffer(ctx, 0.028)
  filter.type = 'bandpass'
  filter.frequency.value = 2400
  filter.Q.value = 0.8
  envelope.gain.setValueAtTime(0.0001, ctx.currentTime)
  envelope.gain.exponentialRampToValueAtTime(0.018 + Math.random() * 0.035, ctx.currentTime + 0.0015)
  envelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.024)
  source.connect(filter)
  filter.connect(envelope)
  envelope.connect(crackleOutput)
  source.onended = () => {
    source.disconnect()
    filter.disconnect()
    envelope.disconnect()
  }
  source.start()
  cracklePopTimer = window.setTimeout(scheduleCracklePop, 260 + Math.random() * 1500)
}

export function startCrackle(level = 0.22, { rpm = 33, worn = false } = {}) {
  crackleRequested = true
  if (!fxEnabled) return
  const ctx = getContext()
  if (!crackleSource) {
    const source = ctx.createBufferSource()
    const bandpass = ctx.createBiquadFilter()
    const shelf = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = makeNoiseBuffer(ctx, 4)
    source.loop = true
    bandpass.type = 'bandpass'
    bandpass.frequency.value = 2400
    bandpass.Q.value = 0.45
    shelf.type = 'highshelf'
    shelf.frequency.value = 5200
    shelf.gain.value = 2
    gain.gain.value = 0.0001
    source.connect(bandpass)
    bandpass.connect(shelf)
    shelf.connect(gain)
    gain.connect(master)
    source.start()
    crackleSource = source
    crackleGain = gain
    crackleOutput = shelf
  }
  if (crackleStopTimer) window.clearTimeout(crackleStopTimer)
  setCrackleLevel(level, { rpm, worn })
  if (!cracklePopTimer) scheduleCracklePop()
}

export function stopCrackle() {
  crackleRequested = false
  if (cracklePopTimer) window.clearTimeout(cracklePopTimer)
  cracklePopTimer = undefined
  if (crackleStopTimer) window.clearTimeout(crackleStopTimer)
  if (!crackleSource || !context) return
  const source = crackleSource
  const gain = crackleGain
  gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.035)
  crackleStopTimer = window.setTimeout(() => {
    if (crackleSource !== source) return
    try { source.stop() } catch { /* source may already have stopped */ }
    source.disconnect()
    gain.disconnect()
    crackleOutput?.disconnect()
    crackleSource = undefined
    crackleGain = undefined
    crackleOutput = undefined
  }, 220)
}

export function setCrackleLevel(level = 0.22, { rpm = 33, worn = false } = {}) {
  if (!crackleGain || !context) return
  const intensity = Math.max(0, Math.min(1, level)) * (rpm === 45 ? 1.35 : 1) * (worn ? 1.7 : 1)
  crackleGain.gain.setTargetAtTime(Math.max(0.0001, intensity * 0.035), context.currentTime, 0.12)
}

export function playNeedleDrop() {
  if (!fxEnabled) return
  const ctx = getContext()
  const oscillator = ctx.createOscillator()
  const thud = ctx.createGain()
  const transient = ctx.createBufferSource()
  const transientFilter = ctx.createBiquadFilter()
  const transientGain = ctx.createGain()
  const rush = ctx.createBufferSource()
  const rushFilter = ctx.createBiquadFilter()
  const rushGain = ctx.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(130, ctx.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.19)
  thud.gain.setValueAtTime(0.0001, ctx.currentTime)
  thud.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.012)
  thud.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28)
  oscillator.connect(thud)
  thud.connect(master)
  oscillator.start()
  oscillator.stop(ctx.currentTime + 0.3)

  transient.buffer = makeNoiseBuffer(ctx, 0.16)
  transientFilter.type = 'bandpass'
  transientFilter.frequency.value = 3200
  transientFilter.Q.value = 0.75
  transientGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  transientGain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.003)
  transientGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16)
  transient.connect(transientFilter)
  transientFilter.connect(transientGain)
  transientGain.connect(master)
  transient.start()

  rush.buffer = makeNoiseBuffer(ctx, 0.22)
  rushFilter.type = 'bandpass'
  rushFilter.frequency.setValueAtTime(700, ctx.currentTime)
  rushFilter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.18)
  rushGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  rushGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.02)
  rushGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22)
  rush.connect(rushFilter)
  rushFilter.connect(rushGain)
  rushGain.connect(master)
  rush.start()
}

export function playTonearmCue(lowering = true) {
  if (!fxEnabled) return
  const ctx = getContext()
  const [oscillator, envelope] = tone(lowering ? 920 : 680, 'triangle', 0.11, master)
  envelope.gain.setTargetAtTime(0.0001, ctx.currentTime + 0.009, 0.016)
  oscillator.stop(ctx.currentTime + 0.075)
}

function playMotorSweep(startFrequency, endFrequency, duration, direction = 1) {
  if (!fxEnabled) return
  const ctx = getContext()
  const oscillator = ctx.createOscillator()
  const lowpass = ctx.createBiquadFilter()
  const envelope = ctx.createGain()
  const rush = ctx.createBufferSource()
  const rushFilter = ctx.createBiquadFilter()
  const rushEnvelope = ctx.createGain()
  oscillator.type = 'sawtooth'
  oscillator.frequency.setValueAtTime(startFrequency, ctx.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, ctx.currentTime + duration)
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 520
  envelope.gain.setValueAtTime(0.0001, ctx.currentTime)
  envelope.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.12)
  envelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
  oscillator.connect(lowpass)
  lowpass.connect(envelope)
  envelope.connect(master)
  oscillator.start()
  oscillator.stop(ctx.currentTime + duration + 0.02)

  rush.buffer = makeNoiseBuffer(ctx, duration)
  rushFilter.type = 'bandpass'
  rushFilter.frequency.setValueAtTime(direction > 0 ? 350 : 2600, ctx.currentTime)
  rushFilter.frequency.exponentialRampToValueAtTime(direction > 0 ? 2600 : 350, ctx.currentTime + duration)
  rushEnvelope.gain.setValueAtTime(0.0001, ctx.currentTime)
  rushEnvelope.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.1)
  rushEnvelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
  rush.connect(rushFilter)
  rushFilter.connect(rushEnvelope)
  rushEnvelope.connect(master)
  rush.start()
}

export function playMotorStart(rpm = 33) {
  playMotorSweep(36, rpm === 45 ? 275 : 210, 0.9, 1)
}

export function playMotorStop(rpm = 33) {
  playMotorSweep(rpm === 45 ? 275 : 210, 32, 0.75, -1)
}

export function rampPlaybackRate(audio, targetRate, duration = 0.8) {
  if (!audio) return
  if (rateAnimation) cancelAnimationFrame(rateAnimation)
  const from = audio.playbackRate
  const startedAt = performance.now()
  const tick = (now) => {
    const progress = Math.min(1, (now - startedAt) / (duration * 1000))
    const eased = progress * progress * (3 - 2 * progress)
    audio.playbackRate = from + (targetRate - from) * eased
    if (progress < 1) rateAnimation = requestAnimationFrame(tick)
    else rateAnimation = 0
  }
  rateAnimation = requestAnimationFrame(tick)
}

export function disposeAudio() {
  stopDemo()
  stopCrackle()
  if (crackleStopTimer) window.clearTimeout(crackleStopTimer)
  if (context && context.state !== 'closed') context.close()
  context = undefined
  master = undefined
}
