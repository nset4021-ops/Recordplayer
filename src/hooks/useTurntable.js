import { useCallback, useEffect, useRef, useState } from 'react'
import {
  disposeAudio,
  getDemoElapsed,
  pauseDemo,
  playMotorStart,
  playMotorStop,
  playNeedleDrop,
  playTonearmCue,
  rampPlaybackRate,
  resumeDemo,
  setCrackleLevel,
  setDemoSpeed,
  setDemoVolume,
  startCrackle,
  startDemo,
  stopCrackle,
  stopDemo,
} from '../audio/vinylAudioFx.js'

export function useTurntable() {
  const [playing, setPlaying] = useState(false)
  const [powered, setPowered] = useState(true)
  const [cueDown, setCueDown] = useState(false)
  const [worn, setWorn] = useState(false)
  const [volume, setVolume] = useState(0.65)
  const [speed, setSpeed] = useState(33)
  const [pitch, setPitch] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const audioRef = useRef(null)
  const speedRef = useRef(speed)
  const wornRef = useRef(worn)
  const sourceRef = useRef('demo')
  const demoPausedRef = useRef(false)
  const spinDownTimerRef = useRef(0)
  const providerPlayingRef = useRef(false)
  const rate = (speed / 33) * (1 + pitch / 100)
  speedRef.current = speed
  wornRef.current = worn

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (sourceRef.current === 'demo' && playing) setElapsed(getDemoElapsed())
      else if (audioRef.current && playing) setElapsed(audioRef.current.currentTime || 0)
    }, 500)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      setPlaying(false)
      setElapsed(0)
      playMotorStop(speedRef.current)
      stopCrackle()
      setCueDown(false)
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.pause()
      audio.src = ''
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      window.clearTimeout(spinDownTimerRef.current)
    }
  }, [])

  useEffect(() => () => disposeAudio(), [])

  const stop = useCallback(() => {
    window.clearTimeout(spinDownTimerRef.current)
    spinDownTimerRef.current = 0
    if (playing) playMotorStop(speed)
    if (cueDown) playTonearmCue(false)
    stopCrackle()
    if (sourceRef.current === 'demo') stopDemo()
    if (audioRef.current) {
      rampPlaybackRate(audioRef.current, 1, 0.25)
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    demoPausedRef.current = false
    providerPlayingRef.current = false
    setPlaying(false)
    setElapsed(0)
    setCueDown(false)
  }, [cueDown, playing, speed])

  const selectSource = useCallback((source) => {
    stop()
    sourceRef.current = source
  }, [stop])

  const play = useCallback(async (url) => {
    if (!powered) throw new Error('Turn the power switch on before playing.')
    const isDemo = sourceRef.current === 'demo'
    const audio = audioRef.current
    if (!isDemo && (!url || !audio)) throw new Error('Choose a playable source first.')
    const wasDemoSpinningDown = isDemo && Boolean(spinDownTimerRef.current) && !demoPausedRef.current
    window.clearTimeout(spinDownTimerRef.current)
    spinDownTimerRef.current = 0
    if (!cueDown) {
      playTonearmCue(true)
      playNeedleDrop()
    }
    setCueDown(true)
    playMotorStart(speed)
    startCrackle(0.2, { rpm: speed, worn })
    if (isDemo) {
      if (wasDemoSpinningDown) {
        setDemoVolume(volume)
        setDemoSpeed(speed, pitch, 0.12)
        setPlaying(true)
        return
      }
      if (demoPausedRef.current) {
        setDemoVolume(volume)
        await resumeDemo()
        demoPausedRef.current = false
        setDemoSpeed(speed, pitch, 0.45)
      } else {
        startDemo({ volume, speed: 33, pitch: 0 })
        setDemoSpeed(speed, pitch, 0.45)
      }
      setPlaying(true)
      return
    }
    const resolvedUrl = new URL(url, window.location.href).href
    if (audio.src !== resolvedUrl) audio.src = resolvedUrl
    audio.volume = volume
    audio.playbackRate = 1
    await audio.play()
    rampPlaybackRate(audio, rate, 0.9)
  }, [cueDown, pitch, powered, rate, speed, volume, worn])

  const pause = useCallback(() => {
    playMotorStop(speed)
    stopCrackle()
    setPlaying(false)
    if (sourceRef.current === 'demo') {
      setDemoVolume(0)
      spinDownTimerRef.current = window.setTimeout(() => {
        pauseDemo()
        demoPausedRef.current = true
        spinDownTimerRef.current = 0
      }, 700)
    } else if (audioRef.current) {
      rampPlaybackRate(audioRef.current, 1, 0.7)
      spinDownTimerRef.current = window.setTimeout(() => {
        audioRef.current?.pause()
        spinDownTimerRef.current = 0
      }, 720)
    }
  }, [speed])

  const changeVolume = useCallback((value) => {
    setVolume(value)
    setDemoVolume(value)
    if (audioRef.current) audioRef.current.volume = value
  }, [])

  const changeSpeed = useCallback((value) => {
    setSpeed(value)
    setDemoSpeed(value, pitch)
    const nextRate = (value / 33) * (1 + pitch / 100)
    setCrackleLevel(0.2, { rpm: value, worn })
    if (audioRef.current) {
      if (playing) rampPlaybackRate(audioRef.current, nextRate, 0.18)
      else audioRef.current.playbackRate = nextRate
    }
  }, [pitch, playing, worn])

  const changePitch = useCallback((value) => {
    setPitch(value)
    setDemoSpeed(speed, value)
    const nextRate = (speed / 33) * (1 + value / 100)
    if (audioRef.current) {
      if (playing) rampPlaybackRate(audioRef.current, nextRate, 0.12)
      else audioRef.current.playbackRate = nextRate
    }
  }, [playing, speed])

  const toggleCue = useCallback(() => {
    setCueDown((wasDown) => {
      playTonearmCue(!wasDown)
      if (!wasDown) playNeedleDrop()
      return !wasDown
    })
  }, [])

  const changeWear = useCallback((value) => {
    setWorn(value)
    setCrackleLevel(0.2, { rpm: speed, worn: value })
  }, [speed])

  const syncProviderPlayback = useCallback((isPlaying) => {
    if (isPlaying && !providerPlayingRef.current) {
      playMotorStart(speedRef.current)
      startCrackle(0.2, { rpm: speedRef.current, worn: wornRef.current })
      setCueDown(true)
    } else if (!isPlaying && providerPlayingRef.current) {
      playMotorStop(speedRef.current)
      stopCrackle()
      setCueDown(false)
    }
    providerPlayingRef.current = isPlaying
    setPlaying(isPlaying)
  }, [])

  const togglePower = useCallback(() => {
    if (powered) {
      stop()
      setPowered(false)
    } else {
      setPowered(true)
    }
  }, [powered, stop])

  return {
    playing,
    powered,
    cueDown,
    volume,
    speed,
    pitch,
    worn,
    elapsed,
    play,
    pause,
    stop,
    selectSource,
    changeVolume,
    changeSpeed,
    changePitch,
    toggleCue,
    togglePower,
    changeWear,
    syncProviderPlayback,
  }
}
