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

export function useUnifiedPlayer() {
  const [activeSource, setActiveSource] = useState('demo')
  const [isPlaying, setIsPlaying] = useState(false)
  const [powered, setPowered] = useState(true)
  const [cueDown, setCueDown] = useState(false)
  const [volume, setVolume] = useState(0.65)
  const [speed, setSpeed] = useState(33)
  const [pitch, setPitch] = useState(0)
  const [worn, setWorn] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [playingURI, setPlayingURI] = useState('')
  const [playingTitle, setPlayingTitle] = useState('')
  const [playingArtwork, setPlayingArtwork] = useState('')
  const [error, setError] = useState('')

  const audioRef = useRef(null)
  const controllersRef = useRef({ youtube: null, spotify: null })
  const activeSourceRef = useRef(activeSource)
  const playingRef = useRef(false)
  const poweredRef = useRef(powered)
  const cueDownRef = useRef(cueDown)
  const volumeRef = useRef(volume)
  const speedRef = useRef(speed)
  const pitchRef = useRef(pitch)
  const wornRef = useRef(worn)
  const demoPausedRef = useRef(false)
  const demoSpinDownRef = useRef(false)
  const spinDownTimerRef = useRef(0)
  const providerPauseTimerRef = useRef(0)

  activeSourceRef.current = activeSource
  poweredRef.current = powered
  cueDownRef.current = cueDown
  volumeRef.current = volume
  speedRef.current = speed
  pitchRef.current = pitch
  wornRef.current = worn

  const updatePlaying = useCallback((next, metadata = {}) => {
    const wasPlaying = playingRef.current
    if (next && !wasPlaying) {
      playMotorStart(speedRef.current)
      playNeedleDrop()
      startCrackle(0.2, { rpm: speedRef.current, worn: wornRef.current })
      setCueDown(true)
      cueDownRef.current = true
    } else if (!next && wasPlaying) {
      playMotorStop(speedRef.current)
      stopCrackle()
      setCueDown(false)
      cueDownRef.current = false
    }

    playingRef.current = next
    setIsPlaying(next)
    if (metadata.uri !== undefined) setPlayingURI(metadata.uri || '')
    if (metadata.title !== undefined) setPlayingTitle(metadata.title || '')
    if (metadata.artwork !== undefined) setPlayingArtwork(metadata.artwork || '')
  }, [])

  const stopCurrentSource = useCallback((source) => {
    window.clearTimeout(spinDownTimerRef.current)
    window.clearTimeout(providerPauseTimerRef.current)
    spinDownTimerRef.current = 0
    providerPauseTimerRef.current = 0

    if (source === 'demo') {
      stopDemo()
      demoPausedRef.current = false
      demoSpinDownRef.current = false
    } else if (source === 'radio' && audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current.removeAttribute('src')
      audioRef.current.load()
    } else {
      const controller = controllersRef.current[source]
      if (source === 'youtube') controller?.stopVideo?.()
      else controller?.pause?.()
    }
    updatePlaying(false, { uri: '', title: '', artwork: '' })
  }, [updatePlaying])

  const selectSource = useCallback((nextSource, { restart = false } = {}) => {
    if (!['demo', 'radio', 'youtube', 'spotify'].includes(nextSource)) return
    if (activeSourceRef.current !== nextSource || restart) {
      stopCurrentSource(activeSourceRef.current)
      activeSourceRef.current = nextSource
      setActiveSource(nextSource)
      setElapsed(0)
      setError('')
    }
  }, [stopCurrentSource])

  const registerController = useCallback((source, controller) => {
    if (source !== 'youtube' && source !== 'spotify') return () => {}
    controllersRef.current[source] = controller
    return () => {
      if (controllersRef.current[source] === controller) controllersRef.current[source] = null
    }
  }, [])

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio
    const onTimeUpdate = () => setElapsed(audio.currentTime || 0)
    const onPlay = () => updatePlaying(true)
    const onPause = () => {
      if (activeSourceRef.current === 'radio') updatePlaying(false)
    }
    const onEnded = () => {
      setElapsed(0)
      updatePlaying(false)
    }
    const onError = () => {
      if (activeSourceRef.current === 'radio') {
        setError('This station could not be played. It may be offline or blocked by your browser.')
        updatePlaying(false)
      }
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    return () => {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      window.clearTimeout(spinDownTimerRef.current)
      window.clearTimeout(providerPauseTimerRef.current)
    }
  }, [updatePlaying])

  useEffect(() => () => {
    disposeAudio()
  }, [])

  useEffect(() => {
    if (!isPlaying || activeSource !== 'demo') return undefined
    const timer = window.setInterval(() => setElapsed(getDemoElapsed()), 300)
    return () => window.clearInterval(timer)
  }, [activeSource, isPlaying])

  const play = useCallback(async (url) => {
    if (!poweredRef.current) {
      setError('Turn the power switch on before playing.')
      return
    }
    const source = activeSourceRef.current
    setError('')
    window.clearTimeout(spinDownTimerRef.current)
    window.clearTimeout(providerPauseTimerRef.current)
    spinDownTimerRef.current = 0
    providerPauseTimerRef.current = 0

    if (source === 'demo') {
      if (demoSpinDownRef.current) {
        setDemoVolume(volumeRef.current)
        setDemoSpeed(speedRef.current, pitchRef.current, 0.1)
        demoSpinDownRef.current = false
      } else if (demoPausedRef.current) {
        setDemoVolume(volumeRef.current)
        await resumeDemo()
        demoPausedRef.current = false
      } else if (!playingRef.current) {
        startDemo({ volume: volumeRef.current, speed: speedRef.current, pitch: pitchRef.current })
      }
      updatePlaying(true)
      return
    }

    if (source === 'radio') {
      if (!url) {
        setError('Choose a radio station first.')
        return
      }
      const audio = audioRef.current
      const resolvedUrl = new URL(url, window.location.href).href
      if (audio.src !== resolvedUrl) {
        audio.src = resolvedUrl
        audio.volume = volumeRef.current
        audio.playbackRate = (speedRef.current / 33) * (1 + pitchRef.current / 100)
      }
      try {
        await audio.play()
      } catch {
        setError('This station did not start. It may be offline or blocked by your browser.')
      }
      return
    }

    const controller = controllersRef.current[source]
    if (!controller) {
      setError(source === 'spotify' ? 'Load a Spotify link before playing.' : 'Load a YouTube video or playlist before playing.')
      return
    }
    if (source === 'youtube') controller.playVideo?.()
    else controller.play?.()
  }, [updatePlaying])

  const pause = useCallback(() => {
    const source = activeSourceRef.current
    window.clearTimeout(spinDownTimerRef.current)
    window.clearTimeout(providerPauseTimerRef.current)
    spinDownTimerRef.current = 0
    providerPauseTimerRef.current = 0

    if (source === 'demo') {
      if (!playingRef.current) return
      setDemoVolume(0)
      demoSpinDownRef.current = true
      spinDownTimerRef.current = window.setTimeout(() => {
        pauseDemo()
        demoPausedRef.current = true
        demoSpinDownRef.current = false
        spinDownTimerRef.current = 0
      }, 700)
    } else if (source === 'radio') {
      const audio = audioRef.current
      if (audio) {
        rampPlaybackRate(audio, 1, 0.45)
        spinDownTimerRef.current = window.setTimeout(() => {
          audio.pause()
          spinDownTimerRef.current = 0
        }, 470)
      }
    } else if (source === 'youtube') {
      controllersRef.current.youtube?.pauseVideo?.()
    } else {
      controllersRef.current.spotify?.pause?.()
    }
    updatePlaying(false)
  }, [updatePlaying])

  const togglePlayback = useCallback((url) => {
    const source = activeSourceRef.current
    const controller = controllersRef.current[source]
    if (source === 'spotify' && controller?.togglePlay) {
      return Promise.resolve(controller.togglePlay())
    }
    if (playingRef.current) {
      pause()
      return Promise.resolve()
    }
    return play(url)
  }, [pause, play])

  const stop = useCallback(() => {
    const source = activeSourceRef.current
    stopCurrentSource(source)
    setElapsed(0)
    setError('')
  }, [stopCurrentSource])

  const reportProviderPlayback = useCallback((source, isPaused, metadata = {}) => {
    if (source !== activeSourceRef.current) return
    if (metadata.uri !== undefined) setPlayingURI(metadata.uri || '')
    if (metadata.title !== undefined) setPlayingTitle(metadata.title || '')
    if (metadata.artwork !== undefined) setPlayingArtwork(metadata.artwork || '')

    if (!isPaused) {
      window.clearTimeout(providerPauseTimerRef.current)
      providerPauseTimerRef.current = 0
      updatePlaying(true)
      return
    }

    window.clearTimeout(providerPauseTimerRef.current)
    providerPauseTimerRef.current = window.setTimeout(() => {
      providerPauseTimerRef.current = 0
      if (activeSourceRef.current === source) updatePlaying(false)
    }, source === 'spotify' ? 350 : 0)
  }, [updatePlaying])

  const reportProviderError = useCallback((source, message) => {
    if (source !== activeSourceRef.current) return
    setError(message)
    updatePlaying(false)
  }, [updatePlaying])

  const changeVolume = useCallback((value) => {
    volumeRef.current = value
    setVolume(value)
    setDemoVolume(value)
    if (audioRef.current) audioRef.current.volume = value
  }, [])

  const changeSpeed = useCallback((value) => {
    speedRef.current = value
    setSpeed(value)
    setDemoSpeed(value, pitchRef.current)
    setCrackleLevel(0.2, { rpm: value, worn: wornRef.current })
    if (audioRef.current) {
      const rate = (value / 33) * (1 + pitchRef.current / 100)
      if (playingRef.current) rampPlaybackRate(audioRef.current, rate, 0.18)
      else audioRef.current.playbackRate = rate
    }
  }, [])

  const changePitch = useCallback((value) => {
    pitchRef.current = value
    setPitch(value)
    setDemoSpeed(speedRef.current, value)
    if (audioRef.current) {
      const rate = (speedRef.current / 33) * (1 + value / 100)
      if (playingRef.current) rampPlaybackRate(audioRef.current, rate, 0.12)
      else audioRef.current.playbackRate = rate
    }
  }, [])

  const changeWear = useCallback((value) => {
    wornRef.current = value
    setWorn(value)
    setCrackleLevel(0.2, { rpm: speedRef.current, worn: value })
  }, [])

  const toggleCue = useCallback(() => {
    const next = !cueDownRef.current
    cueDownRef.current = next
    setCueDown(next)
    playTonearmCue(next)
    if (next && !playingRef.current) playNeedleDrop()
  }, [])

  const togglePower = useCallback(() => {
    if (poweredRef.current) {
      stop()
      poweredRef.current = false
      setPowered(false)
    } else {
      poweredRef.current = true
      setPowered(true)
    }
  }, [stop])

  return {
    activeSource,
    isPlaying,
    playing: isPlaying,
    powered,
    cueDown,
    volume,
    speed,
    pitch,
    worn,
    elapsed,
    playingURI,
    playingTitle,
    playingArtwork,
    error,
    play,
    pause,
    stop,
    togglePlayback,
    selectSource,
    registerController,
    reportProviderPlayback,
    reportProviderError,
    changeVolume,
    changeSpeed,
    changePitch,
    changeWear,
    toggleCue,
    togglePower,
  }
}
