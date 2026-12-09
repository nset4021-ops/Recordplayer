import { useEffect, useRef } from 'react'
import { ExternalLink, Music2, Youtube } from 'lucide-react'

let youtubeApiPromise

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady
    const timer = window.setTimeout(() => reject(new Error('YouTube player API did not load. Check your connection and try again.')), 12000)
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer)
      try {
        if (typeof previousReady === 'function') previousReady()
      } finally {
        resolve(window.YT)
      }
    }

    let script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.onerror = () => {
        window.clearTimeout(timer)
        reject(new Error('YouTube player API could not be loaded.'))
      }
      document.head.appendChild(script)
    }
  }).catch((error) => {
    youtubeApiPromise = undefined
    throw error
  })

  return youtubeApiPromise
}

export default function PlayerFrame({ source, youtubeId, spotifyUrl, station, error, onProviderPlayState, onProviderError }) {
  const youtubeContainerRef = useRef(null)

  useEffect(() => {
    if (source !== 'youtube' || !youtubeId || error || !youtubeContainerRef.current) return undefined
    let cancelled = false
    let player

    loadYouTubeApi().then((api) => {
      if (cancelled || !youtubeContainerRef.current) return
      player = new api.Player(youtubeContainerRef.current, {
        width: '100%',
        height: '100%',
        videoId: youtubeId,
        playerVars: { playsinline: 1, rel: 0, enablejsapi: 1, origin: window.location.origin },
        events: {
          onStateChange: ({ data }) => {
            if (data === api.PlayerState.PLAYING) onProviderPlayState(true)
            else if (data === api.PlayerState.PAUSED || data === api.PlayerState.ENDED) onProviderPlayState(false)
          },
          onError: ({ data }) => onProviderError(`YouTube could not play this video (error ${data}). Try another link.`),
        },
      })
    }).catch((loadError) => {
      if (!cancelled) onProviderError(loadError.message)
    })

    return () => {
      cancelled = true
      if (player) player.destroy()
      onProviderPlayState(false)
    }
  }, [source, youtubeId, error, onProviderPlayState, onProviderError])

  if (error) {
    return <div className="player-placeholder" role="status">
      <div className="placeholder-icon"><ExternalLink size={20} /></div>
      <strong>{error}</strong>
      <span>Try again or choose another source.</span>
    </div>
  }
  if (source === 'radio' && station) {
    return <div className="player-status"><span className="live-dot" />LIVE STREAM <strong>{station.name}</strong><small>Stream playback may depend on station availability and browser CORS/network rules.</small></div>
  }
  if (source === 'youtube' && youtubeId) return <div className="embed-frame" ref={youtubeContainerRef} role="region" aria-label="YouTube player" />
  if (source === 'spotify' && spotifyUrl) return <div className="spotify-frame"><iframe title="Spotify player" src={spotifyUrl} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" /><p><Music2 size={13} /> Playback controls are provided by Spotify.</p></div>
  return (
    <div className="player-placeholder">
      <div className="placeholder-icon">{source === 'youtube' ? <Youtube size={22} /> : source === 'spotify' ? <Music2 size={22} /> : <ExternalLink size={20} />}</div>
      <strong>{source === 'radio' ? 'Choose a station to start listening.' : source === 'youtube' ? 'Add a video to cue it up.' : source === 'spotify' ? 'Paste a Spotify link to load the player.' : 'Your record is on the platter.'}</strong>
      <span>{source === 'demo' ? 'Use the play control to hear the demo.' : 'Your player will appear here.'}</span>
    </div>
  )
}
