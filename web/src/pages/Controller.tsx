import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Maximize, Minimize, Volume2, VolumeX, Play, Pause, RotateCw, RotateCcw } from 'lucide-react';
import { Sources, useSource } from '@/components/Sources';
import { LocalPlayer } from '@/components/LocalPlayer';
import { YouTube } from '@/components/YouTube';
import { useSettings } from '@/hooks/useSettings';
import { useCamera } from '@/hooks/useCamera';
import { useGestureRecognition } from '@/hooks/useGestureRecognition';
import { executeGesture, type Command } from '@/services/gestureHandler';
import type { WebMediaPlayer } from '@/services/mediaController';
import { YouTubePlayer } from '@/services/youtube';

const symbols = { CLOSED_FIST: Play, OPEN_PALM: Pause, THUMB_UP: Volume2, THUMB_DOWN: Volume2,
  VICTORY: VolumeX, SWIPE_RIGHT: RotateCw, SWIPE_LEFT: RotateCcw };

function message(command: Command, player: WebMediaPlayer | YouTubePlayer) {
  switch (command) {
    case 'CLOSED_FIST': return 'Playing';
    case 'OPEN_PALM': return 'Paused';
    case 'THUMB_UP':
    case 'THUMB_DOWN': return 'Volume ' + Math.round(player.volume*100) + '%';
    case 'VICTORY': return player.muted ? 'Muted' : 'Unmuted';
    case 'SWIPE_RIGHT': return 'Forward 10s';
    case 'SWIPE_LEFT': return 'Backward 10s';
  }
}

export function Controller() {
  const {source} = useSource();
  const {settings} = useSettings();
  const {status, error, videoRef, startCamera, stopCamera} = useCamera();
  const [mediaError, setMediaError] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [toast, setToast] = useState<{command: Command; text: string; id: number} | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const active = useRef<WebMediaPlayer | YouTubePlayer | null>(null);
  const sound = useRef<AudioContext | null>(null);
  const timeout = useRef(0);
  const connected = status === 'connected';
  const external = source.type === 'youtube';
  const name = source.type === 'file' ? source.file.name : external ? 'YouTube' : 'Dusk';
  useEffect(() => {
    setMediaError('');
    setToast(null);
  }, [source]);
  useEffect(() => {
    function changed() { setFullscreen(document.fullscreenElement === stage.current); }
    document.addEventListener('fullscreenchange', changed);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      clearTimeout(timeout.current);
      void sound.current?.close();
    };
  }, []);

  const expand = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (stage.current?.requestFullscreen) await stage.current.requestFullscreen();
      else setMediaError('Fullscreen is unavailable in this browser.');
    } catch { setMediaError('Your browser blocked fullscreen.'); }
  }, []);

  const dispatch = useCallback(async (command: Command) => {
    const player = active.current;
    if (!player) return;
    try {
      const before = player instanceof YouTubePlayer
        ? {volume: player.volume, muted: player.muted, time: player.time} : null;
      if (!await executeGesture(player, command) || player !== active.current) return;
      if (player instanceof YouTubePlayer && before && !await player.confirm(command, before)) return;
      if (player !== active.current) return;
      setMediaError('');
      if (settings.visualFeedback) {
        setToast({command, text: message(command, player), id: performance.now()});
        clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => setToast(null), 1150);
      }
      const audio = sound.current;
      if (settings.soundFeedback && audio?.state === 'running') {
        const click = audio.createOscillator();
        const gain = audio.createGain();
        gain.gain.setValueAtTime(.06,audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.05);
        click.connect(gain).connect(audio.destination);
        click.start();
        click.stop(audio.currentTime+.06);
      }
    } catch {
      if (player === active.current) setMediaError('Playback was blocked. Press Play in the player to continue.');
    }
  }, [settings]);

  const {ready} = useGestureRecognition(videoRef, connected, settings, dispatch, stopCamera);
  function toggleCamera() {
    if (status !== 'off') return stopCamera();
    if (settings.soundFeedback && window.AudioContext) {
      sound.current ??= new AudioContext();
      void sound.current.resume().catch(() => setMediaError('Sound feedback is unavailable.'));
    }
    void startCamera(settings.cameraDeviceId);
  }
  const Icon = toast && (toast.text === 'Unmuted' ? Volume2 : symbols[toast.command]);
  return <main className="wrap player-page">
    <video hidden muted playsInline ref={videoRef} aria-hidden="true" data-camera="inference" disablePictureInPicture/>
    <div className={'cinema' + (external ? ' external' : '')} ref={stage}>
      <div className="player-top">
        <div className="track-name"><h1>{name}</h1>{source.type === 'sample' && <span>Silent sample</span>}</div>
        {toast && Icon && <div className="feedback" key={toast.id} role="status"><Icon size={17}/>{toast.text}</div>}
        <div className="camera-actions">
          {connected && <span className="live"><i/>{ready ? 'Camera active' : 'Starting…'}</span>}
          <button onClick={toggleCamera} className={'btn '+(status === 'off'?'primary':'secondary')}
            aria-label={connected ? 'Disable Gesture Control' : undefined}>
            {connected ? <><CameraOff/>Stop camera</> : status === 'starting' ? 'Cancel request' : <><Camera/>Enable Gesture Control</>}
          </button>
          {external && <button className="icon-btn" title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={expand}>{fullscreen?<Minimize/>:<Maximize/>}</button>}
        </div>
      </div>
      {(error || mediaError) && <p className="error" role="alert">{error || mediaError}</p>}
      {external ? <YouTube id={source.id} key={source.id} active={active}/> :
        <LocalPlayer file={source.type === 'file' ? source.file : undefined} active={active}
          fullscreen={fullscreen} expand={expand} onError={setMediaError}/>}
    </div>
    <Sources/>
    <p className="player-info">Keep this tab visible for gesture control. Camera frames stay on this device. YouTube playback connects to YouTube.</p>
  </main>;
}
