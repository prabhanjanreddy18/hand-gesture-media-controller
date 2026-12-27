import { useCallback, useState } from 'react';
import { Camera, CameraOff, ScanLine, Check, History, ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCamera } from '@/hooks/useCamera';
import { useGestureRecognition } from '@/hooks/useGestureRecognition';
import { useSettings } from '@/hooks/useSettings';
import { gestures, details, GestureArt } from '@/components/GestureArt';
import type { Command } from '@/services/gestureHandler';

export function Practice() {
  const [params] = useSearchParams();
  const [target, setTarget] = useState(gestures.find(g => g.key === params.get('gesture')) ?? gestures[0]);
  const [history, setHistory] = useState<{key: Command; time: number}[]>([]);
  const {settings} = useSettings();
  const {status,error,videoRef,startCamera,stopCamera} = useCamera();
  const connected = status === 'connected';
  const record = useCallback((key: Command) => {
    const entry = {key, time: Date.now()};
    setHistory(previous => [entry,...previous].slice(0,6));
  }, []);
  const {ready, result, canvasRef} = useGestureRecognition(videoRef, connected, settings, record, stopCamera, true);
  const gesture = result.gesture === 'NONE' ? null : details(result.gesture);
  const mirror = {transform: settings.mirrored ? 'scaleX(-1)' : 'none'};
  const metrics = [
    ['Confidence', result.confidence === null ? '—' : (result.confidence*100).toFixed(1)+'%'],
    ['Processing FPS', result.fps ? result.fps.toFixed(1) : '—'],
    ['Inference', result.latency ? result.latency.toFixed(1)+' ms' : '—'],
  ];

  return <main className="wrap page">
    <div className="section-head intro">
      <div><h1>Practice Gestures</h1><p>See what the camera recognizes. Practice never controls your media or system.</p></div>
      <button className={'btn '+(connected?'secondary':'primary')} onClick={() => {
        if (status === 'off') {setHistory([]); void startCamera(settings.cameraDeviceId);}
        else stopCamera();
      }}>{connected ? <><CameraOff/>Stop camera</> : status === 'starting' ? 'Cancel request' : <><Camera/>Start camera</>}</button>
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="practice-grid">
      <section className="panel practice-feed">
        <div className="preview">
          <video muted playsInline ref={videoRef} style={mirror} aria-label="Camera preview"/>
          <canvas ref={canvasRef} style={mirror} aria-label="Hand skeleton"/>
          {!connected ? <div className="waiting"><ScanLine size={54} strokeWidth={1.3}/><h2>Camera preview</h2>
            <p>Start the camera to practice with live feedback.</p></div> :
            <span className="live"><i/>{ready ? 'Camera active' : 'Loading model…'}</span>}
        </div>
        <div className="metrics">
          <div><span>Detected gesture</span><strong>{gesture?.name ?? (result.hand ? 'Hand detected' : '—')}</strong></div>
          {metrics.map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
        </div>
        <p className="note">Confidence is available for static poses. Swipes are measured from motion.</p>
      </section>
      <aside>
        <section className="panel exercise">
          <label htmlFor="exercise">Gesture to practice</label>
          <select id="exercise" value={target.key} onChange={e => setTarget(gestures[e.target.selectedIndex])}>
            {gestures.map(g => <option key={g.key} value={g.key}>{g.name}</option>)}
          </select>
          <div className="prompt"><GestureArt gesture={target.key}/><p>{target.tip}</p></div>
          <div className="practice-response" role="status" key={history[0]?.time}>
            {history[0] && ready ? <><Check size={17}/>{details(history[0].key).name} recognized</> : 'Hold a pose or try a swipe'}
          </div>
        </section>
        <section className="panel recent">
          <h2><History size={18}/>Recent gestures</h2>
          {!history.length && <p>Recognized gestures will appear here.</p>}
          {history.map(entry => <div key={entry.time}><strong>{details(entry.key).name}</strong>
            <time>{new Date(entry.time).toLocaleTimeString()}</time></div>)}
        </section>
      </aside>
    </div>
    <div className="privacy"><ShieldCheck size={19}/>Frames are processed locally. Leaving Practice stops the camera.</div>
  </main>;
}
