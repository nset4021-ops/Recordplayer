import { Disc3, Pause, Play, RotateCcw, Volume2 } from 'lucide-react'

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export default function Turntable({ playing, onPlay, onPause, onStop, speed, onSpeedChange, volume, onVolumeChange, elapsed, sourceName, providerMode }) {
  return (
    <section className="turntable-wrap" aria-label="Turntable controls">
      <div className="deck">
        <div className="deck-head">
          <div className="brand-lockup"><Disc3 size={15} strokeWidth={1.5} /><span>NEEDLE <i>&amp;</i> GROOVE</span></div>
          <span className="deck-model">STEREO · HI-FI</span>
        </div>
        <div className="platter-stage">
          <div className="platter-rim">
            <div className={`record ${playing ? 'is-spinning' : ''}`}>
              <div className="record-grooves" />
              <div className="record-label">
                <span className="label-micro">SIDE A</span>
                <span className="label-dot" />
                <span className="label-title">slow<br />hours</span>
                <span className="label-tiny">33⅓ RPM · 2024</span>
              </div>
            </div>
          </div>
          <div className={`tonearm ${playing ? 'tonearm-down' : ''}`}>
            <span className="arm-pivot" /><span className="arm-bar" /><span className="arm-head" /><span className="stylus" />
          </div>
          <div className="deck-led" aria-label={playing ? 'Playing' : 'Paused'}><span className={playing ? 'led-on' : ''} />{playing ? 'PLAY' : 'READY'}</div>
        </div>
        <div className="deck-controls">
          <div className="rpm-control">
            <span className="control-caption">PLATTER SPEED</span>
            <div className="rpm-buttons" role="group" aria-label="Platter speed">
              {[33, 45, 78].map((rpm) => (
                <button key={rpm} className={speed === rpm ? 'rpm-active' : ''} onClick={() => onSpeedChange(rpm)} aria-pressed={speed === rpm} disabled={providerMode} title={providerMode ? 'Speed is controlled by the media provider.' : undefined}>
                  <span>{rpm}</span><small>RPM</small>
                </button>
              ))}
            </div>
          </div>
          <div className="deck-divider" />
          <div className="transport">
            <button className="transport-button stop-button" onClick={onStop} aria-label="Stop and reset" disabled={providerMode} title={providerMode ? 'Use the embedded player controls.' : undefined}><RotateCcw size={17} /></button>
            {playing
              ? <button className="transport-button play-button" onClick={onPause} aria-label="Pause" disabled={providerMode} title={providerMode ? 'Use the embedded player controls.' : undefined}><Pause size={18} fill="currentColor" /></button>
              : <button className="transport-button play-button" onClick={onPlay} aria-label="Play" disabled={providerMode} title={providerMode ? 'Use the embedded player controls.' : undefined}><Play size={18} fill="currentColor" /></button>}
          </div>
          <div className="deck-divider volume-divider" />
          <label className="volume-control">
            <span className="control-caption"><Volume2 size={12} /> LEVEL</span>
            <input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => onVolumeChange(Number(event.target.value))} disabled={providerMode} title={providerMode ? 'Volume is controlled by the media provider.' : undefined} />
          </label>
        </div>
        {providerMode && <p className="provider-controls-note">Use the embedded player below; speed and volume follow the provider.</p>}
        <div className="deck-footer">
          <div><span className="footer-label">NOW SPINNING</span><strong>{sourceName}</strong></div>
          <span className="track-time">{formatTime(elapsed)} <i>/ ∞</i></span>
        </div>
      </div>
      <p className="turntable-caption">A little room to listen. <span>Drop the needle, stay awhile.</span></p>
    </section>
  )
}
