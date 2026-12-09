import { ChevronDown, Disc3, Pause, Play, Power, RotateCcw, Volume2 } from 'lucide-react'
import { useState } from 'react'

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export default function Turntable({
  playing, powered, cueDown, onCue, onPower, onPlay, onPause, onTogglePlayback, onStop,
  speed, onSpeedChange, pitch, onPitchChange, volume, onVolumeChange,
  elapsed, sourceName, providerMode, artwork, sourceDrawerOpen, onToggleSourceDrawer,
}) {
  const [coverClosed, setCoverClosed] = useState(false)
  return (
    <section className="turntable-wrap" aria-label="Turntable controls">
      <div className="deck">
        <div className="deck-head">
          <div className="brand-lockup"><Disc3 size={15} strokeWidth={1.5} /><span>NEEDLE <i>&amp;</i> GROOVE</span></div>
          <span className="deck-model">STEREO · HI-FI</span>
          <button className="source-drawer-trigger" type="button" onClick={onToggleSourceDrawer} aria-expanded={sourceDrawerOpen} aria-controls="source-drawer-content" aria-label={`${sourceDrawerOpen ? 'Hide' : 'Choose'} audio sources`}>
            {sourceDrawerOpen ? 'HIDE SOURCES' : 'CHOOSE SOURCE'} <ChevronDown size={13} className={sourceDrawerOpen ? 'drawer-chevron-open' : ''} />
          </button>
          <button className={`cover-switch ${coverClosed ? 'cover-on' : ''}`} onClick={() => setCoverClosed((closed) => !closed)} aria-pressed={coverClosed}>
            DUST COVER <span>{coverClosed ? 'CLOSED' : 'OPEN'}</span>
          </button>
        </div>
        <div className="platter-stage">
          <div className="platter-rim">
            <div className={`strobe-ring ${playing ? 'strobe-running' : ''}`} style={{ '--rotation-duration': `${60 / (speed * (1 + pitch / 100))}s` }} aria-hidden="true" />
            <div className={`record ${playing && powered ? 'is-spinning' : ''}`} style={{ '--rotation-duration': `${60 / (speed * (1 + pitch / 100))}s` }}>
              <div className="record-grooves" />
              <div className="record-label">
                {artwork && <img className="label-artwork" src={artwork} alt="" />}
                <span className="label-micro">SIDE A</span>
                <span className="label-dot" />
                <span className="label-title">{sourceName}</span>
                <span className="label-tiny">{speed === 45 ? '45 RPM' : '33⅓ RPM'} · STEREO</span>
              </div>
            </div>
          </div>
          <div className={`tonearm ${cueDown ? 'tonearm-down' : ''}`}>
            <span className="anti-skate" /><span className="arm-counterweight" /><span className="arm-pivot" /><span className="arm-bar" /><span className="arm-head" /><span className="stylus" />
          </div>
          <div className={`dust-cover ${coverClosed ? 'dust-cover-closed' : ''}`} aria-hidden="true" />
          <div className="deck-led" aria-label={playing ? 'Playing' : powered ? 'Paused' : 'Power off'}><span className={playing && powered ? 'led-on' : ''} />{!powered ? 'OFF' : playing ? 'PLAY' : 'READY'}</div>
          <div className={`vu-meter ${playing ? 'vu-active' : ''}`} aria-label={playing ? 'Audio level meter active' : 'Audio level meter idle'}>
            {['L', 'R'].map((channel) => <div className="vu-channel" key={channel}><span>{channel}</span><div>{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</div></div>)}
          </div>
        </div>
        <div className="deck-controls">
          <div className="rpm-control">
            <span className="control-caption">PLATTER SPEED</span>
            <div className="rpm-buttons" role="group" aria-label="Platter speed">
              {[33, 45].map((rpm) => (
                <button key={rpm} className={speed === rpm ? 'rpm-active' : ''} onClick={() => onSpeedChange(rpm)} aria-pressed={speed === rpm} disabled={providerMode} title={providerMode ? 'Speed is controlled by the media provider.' : undefined}>
                  <span>{rpm}</span><small>RPM</small>
                </button>
              ))}
            </div>
          </div>
          <div className="deck-divider" />
          <div className="transport">
            <button className="transport-button stop-button" onClick={onStop} aria-label="Stop and reset"><RotateCcw size={17} /></button>
            {playing
              ? <button className="transport-button play-button" onClick={onTogglePlayback || onPause} aria-label="Pause"><Pause size={18} fill="currentColor" /></button>
              : <button className="transport-button play-button" onClick={onTogglePlayback || onPlay} aria-label="Play"><Play size={18} fill="currentColor" /></button>}
          </div>
          <div className="deck-divider volume-divider" />
          <label className="volume-control">
            <span className="control-caption"><Volume2 size={12} /> LEVEL</span>
            <span className="volume-dial-control">
              <span className="volume-dial" style={{ '--dial-angle': `${-135 + volume * 270}deg` }} aria-hidden="true"><i /></span>
              <input className="volume-dial-input" aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => onVolumeChange(Number(event.target.value))} disabled={providerMode} title={providerMode ? 'Volume is controlled by the media provider.' : undefined} />
            </span>
          </label>
          <button className={`power-switch ${powered ? 'power-on' : ''}`} onClick={onPower} aria-label={powered ? 'Turn turntable off' : 'Turn turntable on'} aria-pressed={powered}><Power size={14} /></button>
        </div>
        <div className="secondary-controls">
          <label className="pitch-control"><span>PITCH <b>{pitch > 0 ? '+' : ''}{pitch}%</b></span><input aria-label="Pitch adjustment" type="range" min="-8" max="8" step="0.1" value={pitch} onChange={(event) => onPitchChange(Number(event.target.value))} disabled={providerMode} /></label>
          <button className={`cue-lever ${cueDown ? 'cue-lowered' : ''}`} onClick={onCue} disabled={providerMode || !powered} aria-pressed={cueDown}><span className="cue-handle" /> CUE {cueDown ? 'DOWN' : 'UP'}</button>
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
