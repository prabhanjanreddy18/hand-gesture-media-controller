import type { Playback } from './gestureHandler';

export function youtubeId(input: string): string | null {
  const raw = input.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    if (url.username || url.password || url.port) return null;
    const host = url.hostname.replace(/^www\./, '');
    const parts = url.pathname.replace(/\/$/, '').split('/').slice(1);
    let id: string | null = null;
    if (host === 'youtu.be' && parts.length === 1) id = parts[0];
    if (['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      if (parts.length === 1 && parts[0] === 'watch') id = url.searchParams.get('v');
      if (parts.length === 2 && ['shorts', 'embed', 'live'].includes(parts[0])) id = parts[1];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

export function youtubeError(code: number) {
  if (code === 101 || code === 150) return 'The owner has disabled embedded playback.';
  if (code === 100) return 'This video is private or unavailable.';
  if (code === 153) return 'YouTube could not verify this site. Check your browser’s referrer settings.';
  return 'YouTube could not play this video. Try another link.';
}

let api: Promise<void> | undefined;
export function loadYouTube() {
  if (typeof YT !== 'undefined' && YT.Player) return Promise.resolve();
  if (api) return api;
  api = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      api = undefined;
      script.remove();
      reject(new Error('Could not reach YouTube. Check your connection or try a local file.'));
    };
    const timer = window.setTimeout(fail, 12000);
    Object.assign(window, {onYouTubeIframeAPIReady: () => { clearTimeout(timer); resolve(); }});
    script.src = 'https://www.youtube.com/iframe_api';
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onerror = fail;
    document.head.append(script);
  });
  return api;
}

export class YouTubePlayer implements Playback {
  constructor(private player: YT.Player) {}
  get volume() { return this.player.getVolume() / 100; }
  get muted() { return this.player.isMuted(); }
  async confirm(command: import('./gestureHandler').Command, before: {volume: number; muted: boolean; time: number}) {
    const deadline = performance.now() + 3000;
    while (performance.now() < deadline) {
      if (command === 'CLOSED_FIST' && this.player.getPlayerState() === 1) return true;
      if (command === 'OPEN_PALM' && this.player.getPlayerState() === 2) return true;
      if (command === 'VICTORY' && before.muted !== this.muted) return true;
      if (command.startsWith('THUMB') && (this.volume !== before.volume || this.muted !== before.muted)) return true;
      if (command === 'SWIPE_RIGHT' && this.time > before.time + 3) return true;
      if (command === 'SWIPE_LEFT' && this.time < before.time) return true;
      await new Promise(resolve => window.setTimeout(resolve, 70));
    }
    return false;
  }
  get time() { return this.player.getCurrentTime(); }
  async play() {
    if (this.player.getPlayerState() === 1) return false;
    this.player.playVideo();
    return true;
  }
  pause() {
    if (![1,3].includes(this.player.getPlayerState())) return false;
    this.player.pauseVideo();
    return true;
  }
  toggleMute() {
    if (this.muted) this.player.unMute();
    else this.player.mute();
    return true;
  }
  private adjust(step: number) {
    const level = Math.max(0, Math.min(100, this.player.getVolume() + step));
    if (level === this.player.getVolume() && !this.muted) return false;
    this.player.setVolume(level);
    if (level > 0) this.player.unMute();
    return true;
  }
  increaseVolume() { return this.adjust(10); }
  decreaseVolume() { return this.adjust(-10); }
  private seek(delta: number) {
    const time = this.player.getCurrentTime();
    const duration = this.player.getDuration();
    if (!duration || this.player.getPlayerState() === -1) return false;
    const target = Math.max(0, Math.min(duration, time + delta));
    if (target === time) return false;
    this.player.seekTo(target, true);
    return true;
  }
  forward() { return this.seek(10); }
  rewind() { return this.seek(-10); }
}
