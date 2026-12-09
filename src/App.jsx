import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AudioLines, CircleHelp, Headphones, Radio, Sparkles } from 'lucide-react'
import Turntable from './components/Turntable.jsx'
import SourcePanel from './components/SourcePanel.jsx'
import PlayerFrame from './components/PlayerFrame.jsx'
import { useTurntable } from './hooks/useTurntable.js'
import { searchStations, stationsAtLocation, stationsNear } from './services/radioBrowser.js'
import { getYouTubeId, searchYouTube } from './services/youtube.js'
import { fetchSpotifyMetadata, spotifyEmbedUrl } from './services/spotify.js'
import { playNeedleClick, setFxEnabled } from './audio/vinylAudioFx.js'

const SOURCES = ['demo', 'radio', 'youtube', 'spotify']

export default function App() {
  const [source, setSource] = useState('demo')
  const [stations, setStations] = useState([])
  const [stationLoading, setStationLoading] = useState(false)
  const [stationError, setStationError] = useState('')
  const [activeStation, setActiveStation] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [youtubeId, setYoutubeId] = useState('')
  const [youtubeResults, setYoutubeResults] = useState([])
  const [youtubeError, setYoutubeError] = useState('')
  const [spotifyUrl, setSpotifyUrl] = useState('')
  const [spotifyError, setSpotifyError] = useState('')
  const [spotifyMetadata, setSpotifyMetadata] = useState(null)
  const [spotifyMetadataError, setSpotifyMetadataError] = useState('')
  const [playbackError, setPlaybackError] = useState('')
  const [fxOn, setFxOn] = useState(true)
  const spotifyLoadRef = useRef(0)
  const turntable = useTurntable()
  const youtubeKey = import.meta.env.VITE_YOUTUBE_API_KEY || ''
  const handleProviderError = useCallback((message) => setPlaybackError(message), [])

  const sourceName = useMemo(() => {
    if (source === 'radio') return activeStation?.name || 'Radio Browser'
    if (source === 'youtube') return youtubeId ? 'YouTube video' : 'YouTube'
    if (source === 'spotify') return spotifyMetadata?.title || (spotifyUrl ? 'Spotify embed' : 'Spotify')
    return 'Slow Hours, Vol. 01'
  }, [activeStation, source, spotifyMetadata, spotifyUrl, youtubeId])

  const artwork = useMemo(() => {
    if (source === 'radio') return activeStation?.favicon || ''
    if (source === 'youtube' && youtubeId) return `https://img.youtube.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`
    if (source === 'spotify') return spotifyMetadata?.artwork || ''
    return ''
  }, [activeStation, source, spotifyMetadata, youtubeId])

  const changeSource = useCallback((next) => {
    if (!SOURCES.includes(next)) return
    playNeedleClick()
    turntable.selectSource(next)
    setSource(next)
    setPlaybackError('')
    if (next === 'radio') {
      setActiveStation(null)
      setStationError('')
      setStations([])
    } else if (next === 'youtube') {
      setYoutubeError('')
    } else if (next === 'spotify') {
      setSpotifyError('')
    }
  }, [turntable])

  useEffect(() => {
    setFxEnabled(fxOn)
  }, [fxOn])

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
      setStationError('Location is not supported here. Search by station or country instead.')
      return
    }
    setLocationLoading(true)
    setStationError('')
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const results = await stationsNear({ latitude: coords.latitude, longitude: coords.longitude })
        setStations(results)
        if (!results.length) setStationError('No nearby stations found. Try a manual country or station search.')
      } catch (error) {
        setStationError(error.message || 'Nearby stations could not be loaded.')
      } finally {
        setLocationLoading(false)
      }
    }, (error) => {
      setLocationLoading(false)
      setStationError(error.code === error.PERMISSION_DENIED
        ? 'Location permission was denied. You can still search by station or country.'
        : 'Could not determine your location. You can still search manually.')
    }, { timeout: 10000, maximumAge: 300000 })
  }, [])

  const selectStation = useCallback(async (station) => {
    setActiveStation(station)
    turntable.selectSource('radio')
    setPlaybackError('')
    try {
      await turntable.play(station.url)
    } catch {
      setPlaybackError('This station did not start. It may be offline or blocked by your browser; try another station.')
    }
  }, [turntable])

  const loadYouTube = useCallback((input) => {
    const id = getYouTubeId(input)
    if (!id) {
      setYoutubeId('')
      setYoutubeError('That does not look like a supported YouTube URL or video ID.')
      return
    }
    setYoutubeError('')
    setYoutubeResults([])
    setYoutubeId(id)
    setPlaybackError('')
  }, [])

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
    try {
      const embedUrl = spotifyEmbedUrl(input)
      setSpotifyUrl(embedUrl)
      setSpotifyMetadata(null)
      setSpotifyError('')
      setSpotifyMetadataError('')
      setPlaybackError('')
      const requestId = ++spotifyLoadRef.current
      try {
        const metadata = await fetchSpotifyMetadata(embedUrl)
        if (requestId === spotifyLoadRef.current) setSpotifyMetadata(metadata)
      } catch {
        if (requestId === spotifyLoadRef.current) {
          setSpotifyMetadataError('Spotify is ready to embed, but cover art metadata is unavailable here.')
        }
      }
    } catch (error) {
      setSpotifyUrl('')
      setSpotifyMetadata(null)
      setSpotifyError(error.message)
    }
  }, [])

  const handlePlay = useCallback(async () => {
    setPlaybackError('')
    try {
      await turntable.play(source === 'radio' ? activeStation?.url : undefined)
    } catch (error) {
      setPlaybackError(error.message || 'Playback could not start. Check the source and browser audio permission.')
    }
  }, [activeStation, source, turntable])

  function handlePause() {
    turntable.pause()
    setPlaybackError('')
  }

  function handleStop() {
    turntable.stop()
    setPlaybackError('')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="Needle and Groove home"><span className="wordmark-disc"><AudioLines size={17} /></span><span>needle <i>&amp;</i> groove</span></a>
        <nav className="top-links" aria-label="Site information"><a href="#sources"><Radio size={14} /> SOURCES</a><a href="#about"><CircleHelp size={14} /> ABOUT</a></nav>
        <div className="room-status"><span className="status-light" /> LISTENING ROOM <span className="status-divider">/</span> OPEN</div>
      </header>

      <div id="home" className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-rule" /> YOUR OWN LITTLE LISTENING ROOM</div>
          <h1>Make a little<br /><em>room to listen.</em></h1>
          <p>Find a frequency. Drop the needle.<br />Let the rest of the world wait a minute.</p>
        </div>
        <div className="hero-note"><span className="note-star">✳</span><span>GOOD SOUND.<br />SLOW MOMENTS.</span></div>
        <span className="hero-index">EST. FOR THE HERE &amp; NOW <i>—</i> Nº 001</span>
      </div>

      <div className="main-grid">
        <div className="left-column">
          <Turntable
            playing={turntable.playing}
            powered={turntable.powered}
            cueDown={turntable.cueDown}
            onCue={turntable.toggleCue}
            onPower={turntable.togglePower}
            onPlay={handlePlay}
            onPause={handlePause}
            onStop={handleStop}
            speed={turntable.speed}
            onSpeedChange={turntable.changeSpeed}
            pitch={turntable.pitch}
            onPitchChange={turntable.changePitch}
            volume={turntable.volume}
            onVolumeChange={turntable.changeVolume}
            elapsed={turntable.elapsed}
            sourceName={sourceName}
            artwork={artwork}
            providerMode={source === 'youtube' || source === 'spotify'}
          />
          <div className="effect-strip">
            <div className="effect-icon"><Sparkles size={15} /></div>
            <div className="effect-copy"><strong>Needle &amp; groove</strong><span>A little vinyl warmth, made for this room.</span></div>
            <div className="effect-toggles">
              <label className="toggle-control"><span>SOUND FX</span><input type="checkbox" checked={fxOn} onChange={(event) => setFxOn(event.target.checked)} /><span className="toggle-track" aria-hidden="true" /></label>
              <label className="toggle-control"><span>WORN</span><input type="checkbox" checked={turntable.worn} onChange={(event) => turntable.changeWear(event.target.checked)} /><span className="toggle-track" aria-hidden="true" /></label>
            </div>
          </div>
          <div className="micro-note"><Headphones size={14} /><span>Best enjoyed with headphones and nowhere else to be.</span></div>
        </div>

        <div id="sources" className="right-column">
          <SourcePanel
            source={source}
            onSource={changeSource}
            onDemo={() => changeSource('demo')}
            stations={stations}
            onSearchStations={runStationSearch}
            onSearchLocation={runLocationSearch}
            stationLoading={stationLoading}
            stationError={stationError}
            onStationSelect={selectStation}
            activeStation={activeStation}
            onUseLocation={useLocation}
            locationLoading={locationLoading}
            onYouTube={loadYouTube}
            youtubeError={youtubeError}
            youtubeResults={youtubeResults}
            onSearchYouTube={runYouTubeSearch}
            onSpotify={loadSpotify}
            spotifyError={spotifyError}
            spotifyMetadataError={spotifyMetadataError}
            spotifyLoaded={Boolean(spotifyUrl)}
          />
          <section className="player-card" aria-label="Current player">
            <div className="player-card-head"><span>THE LISTENING DECK</span><span className="player-source">{source.toUpperCase()} <i>·</i> {turntable.playing && (source === 'demo' || source === 'radio') ? 'ON AIR' : 'READY'}</span></div>
            <PlayerFrame
              source={source}
              youtubeId={youtubeId}
              spotifyUrl={spotifyUrl}
              station={activeStation}
              error={playbackError}
              onProviderPlayState={turntable.syncProviderPlayback}
              onProviderError={handleProviderError}
            />
          </section>
          <p className="provider-note">Independent listening, powered by <a href="https://www.radio-browser.info/" target="_blank" rel="noreferrer">Radio Browser</a>, <a href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">OpenStreetMap</a>, YouTube and Spotify.</p>
        </div>
      </div>

      <footer id="about" className="footer">
        <div className="footer-mark"><AudioLines size={16} /><span>NEEDLE <i>&amp;</i> GROOVE</span></div>
        <p>Made for slower listening, wherever you are.</p>
        <span className="footer-right">A SMALL CORNER OF THE INTERNET <i>✳</i></span>
      </footer>
    </main>
  )
}
