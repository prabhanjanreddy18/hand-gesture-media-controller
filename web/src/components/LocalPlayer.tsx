import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, Music2, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { WebMediaPlayer } from '@/services/mediaController';
import { formatTime } from '@/utils/format';
import type { PlayerRef } from './YouTube';

interface Props {
  file?: File;
  active: PlayerRef;
  fullscreen: boolean;
  expand: () => void;
  onError: (message: string) => void;
}

export function LocalPlayer({file, active, fullscreen, expand, onError}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [audio, setAudio] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const timer = useRef(0);
  const wake = useCallback(() => {
    clearTimeout(timer.current);
    setHidden(false);
    if (video.current && !video.current.paused) {
      timer.current = window.setTimeout(() => setHidden(true), 3000);
    }
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const url = file ? URL.createObjectURL(file) : import.meta.env.BASE_URL + 'sample.webm';
    element.src = url;
    active.current = new WebMediaPlayer(element);
    return () => {
      clearTimeout(timer.current);
      active.current = null;
      element.pause();
      element.removeAttribute('src');
      element.load();
      if (file) URL.revokeObjectURL(url);
    };
  }, [file, active]);

  const control = useCallback((action: (player: WebMediaPlayer) => boolean | Promise<boolean>) => {
    if (!video.current || video.current.error || !(active.current instanceof WebMediaPlayer)) return;
    onError('');
    const outcome = action(active.current);
    setPosition(video.current.currentTime);
    void Promise.resolve(outcome).catch(reason => {
      if (reason?.name !== 'AbortError') onError('Playback failed. Try another media format.');
    });
  }, [active, onError]);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLInputElement) return;
      if (event.key === ' ' && target instanceof HTMLElement && target.closest('button,a')) return;
      switch (event.key.toLowerCase()) {
        case ' ': case 'k': control(p => p.togglePlay()); break;
        case 'arrowright': control(p => p.forward()); break;
        case 'arrowleft': control(p => p.rewind()); break;
        case 'arrowup': control(p => p.increaseVolume()); break;
        case 'arrowdown': control(p => p.decreaseVolume()); break;
        case 'm': control(p => p.toggleMute()); break;
        case 'f': expand(); break;
        default: return;
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', keydown);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keydown', wake);
    };
  }, [control, expand, wake]);

  const toggle = () => control(p => p.togglePlay());
  return <div className={'local-stage' + (playing && hidden ? ' idle' : '')}
    onPointerMove={wake} onPointerDown={wake} onFocusCapture={wake}>
    <video aria-label="Media player" ref={video} playsInline preload="auto"
      onClick={e => { if (e.nativeEvent.detail === 1 && e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch' && playing) return; toggle(); }}
      onLoadedMetadata={e => setAudio(e.currentTarget.videoWidth === 0)}
      onDurationChange={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onSeeking={e => setPosition(e.currentTarget.currentTime)}
      onTimeUpdate={e => setPosition(e.currentTarget.currentTime)}
      onVolumeChange={e => {setMuted(e.currentTarget.muted); setVolume(e.currentTarget.volume);}}
      onPlaying={() => {setPlaying(true); wake();}} onPause={() => {setPlaying(false); wake();}}
      onError={() => onError('Unable to play this file. Choose a browser-supported video or audio format.')}
    />
    {audio && <div className="audio-art"><Music2 size={56}/><h2>{file?.name}</h2></div>}
    {!playing && <button className="big-play" onClick={toggle} aria-label="Start playback"><Play fill="currentColor" size={30}/></button>}
    <div className="transport">
      <input type="range" min={0} max={duration || 0} step="0.1" value={Math.min(position,duration)}
        aria-label="Seek timeline" aria-valuetext={formatTime(position)}
        style={{backgroundSize:(duration ? 100*position/duration : 0)+'% 100%'}}
        onChange={e => {
          const value = e.currentTarget.valueAsNumber;
          control(p => p.seek(value));
        }}/>
      <div className="transport-buttons">
        <button title="Play/Pause" onClick={toggle}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button>
        <button title="Rewind 10s" onClick={() => control(p => p.rewind())}><RotateCcw/><small>10</small></button>
        <button title="Forward 10s" onClick={() => control(p => p.forward())}><RotateCw/><small>10</small></button>
        <span className="time">{formatTime(position)} <span>/</span> {formatTime(duration)}</span>
        <button title="Mute/Unmute" onClick={() => control(p => p.toggleMute())}>{muted || !volume ? <VolumeX/> : <Volume2/>}</button>
        <input className="volume" aria-label="Volume" type="range" min="0" max="100" value={muted ? 0 : Math.round(volume*100)}
          style={{backgroundSize:(muted ? 0 : volume*100)+'% 100%'}}
          onChange={e => control(p => p.setVolume(+e.target.value/100))}/>
        <button title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={expand}>{fullscreen ? <Minimize/> : <Maximize/>}</button>
      </div>
    </div>
  </div>;
}
