import { useCallback, useEffect, useRef, useState } from 'react'
import { disposeAudio, getDemoElapsed, pauseDemo, resumeDemo, setDemoSpeed, setDemoVolume, startDemo, stopDemo } from '../audio/vinylAudioFx.js'

export function useTurntable() {
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.65)
  const [speed, setSpeed] = useState(33)
  const [elapsed, setElapsed] = useState(0)
  const audioRef = useRef(null)
  const sourceRef = useRef('demo')
  const demoPausedRef = useRef(false)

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
    const onEnded = () => setPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.pause()
      audio.src = ''
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
    }
  }, [])

  useEffect(() => () => disposeAudio(), [])

  const stop = useCallback(() => {
    if (sourceRef.current === 'demo') stopDemo()
    demoPausedRef.current = false
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setPlaying(false)
    setElapsed(0)
  }, [])

  const selectSource = useCallback((source) => {
    stop()
    sourceRef.current = source
  }, [stop])

  const play = useCallback(async (url) => {
    if (sourceRef.current === 'demo') {
      if (demoPausedRef.current) {
        await resumeDemo()
        demoPausedRef.current = false
      } else {
        startDemo({ volume, speed })
      }
      setPlaying(true)
      return
    }
    const audio = audioRef.current
    if (!url || !audio) throw new Error('Choose a playable source first.')
    audio.src = url
    audio.volume = volume
    audio.playbackRate = speed / 33
    await audio.play()
  }, [speed, volume])

  const pause = useCallback(() => {
    if (sourceRef.current === 'demo') {
      pauseDemo()
      demoPausedRef.current = true
    }
    else audioRef.current?.pause()
    setPlaying(false)
  }, [])

  const changeVolume = useCallback((value) => {
    setVolume(value)
    setDemoVolume(value)
    if (audioRef.current) audioRef.current.volume = value
  }, [])

  const changeSpeed = useCallback((value) => {
    setSpeed(value)
    setDemoSpeed(value)
    // Speed changes the synthesized demo pitch and station-stream playback rate.
    // Embedded YouTube/Spotify players retain their provider-controlled speed.
    if (audioRef.current) audioRef.current.playbackRate = value / 33
  }, [])

  return { playing, volume, speed, elapsed, play, pause, stop, selectSource, changeVolume, changeSpeed }
}
