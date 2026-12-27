import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { loadYouTube, youtubeError, YouTubePlayer } from '@/services/youtube';
import type { WebMediaPlayer } from '@/services/mediaController';

export type PlayerRef = MutableRefObject<WebMediaPlayer | YouTubePlayer | null>;

export function YouTube({id, active}: {id: string; active: PlayerRef}) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let player: YT.Player | undefined;
    let timeout = 0;
    const fail = (message: string) => {
      if (cancelled) return;
      clearTimeout(timeout);
      active.current = null;
      setError(message);
    };
    // Attach the official API only after the iframe has left about:blank.
    const slot = document.createElement('iframe');
    const params = new URLSearchParams({enablejsapi:'1', origin:location.origin, playsinline:'1', fs:'0'});
    slot.title = 'YouTube video player';
    slot.referrerPolicy = 'strict-origin-when-cross-origin';
    slot.allow = "autoplay; encrypted-media; picture-in-picture; camera 'none'; microphone 'none'";
    slot.src = 'https://www.youtube.com/embed/' + id + '?' + params;
    const loaded = new Promise<void>(resolve => { slot.onload = () => resolve(); });
    container.current?.replaceChildren(slot);
    timeout = window.setTimeout(() => fail('YouTube took too long to respond.'), 20000);
    Promise.all([loadYouTube(),loaded]).then(() => {
      if (cancelled) return;
      player = new YT.Player(slot, {
        events: {
          onReady: event => {
            if (cancelled) return;
            clearTimeout(timeout);
            active.current = new YouTubePlayer(event.target);
            setReady(true);
          },
          onError: event => fail(youtubeError(event.data)),
          onAutoplayBlocked: () => {
            if (!cancelled) setError('Press Play inside YouTube once to allow playback.');
          },
          onStateChange: event => {
            if (!cancelled && event.data === 1) setError('');
          },
        }
      });

    }).catch(reason => fail(reason instanceof Error ? reason.message : 'Unable to initialize YouTube.'));
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      active.current = null;
      player?.destroy();
      slot.remove();
    };
  }, [active, id, attempt]);

  return <>
    <div className="yt-host" ref={container}/>
    {(!ready || error) && <div className="yt-notice" role="status">
      {error || 'Connecting to YouTube…'}
      {error && <><button className="text-link" onClick={() => {setReady(false); setError(''); setAttempt(n => n+1);}}>Retry</button>
        <a className="text-link" target="_blank" rel="noopener" href={'https://www.youtube.com/watch?v='+id}>Watch on YouTube</a></>}
    </div>}
  </>;
}
