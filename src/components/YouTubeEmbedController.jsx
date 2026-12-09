import { useEffect, useRef } from 'react'

let youtubeApiPromise

function loadYouTubeIframeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady
    const timeout = window.setTimeout(() => reject(new Error('YouTube player API did not load. Check your connection and try again.')), 12000)
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout)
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
        window.clearTimeout(timeout)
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

export default function YouTubeEmbedController({
  media,
  registerController,
  onPlayback,
  onError,
  isActive,
}) {
  const mountRef = useRef(null)

  useEffect(() => {
    if ((!media?.videoId && !media?.playlistId) || !mountRef.current) return undefined
    let disposed = false
    let player
    let unregister = () => {}
    let endedTimer = 0

    const handleStateChange = ({ data }) => {
      const currentVideo = player?.getVideoData?.() || {}
      const track = {
        uri: currentVideo.video_id || '',
        title: currentVideo.title || '',
        artwork: currentVideo.video_id ? `https://img.youtube.com/vi/${encodeURIComponent(currentVideo.video_id)}/hqdefault.jpg` : '',
      }
      if (data === window.YT.PlayerState.PLAYING) {
        window.clearTimeout(endedTimer)
        onPlayback('youtube', false, track)
      } else if (data === window.YT.PlayerState.PAUSED) {
        window.clearTimeout(endedTimer)
        endedTimer = window.setTimeout(() => {
          const state = player?.getPlayerState?.()
          if (state !== window.YT.PlayerState.PLAYING && state !== window.YT.PlayerState.BUFFERING) {
            onPlayback('youtube', true, track)
          }
        }, 500)
      } else if (data === window.YT.PlayerState.ENDED) {
        window.clearTimeout(endedTimer)
        endedTimer = window.setTimeout(() => {
          const state = player?.getPlayerState?.()
          if (state !== window.YT.PlayerState.PLAYING && state !== window.YT.PlayerState.BUFFERING) {
            onPlayback('youtube', true, track)
          }
        }, 2400)
      }
    }

    loadYouTubeIframeApi().then((api) => {
      if (disposed || !mountRef.current) return
      const playerVars = { playsinline: 1, rel: 0 }
      if (media.playlistId) {
        playerVars.listType = 'playlist'
        playerVars.list = media.playlistId
      }
      player = new api.Player(mountRef.current, {
        width: '100%',
        height: '100%',
        ...(media.videoId ? { videoId: media.videoId } : {}),
        playerVars,
        events: {
          onReady: ({ target }) => {
            if (disposed) return
            unregister = registerController('youtube', target)
          },
          onStateChange: handleStateChange,
          onError: ({ data }) => onError('youtube', `YouTube could not play this selection (error ${data}). Try another link.`),
        },
      })
    }).catch((error) => {
      if (!disposed) onError('youtube', error.message)
    })

    return () => {
      disposed = true
      window.clearTimeout(endedTimer)
      unregister()
      player?.destroy()
    }
  }, [media?.videoId, media?.playlistId, registerController, onPlayback, onError])

  return (
    <div className={`source-player youtube-embed ${(media?.videoId || media?.playlistId) ? 'source-player-loaded' : ''} ${isActive ? 'source-player-active' : ''}`} aria-label="YouTube and YouTube Music player">
      {!media?.videoId && !media?.playlistId && <p className="source-player-empty">Paste a YouTube or YouTube Music track or playlist URL to load its player.</p>}
      <div className="youtube-player-host" ref={mountRef} />
      {(media?.videoId || media?.playlistId) && !isActive && <div className="source-player-lock" role="note">YouTube is paused while another source is selected.</div>}
    </div>
  )
}
