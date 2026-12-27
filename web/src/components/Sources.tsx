import { useRef, useState } from 'react';
import { ArrowRight, FolderOpen, Film } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { youtubeId } from '@/services/youtube';

export type Source = { type: 'sample' } | { type: 'file'; file: File } | { type: 'youtube'; id: string };
export const useSource = () => useOutletContext<{ source: Source; setSource: (source: Source) => void }>();

export function Sources({ home = false }: {home?: boolean}) {
  const {source, setSource} = useSource();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  function open(next: Source) {
    setSource(next);
    setError(false);
    setValue('');
    if (home) navigate('/controller');
  }
  return <div className="sources">
    <div className="source-row">
      <input type="file" ref={input} hidden accept="video/*,audio/*" aria-label="Local media file"
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) open({type: 'file', file});
          e.target.value = '';
        }}/>
      <button className="btn secondary open-file" onClick={() => input.current?.click()}><FolderOpen/>Open local file</button>
      <span className="or">or</span>
      <form className="youtube-input" onSubmit={e => {
        e.preventDefault();
        const id = youtubeId(value);
        if (!id) return setError(true);
        open({type: 'youtube', id});
      }}>
        <svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true"><rect x="0" y="1" width="24" height="16" rx="5" fill="#fa3441"/><path fill="white" d="M10 5.5 16 9l-6 3.5Z"/></svg>
        <input type="text" inputMode="url" aria-label="YouTube URL" placeholder="Paste a YouTube link" autoComplete="off"
          value={value} aria-invalid={error} onChange={e => {setValue(e.target.value); setError(false);}}/>
        <button aria-label="Load YouTube video" title="Load YouTube video"><ArrowRight size={19}/></button>
      </form>
      {!home && source.type !== 'sample' && <button className="btn subtle" onClick={() => open({type:'sample'})}><Film/>Use sample</button>}
    </div>
    {error && <p className="error" role="alert">Enter a valid YouTube watch, Shorts or youtu.be link.</p>}
  </div>;
}
