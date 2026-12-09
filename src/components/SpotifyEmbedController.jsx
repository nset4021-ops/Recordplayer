import { useEffect, useRef } from 'react'

let spotifyApiPromise
let spotifyIframeApi

function loadSpotifyIframeApi() {
  if (spotifyIframeApi?.createController) return Promise.resolve(spotifyIframeApi)
  if (spotifyApiPromise) return spotifyApiPromise

  spotifyApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onSpotifyIframeApiReady
    const timeout = window.setTimeout(() => reject(new Error('Spotify player API did not load. Check your connection and try again.')), 12000)
    window.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(timeout)
      spotifyIframeApi = api
      try {
        if (typeof previousReady === 'function') previousReady(api)
      } finally {
        resolve(api)
      }
    }

    let script = document.querySelector('script[src="https://open.spotify.com/embed/iframe-api/v1"]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://open.spotify.com/embed/iframe-api/v1'
      script.async = true
      script.onerror = () => {
        window.clearTimeout(timeout)
        reject(new Error('Spotify player API could not be loaded.'))
      }
      document.head.appendChild(script)
    }
  }).catch((error) => {
    spotifyApiPromise = undefined
    throw error
  })

  return spotifyApiPromise
}

function eventData(event) {
  const data = event?.data || event || {}
  const metadata = data.metadata || data.item || data.track || {}
  return {
    uri: data.playingURI || data.uri || metadata.uri || data.playback?.uri,
    title: data.title || metadata.title || metadata.name,
    artwork: data.imageUrl || metadata.imageUrl || metadata.coverArt?.sources?.[0]?.url,
  }
}

export default function SpotifyEmbedController({
  uri,
  registerController,
  onPlayback,
  onError,
  isActive,
}) {
  const mountRef = useRef(null)

  useEffect(() => {
    if (!uri || !mountRef.current) return undefined
    let disposed = false
    let controller
    let unregister = () => {}
    const listeners = []

    const handlePlayback = (event) => {
      const data = event?.data || event || {}
      onPlayback('spotify', Boolean(data.isPaused), eventData(event))
    }
    const handleStarted = (event) => {
      const details = eventData(event)
      onPlayback('spotify', false, details)
    }

    loadSpotifyIframeApi().then((api) => {
      if (disposed || !mountRef.current) return
      api.createController(mountRef.current, { uri }, (embedController) => {
        if (disposed) {
          embedController.destroy?.()
          return
        }
        controller = embedController
        unregister = registerController('spotify', controller)
        listeners.push(['playback_update', handlePlayback], ['playback_started', handleStarted])
        listeners.forEach(([event, listener]) => controller.addListener(event, listener))
      })
    }).catch((error) => {
      if (!disposed) onError('spotify', error.message)
    })

    return () => {
      disposed = true
      listeners.forEach(([event, listener]) => controller?.removeListener?.(event, listener))
      unregister()
      controller?.destroy?.()
    }
  }, [uri, registerController, onPlayback, onError])

  return (
    <div className={`source-player spotify-embed ${uri ? 'source-player-loaded' : ''} ${isActive ? 'source-player-active' : ''}`} aria-label="Spotify playlist player">
      {!uri && <p className="source-player-empty">Paste a Spotify track or playlist URL/URI to load its player.</p>}
      <div className="spotify-controller-host" ref={mountRef} />
      {uri && !isActive && <div className="source-player-lock" role="note">Spotify is paused while another source is selected.</div>}
    </div>
  )
}
