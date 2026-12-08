let context
let master
let demoNodes = []
let demoOscillators = []
let noiseNodes = []
let demoGain
let fxEnabled = true
let demoStartedAt = 0
let demoElapsed = 0
let demoTimer
let demoSpeed = 33
let demoPaused = false
const demoFrequencies = [110, 164.81, 220, 261.63, 55]

function getContext() {
  if (!context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.')
    context = new AudioContextClass()
    master = context.createGain()
    master.gain.value = 0.45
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
  stopNoise()
}

function stopNoise() {
  noiseNodes.forEach((node) => {
    try { node.stop?.() } catch { /* already stopped */ }
    try { node.disconnect() } catch { /* already disconnected */ }
  })
  noiseNodes = []
}

function startNoiseLayer() {
  if (!fxEnabled || !demoGain || !context || noiseNodes.length) return
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.025
  const noise = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const noiseGain = context.createGain()
  noise.buffer = buffer
  noise.loop = true
  filter.type = 'lowpass'
  filter.frequency.value = 1800
  noiseGain.gain.value = 0.12
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(demoGain)
  noise.start()
  noiseNodes = [noise, filter, noiseGain]
}

export function startDemo({ volume = 0.45, speed = 33 } = {}) {
  const ctx = getContext()
  stopDemo()
  demoPaused = false
  demoSpeed = speed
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
  const rate = speed / 33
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

  startNoiseLayer()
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
  if (value) startNoiseLayer()
  else stopNoise()
}

export function setDemoSpeed(value) {
  demoSpeed = value
  if (!context || !demoOscillators.length) return
  const rate = value / 33
  demoOscillators.forEach((oscillator, index) => {
    oscillator.frequency.setTargetAtTime(demoFrequencies[index] * rate, context.currentTime, 0.08)
  })
}

export function getDemoElapsed() {
  return demoStartedAt ? (Date.now() - demoStartedAt) / 1000 : demoElapsed
}

export function playNeedleClick() {
  if (!fxEnabled) return
  try {
    const ctx = getContext()
    const [osc, env] = tone(1050, 'triangle', 0.16, master)
    env.gain.setTargetAtTime(0, ctx.currentTime + 0.015, 0.018)
    osc.stop(ctx.currentTime + 0.09)
  } catch { /* user gesture or browser may block audio */ }
}

export function disposeAudio() {
  stopDemo()
  if (context && context.state !== 'closed') context.close()
  context = undefined
  master = undefined
}
