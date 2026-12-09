import { useState } from 'react'
import { Disc3, Globe2, Search, Youtube, Music2, MapPin, LoaderCircle, ExternalLink, ChevronDown } from 'lucide-react'

const TABS = [
  { id: 'demo', label: 'Demo', icon: Disc3 },
  { id: 'radio', label: 'Radio', icon: Globe2 },
  { id: 'youtube', label: 'YouTube', icon: Youtube },
  { id: 'spotify', label: 'Spotify', icon: Music2 },
]

export default function SourcePanel({ source, onSource, onDemo, stations, onSearchStations, onSearchLocation, stationLoading, stationError, onStationSelect, activeStation, onUseLocation, locationLoading, onYouTube, youtubeError, youtubeResults, onSearchYouTube, onSpotify, spotifyError, spotifyMetadataError, spotifyLoaded }) {
  const [radioQuery, setRadioQuery] = useState('')
  const [locationQuery, setLocationQuery] = useState('')
  const [youtubeInput, setYoutubeInput] = useState('')
  const [youtubeQuery, setYoutubeQuery] = useState('')
  const [spotifyInput, setSpotifyInput] = useState('')
  const [crateOpen, setCrateOpen] = useState(true)

  function searchRadio(event) {
    event.preventDefault()
    onSearchStations({ query: radioQuery })
  }

  function searchLocation(event) {
    event.preventDefault()
    if (locationQuery.trim()) onSearchLocation(locationQuery)
  }

  function searchYoutube(event) {
    event.preventDefault()
    if (youtubeInput.trim()) onYouTube(youtubeInput)
    else if (youtubeQuery.trim()) onSearchYouTube(youtubeQuery)
  }

  return (
    <section className="source-card" aria-label="Choose a listening source">
      <div className="section-eyebrow"><span>YOUR LISTENING ROOM</span><span className="eyebrow-line" /></div>
      <div className="source-heading">
        <div><h2>Find your frequency.</h2><p>Choose a source and settle in.</p></div>
        <span className="source-mark"><Disc3 size={24} strokeWidth={1.2} /></span>
      </div>
      <div className="source-tabs" role="tablist" aria-label="Audio source">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button role="tab" aria-selected={source === id} className={source === id ? 'source-tab selected' : 'source-tab'} key={id} onClick={() => onSource(id)}>
            <Icon size={15} /><span>{label}</span>
          </button>
        ))}
      </div>
      <div className="source-body">
        {source === 'demo' && (
          <div className="demo-info">
            <div className="demo-art"><Disc3 size={34} strokeWidth={1.2} /></div>
            <div className="demo-copy"><span className="source-tag">NEEDLE &amp; GROOVE ORIGINAL</span><h3>Slow Hours, Vol. 01</h3><p>An easy-going, synthesized lo-fi soundscape. Ready when you are.</p></div>
            <span className="demo-duration">∞</span>
          </div>
        )}
        {source === 'radio' && (
          <div className="provider-content">
            <form className="search-form radio-search" onSubmit={searchRadio}>
              <label className="sr-only" htmlFor="radio-search">Search station name</label>
              <Search size={16} /><input id="radio-search" value={radioQuery} onChange={(event) => setRadioQuery(event.target.value)} placeholder="Search station names..." />
              <button type="submit" aria-label="Search stations"><Search size={16} /></button>
            </form>
            <form className="radio-tools" onSubmit={searchLocation}>
              <label className="country-field"><span>CITY / ZIP / COUNTRY</span><input value={locationQuery} onChange={(event) => setLocationQuery(event.target.value)} placeholder="e.g. Kyoto or 10001" /></label>
              <button className="location-button" type="submit" disabled={stationLoading || !locationQuery.trim()}><Search size={13} />FIND AREA</button>
              <button className="location-button" type="button" onClick={onUseLocation} disabled={locationLoading}><MapPin size={13} />{locationLoading ? 'LOCATING…' : 'NEAR ME'}</button>
            </form>
            <p className="helper-text">Search by station name, place, postal code, or optional device location.</p>
            {stationError && <p className="inline-error" role="alert">{stationError}</p>}
            <div className="station-list" aria-live="polite">
              {stationLoading ? <p className="empty-state"><LoaderCircle className="spin" size={16} />Finding stations…</p>
                : stations.length === 0 ? <p className="empty-state">Search for a station to fill the crate.</p>
                  : <p className="empty-state">{stations.length} stations found. Choose a sleeve from the Record Crate below.</p>}
            </div>
          </div>
        )}
        {source === 'youtube' && (
          <div className="provider-content">
            <form className="search-form" onSubmit={searchYoutube}>
              <label className="sr-only" htmlFor="youtube-url">YouTube URL or video ID</label><Youtube size={16} />
              <input id="youtube-url" value={youtubeInput} onChange={(event) => setYoutubeInput(event.target.value)} placeholder="Paste a YouTube URL or video ID" />
              <button type="submit"><span>LOAD</span><ExternalLink size={13} /></button>
            </form>
            <div className="or-divider"><span>OR SEARCH (OPTIONAL API KEY)</span></div>
            <form className="search-form" onSubmit={(event) => { event.preventDefault(); if (youtubeQuery.trim()) onSearchYouTube(youtubeQuery) }}>
              <label className="sr-only" htmlFor="youtube-search">Search YouTube</label><Search size={16} />
              <input id="youtube-search" value={youtubeQuery} onChange={(event) => setYoutubeQuery(event.target.value)} placeholder="Search videos" />
              <button type="submit" aria-label="Search YouTube"><Search size={16} /></button>
            </form>
            <p className="helper-text">YouTube and YouTube Music video and playlist links load in the embedded player. Search requires VITE_YOUTUBE_API_KEY; direct links do not.</p>
            {youtubeError && <p className="inline-error" role="alert">{youtubeError}</p>}
            {youtubeResults.length > 0 && <p className="helper-text">{youtubeResults.length} videos found. Choose a sleeve from the Record Crate below.</p>}
          </div>
        )}
        {source === 'spotify' && (
          <div className="provider-content spotify-content">
            <form className="search-form" onSubmit={(event) => { event.preventDefault(); onSpotify(spotifyInput) }}>
              <label className="sr-only" htmlFor="spotify-url">Spotify URL</label><Music2 size={16} />
              <input id="spotify-url" value={spotifyInput} onChange={(event) => setSpotifyInput(event.target.value)} placeholder="Paste a Spotify track or playlist URL / URI" />
              <button type="submit"><span>LOAD</span><ExternalLink size={13} /></button>
            </form>
            <p className="helper-text">Spotify playback and account availability follow Spotify's embed rules.</p>
            {spotifyError && <p className="inline-error" role="alert">{spotifyError}</p>}
            {spotifyMetadataError && <p className="inline-note" role="status">{spotifyMetadataError}</p>}
          </div>
        )}
      </div>
      <div className="crate-drawer">
        <button className="crate-toggle" type="button" aria-expanded={crateOpen} onClick={() => setCrateOpen((open) => !open)}>
          <span><Disc3 size={15} /> RECORD CRATE <small>{stations.length + youtubeResults.length + 1} PRESSINGS</small></span>
          <ChevronDown size={15} className={crateOpen ? 'crate-chevron open' : 'crate-chevron'} />
        </button>
        {crateOpen && <div className="crate-shelf">
          <button className="crate-sleeve" onClick={onDemo}>
            <span className="crate-cover demo-cover"><Disc3 size={28} /></span>
            <span className="crate-copy"><strong>Slow Hours, Vol. 01</strong><small>ORIGINAL · LO-FI</small></span>
          </button>
          {source === 'radio' && stations.slice(0, 8).map((station) => (
            <button className={`crate-sleeve ${activeStation?.id === station.id ? 'crate-selected' : ''}`} key={station.id} onClick={() => onStationSelect(station)}>
              <span className="crate-cover">
                {station.favicon ? <img src={station.favicon} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} /> : <Globe2 size={23} />}
                <i className="sleeve-record" />
              </span>
              <span className="crate-copy"><strong>{station.name}</strong><small>{station.country} · {station.genre}</small></span>
            </button>
          ))}
          {source === 'youtube' && youtubeResults.map((item) => (
            <button className="crate-sleeve" key={item.id} onClick={() => onYouTube(item.id)}>
              <span className="crate-cover">{item.thumbnail && <img src={item.thumbnail} alt="" />}<i className="sleeve-record" /></span>
              <span className="crate-copy"><strong>{item.title}</strong><small>YOUTUBE · {item.channel}</small></span>
            </button>
          ))}
          {source === 'spotify' && spotifyLoaded && (
            <div className="crate-sleeve crate-current">
              <span className="crate-cover spotify-cover"><Music2 size={24} /><i className="sleeve-record" /></span>
              <span className="crate-copy"><strong>Current Spotify selection</strong><small>OPEN THE EMBED BELOW TO PLAY</small></span>
            </div>
          )}
        </div>}
      </div>
    </section>
  )
}
