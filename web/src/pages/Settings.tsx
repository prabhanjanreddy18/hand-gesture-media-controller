import { useEffect, useState } from 'react';
import { Camera, SlidersHorizontal, Bell, RotateCcw } from 'lucide-react';
import { defaults, useSettings } from '@/hooks/useSettings';

export function Settings() {
  const {settings, updateSettings, persistent} = useSettings();
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const load = () => navigator.mediaDevices?.enumerateDevices()
      .then(list => setCameras(list.filter(d => d.kind === 'videoinput' && d.deviceId)))
      .catch(() => setCameras([]));
    void load();
    navigator.mediaDevices?.addEventListener?.('devicechange',load);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange',load);
  }, []);

  function toggle(field: 'mirrored'|'skeletonVisible'|'visualFeedback'|'soundFeedback', label: string) {
    return <div className="setting" key={field}>{label}
      <button type="button" className="switch" role="switch" aria-checked={settings[field]} aria-label={label}
        onClick={() => updateSettings({[field]: !settings[field]})}><span/></button>
    </div>;
  }
  return <main className="wrap page preferences">
    <div className="section-head intro"><div><h1>Settings</h1>
      <p role="status">{persistent ? 'Preferences are saved automatically in this browser.' : 'Storage unavailable. Changes last until reload.'}</p></div>
      <button className="btn secondary" onClick={() => updateSettings(defaults)}><RotateCcw/>Reset preferences</button>
    </div>
    <section className="panel">
      <h2><SlidersHorizontal/>Recognition</h2>
      {([
        ['confidenceThreshold','Confidence threshold',10,90,5,Math.round(settings.confidenceThreshold*100),'%'],
        ['gestureCooldown','Gesture cooldown',100,1000,50,Math.round(settings.gestureCooldown*1000),' ms'],
        ['swipeThreshold','Swipe sensitivity',0,100,4,Math.round((.30-settings.swipeThreshold)*400),'%'],
      ] as const).map(([field,label,min,max,step,value,unit]) =>
        <label key={field} className="setting slider">{label}
          <input type="range" aria-label={label} value={value} min={min} max={max} step={step}
            style={{backgroundSize:((value-min)/(max-min))*100+'% 100%'}}
            onChange={e => {
              const n = +e.target.value;
              updateSettings({[field]: field === 'swipeThreshold' ? (120-n)/400 : n/(unit==='%' ? 100 : 1000)});
            }}/>
          <output>{value}{unit}</output>
        </label>)}
    </section>
    <section className="panel">
      <h2><Camera/>Camera</h2>
      <label className="setting">Camera device
        <select aria-label="Camera device" value={settings.cameraDeviceId} onChange={e => updateSettings({cameraDeviceId:e.target.value})}>
          <option value="">Default camera</option>
          {settings.cameraDeviceId && !cameras.some(d=>d.deviceId===settings.cameraDeviceId) &&
            <option value={settings.cameraDeviceId}>Previously selected camera</option>}
          {cameras.map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label || 'Camera '+(i+1)}</option>)}
        </select>
      </label>
      {!cameras.length && <p className="note">More cameras may appear after you grant permission in Practice.</p>}
      {toggle('mirrored','Mirror practice preview')}
      {toggle('skeletonVisible','Show hand skeleton in Practice')}
    </section>
    <section className="panel">
      <h2><Bell/>Player feedback</h2>
      {toggle('visualFeedback','Temporary command feedback')}
      {toggle('soundFeedback','Sound feedback')}
    </section>
  </main>;
}
