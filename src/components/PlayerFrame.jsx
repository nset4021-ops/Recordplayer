import { ExternalLink, Music2, Youtube } from 'lucide-react'

export default function PlayerFrame({ source, youtubeId, spotifyUrl, station, error }) {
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
  if (source === 'youtube' && youtubeId) return <div className="embed-frame"><iframe title="YouTube video player" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?playsinline=1&rel=0`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
  if (source === 'spotify' && spotifyUrl) return <div className="spotify-frame"><iframe title="Spotify player" src={spotifyUrl} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" /><p><Music2 size={13} /> Playback controls are provided by Spotify.</p></div>
  return (
    <div className="player-placeholder">
      <div className="placeholder-icon">{source === 'youtube' ? <Youtube size={22} /> : source === 'spotify' ? <Music2 size={22} /> : <ExternalLink size={20} />}</div>
      <strong>{error || (source === 'radio' ? 'Choose a station to start listening.' : source === 'youtube' ? 'Add a video to cue it up.' : source === 'spotify' ? 'Paste a Spotify link to load the player.' : 'Your record is on the platter.')}</strong>
      <span>{source === 'demo' ? 'Use the play control to hear the demo.' : 'Your player will appear here.'}</span>
    </div>
  )
}
