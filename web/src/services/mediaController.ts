type Player = Pick<HTMLMediaElement, 'paused' | 'play' | 'pause' | 'volume' | 'muted' | 'currentTime' | 'duration'>;

export class WebMediaPlayer {
  constructor(private video: Player) {}

  get volume() { return this.video.volume; }
  get muted() { return this.video.muted; }

  async play() {
    if (!this.video.paused) return false;
    await this.video.play();
    return true;
  }

  pause() {
    if (this.video.paused) return false;
    this.video.pause();
    return true;
  }

  togglePlay() { return this.video.paused ? this.play() : this.pause(); }

  toggleMute() {
    if (this.video.volume === 0) this.video.volume = 0.1;
    this.video.muted = !this.video.muted;
    return true;
  }

  setVolume(volume: number) {
    const next = Math.max(0, Math.min(1, Math.round(volume * 100) / 100));
    const changed = this.video.volume !== next || this.video.muted !== (next === 0);
    this.video.volume = next;
    this.video.muted = next === 0;
    return changed;
  }

  increaseVolume() { return this.setVolume(this.video.volume + 0.1); }
  decreaseVolume() { return this.setVolume(this.video.volume - 0.1); }

  seek(seconds: number) {
    if (!Number.isFinite(this.video.duration) || !Number.isFinite(seconds)) return false;
    const target = Math.max(0, Math.min(this.video.duration, seconds));
    if (this.video.currentTime === target) return false;
    this.video.currentTime = target;
    return true;
  }

  forward(seconds = 10) { return this.seek(this.video.currentTime + seconds); }
  rewind(seconds = 10) { return this.seek(this.video.currentTime - seconds); }
}
