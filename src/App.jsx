import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import TurntableConsole from './components/TurntableConsole.jsx'
import { useUnifiedPlayer } from './hooks/useUnifiedPlayer.js'
import { searchStations, stationsAtLocation, stationsNear } from './services/radioBrowser.js'
import { parseYouTubeInput, searchYouTube } from './services/youtube.js'
import { fetchSpotifyMetadata, getSpotifyUri } from './services/spotify.js'
import { setFxEnabled } from './audio/vinylAudioFx.js'

const SOURCES = ['demo', 'radio', 'youtube', 'spotify']

function uriLabel(uri) {
  return uri?.split(':').pop() || ''
}

export default function App() {
  const player = useUnifiedPlayer()
  const [stations, setStations] = useState([])
  const [stationLoading, setStationLoading] = useState(false)
  const [stationError, setStationError] = useState('')
  const [activeStation, setActiveStation] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [youtubeMedia, setYoutubeMedia] = useState({ videoId: '', playlistId: '' })
  const [youtubeResults, setYoutubeResults] = useState([])
  const [youtubeError, setYoutubeError] = useState('')
  const [spotifyUri, setSpotifyUri] = useState('')
  const [spotifyError, setSpotifyError] = useState('')
  const [spotifyMetadata, setSpotifyMetadata] = useState(null)
  const [spotifyMetadataError, setSpotifyMetadataError] = useState('')
  const [fxEnabled, setFxEnabledState] = useState(true)
  const spotifyLoadRef = useRef(0)
  const youtubeKey = import.meta.env.VITE_YOUTUBE_API_KEY || ''
  const source = player.activeSource

  const sourceName = useMemo(() => {
    if (player.playingTitle) return player.playingTitle
    if (source === 'radio') return activeStation?.name || 'Radio Browser'
    if (source === 'youtube') {
      if (youtubeMedia.playlistId) return 'YouTube playlist'
      return youtubeMedia.videoId ? 'YouTube video' : 'YouTube'
    }
    if (source === 'spotify') return uriLabel(player.playingURI) || spotifyMetadata?.title || 'Spotify'
    return 'Slow Hours, Vol. 01'
  }, [activeStation, player.playingTitle, player.playingURI, source, spotifyMetadata, youtubeMedia])

  const artwork = useMemo(() => {
    if (player.playingArtwork) return player.playingArtwork
    if (source === 'radio') return activeStation?.favicon || ''
    if (source === 'youtube' && youtubeMedia.videoId) return `https://img.youtube.com/vi/${encodeURIComponent(youtubeMedia.videoId)}/hqdefault.jpg`
    if (source === 'spotify') return spotifyMetadata?.artwork || ''
    return ''
  }, [activeStation, player.playingArtwork, source, spotifyMetadata, youtubeMedia])

  const changeSource = useCallback((next) => {
    if (!SOURCES.includes(next)) return
    player.selectSource(next)
    if (next !== source) {
      setYoutubeError('')
      setSpotifyError('')
      if (next === 'radio') {
        setActiveStation(null)
        setStationError('')
        setStations([])
      }
    }
  }, [player.selectSource, source])

  useEffect(() => {
    setFxEnabled(fxEnabled)
  }, [fxEnabled])

  const runStationSearch = useCallback(async ({ query = '', country = '' } = {}) => {
    setStationLoading(true)
    setStationError('')
    try {
      const results = await searchStations({ query, country })
      setStations(results)
      if (!results.length) setStationError('No stations found. Try a broader name or a different country.')
    } catch (error) {
      setStations([])
      setStationError(error.message || 'Could not reach Radio Browser. Check your connection and try again.')
    } finally {
      setStationLoading(false)
    }
  }, [])

  const runLocationSearch = useCallback(async (location) => {
    setStationLoading(true)
    setStationError('')
    try {
      const results = await stationsAtLocation(location)
      setStations(results)
      if (!results.length) setStationError('No stations found near that place. Try a broader area or station name.')
    } catch (error) {
      setStations([])
      setStationError(error.message || 'Could not search that location. Try a station or country name.')
    } finally {
      setStationLoading(false)
    }
  }, [])

  const useLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStationError('Location is not supported here. Search by station or place instead.')
      return
    }
    setLocationLoading(true)
    setStationError('')
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const results = await stationsNear({ latitude: coords.latitude, longitude: coords.longitude })
        setStations(results)
        if (!results.length) setStationError('No nearby stations found. Try a manual place or station search.')
      } catch (error) {
        setStationError(error.message || 'Nearby stations could not be loaded.')
      } finally {
        setLocationLoading(false)
      }
    }, (error) => {
      setLocationLoading(false)
      setStationError(error.code === error.PERMISSION_DENIED
        ? 'Location permission was denied. You can still search manually.'
        : 'Could not determine your location. You can still search manually.')
    }, { timeout: 10000, maximumAge: 300000 })
  }, [])

  const selectStation = useCallback(async (station) => {
    setActiveStation(station)
    player.selectSource('radio', { restart: true })
    try {
      await player.play(station.url)
    } catch (error) {
      player.reportProviderError('radio', error.message || 'This station could not be played.')
    }
  }, [player.play, player.reportProviderError, player.selectSource])

  const loadYouTube = useCallback((input) => {
    const media = parseYouTubeInput(input)
    if (!media) {
      setYoutubeError('Paste a supported YouTube / YouTube Music video or playlist link.')
      return
    }
    player.selectSource('youtube', { restart: true })
    setYoutubeMedia(media)
    setYoutubeError('')
    setYoutubeResults([])
  }, [player.selectSource])

  const runYouTubeSearch = useCallback(async (query) => {
    setYoutubeError('')
    setYoutubeResults([])
    try {
      const results = await searchYouTube(query, youtubeKey)
      setYoutubeResults(results)
      if (!results.length) setYoutubeError('No videos found for that search.')
    } catch (error) {
      setYoutubeError(error.message || 'YouTube search could not be completed.')
    }
  }, [youtubeKey])

  const loadSpotify = useCallback(async (input) => {
    let uri
    try {
      uri = getSpotifyUri(input)
    } catch (error) {
      setSpotifyError(error.message)
      return
    }

    player.selectSource('spotify', { restart: true })
    setSpotifyUri(uri)
    setSpotifyMetadata(null)
    setSpotifyError('')
    setSpotifyMetadataError('')
    const requestId = ++spotifyLoadRef.current
    try {
      const metadata = await fetchSpotifyMetadata(uri)
      if (requestId === spotifyLoadRef.current) setSpotifyMetadata(metadata)
    } catch {
      if (requestId === spotifyLoadRef.current) {
        setSpotifyMetadataError('Spotify is ready to play, but cover art metadata is unavailable here.')
      }
    }
  }, [player.selectSource])

  const handlePlay = useCallback(() => {
    player.play(source === 'radio' ? activeStation?.url : undefined).catch((error) => {
      player.reportProviderError(source, error.message || 'Playback could not start.')
    })
  }, [activeStation, player.play, player.reportProviderError, source])

  const handleTogglePlayback = useCallback(() => {
    player.togglePlayback(source === 'radio' ? activeStation?.url : undefined).catch((error) => {
      player.reportProviderError(source, error.message || 'Playback could not start.')
    })
  }, [activeStation, player.reportProviderError, player.togglePlayback, source])

  const sourcePanelProps = {
    source,
    onSource: changeSource,
    onDemo: () => changeSource('demo'),
    stations,
    onSearchStations: runStationSearch,
    onSearchLocation: runLocationSearch,
    stationLoading,
    stationError,
    onStationSelect: selectStation,
    activeStation,
    onUseLocation: useLocation,
    locationLoading,
    onYouTube: loadYouTube,
    youtubeError,
    youtubeResults,
    onSearchYouTube: runYouTubeSearch,
    onSpotify: loadSpotify,
    spotifyError,
    spotifyMetadataError,
    spotifyLoaded: Boolean(spotifyUri),
  }

  return (
    <TurntableConsole
      player={player}
      sourceName={sourceName}
      artwork={artwork}
      fxEnabled={fxEnabled}
      onFxEnabled={setFxEnabledState}
      spotifyUri={spotifyUri}
      youtubeMedia={youtubeMedia}
      sourcePanelProps={sourcePanelProps}
      onPlay={handlePlay}
      onTogglePlayback={handleTogglePlayback}
    />
  )
}
