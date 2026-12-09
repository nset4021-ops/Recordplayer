import { useState } from 'react'
import { AudioLines, Headphones, Sparkles } from 'lucide-react'
import SourcePanel from './SourcePanel.jsx'
import SpotifyEmbedController from './SpotifyEmbedController.jsx'
import Turntable from './Turntable.jsx'
import YouTubeEmbedController from './YouTubeEmbedController.jsx'

export default function TurntableConsole({
  player,
  sourceName,
  artwork,
  fxEnabled,
  onFxEnabled,
  spotifyUri,
  youtubeMedia,
  sourcePanelProps,
  onPlay,
  onTogglePlayback,
}) {
  const [drawerOpen, setDrawerOpen] = useState(true)
  const source = player.activeSource
  const hasVisibleSource = Boolean(player.error || sourcePanelProps.activeStation
    || (source === 'spotify' && spotifyUri)
    || (source === 'youtube' && (youtubeMedia?.videoId || youtubeMedia?.playlistId)))

  return (
    <main className="app-shell turntable-app">
      <header className="topbar console-topbar">
        <a className="wordmark" href="#home" aria-label="Needle and Groove home">
          <span className="wordmark-disc"><AudioLines size={17} /></span>
          <span>needle <i>&amp;</i> groove</span>
        </a>
        <div className="room-status"><span className={`status-light ${player.isPlaying ? 'status-light-playing' : ''}`} /> LISTENING ROOM <span className="status-divider">/</span> {player.isPlaying ? 'ON AIR' : 'READY'}</div>
      </header>

      <section id="home" className="console-stage" aria-label="Vinyl turntable">
        <div className="console-heading">
          <span className="hero-kicker"><span className="kicker-rule" /> YOUR OWN LITTLE LISTENING ROOM</span>
          <h1>Make a little <em>room to listen.</em></h1>
          <p>Find a frequency. Drop the needle. Let the rest of the world wait a minute.</p>
        </div>

        <div className="console-player">
          <Turntable
            playing={player.isPlaying}
            powered={player.powered}
            cueDown={player.cueDown}
            onCue={player.toggleCue}
            onPower={player.togglePower}
            onPlay={onPlay}
            onPause={player.pause}
            onTogglePlayback={onTogglePlayback}
            onStop={player.stop}
            speed={player.speed}
            onSpeedChange={player.changeSpeed}
            pitch={player.pitch}
            onPitchChange={player.changePitch}
            volume={player.volume}
            onVolumeChange={player.changeVolume}
            elapsed={player.elapsed}
            sourceName={sourceName}
            artwork={artwork}
            providerMode={source === 'youtube' || source === 'spotify'}
            sourceDrawerOpen={drawerOpen}
            onToggleSourceDrawer={() => setDrawerOpen((open) => !open)}
          />

          <div className="effect-strip">
            <div className="effect-icon"><Sparkles size={15} /></div>
            <div className="effect-copy"><strong>Needle &amp; groove</strong><span>A little vinyl warmth, made for this room.</span></div>
            <div className="effect-toggles">
              <label className="toggle-control"><span>SOUND FX</span><input type="checkbox" checked={fxEnabled} onChange={(event) => onFxEnabled(event.target.checked)} /><span className="toggle-track" aria-hidden="true" /></label>
              <label className="toggle-control"><span>WORN</span><input type="checkbox" checked={player.worn} onChange={(event) => player.changeWear(event.target.checked)} /><span className="toggle-track" aria-hidden="true" /></label>
            </div>
          </div>

          <div className="micro-note"><Headphones size={14} /><span>Best enjoyed with headphones and nowhere else to be.</span></div>

          <section className={`source-drawer ${drawerOpen ? 'source-drawer-open' : 'source-drawer-closed'} ${hasVisibleSource ? 'source-drawer-has-player' : ''}`} aria-label="Audio source drawer">
            <div id="source-drawer-content" className="source-drawer-content" aria-hidden={!drawerOpen}>
              <SourcePanel {...sourcePanelProps} source={source} />
            </div>
            <div className="source-player-stack">
              {player.error && <p className="source-playback-error" role="alert">{player.error}</p>}
              {source === 'radio' && sourcePanelProps.activeStation && (
                <p className="radio-now-playing"><span className="live-dot" /> LIVE RADIO <strong>{sourcePanelProps.activeStation.name}</strong></p>
              )}
              <SpotifyEmbedController
                uri={spotifyUri}
                registerController={player.registerController}
                onPlayback={player.reportProviderPlayback}
                onError={player.reportProviderError}
                isActive={source === 'spotify' && Boolean(spotifyUri)}
              />
              <YouTubeEmbedController
                media={youtubeMedia}
                registerController={player.registerController}
                onPlayback={player.reportProviderPlayback}
                onError={player.reportProviderError}
                isActive={source === 'youtube' && Boolean(youtubeMedia?.videoId || youtubeMedia?.playlistId)}
              />
            </div>
          </section>
        </div>
      </section>

      <footer className="console-footer">
        <span><AudioLines size={14} /> NEEDLE <i>&amp;</i> GROOVE</span>
        <p>Made for slower listening, wherever you are.</p>
      </footer>
    </main>
  )
}
