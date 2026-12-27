import type { GestureType } from '@/types';
import type { WebMediaPlayer } from './mediaController';

export type Playback = Pick<WebMediaPlayer, 'play' | 'pause' | 'toggleMute' | 'increaseVolume' | 'decreaseVolume' | 'forward' | 'rewind'>;

export type Command = Exclude<GestureType, 'NONE'>;

export class GestureHandler {
  private candidate: GestureType = 'NONE';
  private since = 0;
  private frames = 0;
  private latched: GestureType = 'NONE';
  private lastCommand = -Infinity;

  constructor(private cooldownMs: number) {}

  // A held pose stays latched across cooldowns and short detection gaps.
  accept(gesture: GestureType, now: number): Command | null {
    if (gesture !== this.candidate) {
      this.candidate = gesture;
      this.since = now;
      this.frames = 0;
    }
    this.frames++;
    if (gesture === 'NONE') {
      if (now - this.since >= 150) this.latched = 'NONE';
      return null;
    }
    const transient = gesture.startsWith('SWIPE');
    if (!transient && (this.frames < 3 || now - this.since < 180)) return null;
    if (gesture === this.latched || now - this.lastCommand < this.cooldownMs) return null;
    this.latched = gesture;
    this.lastCommand = now;
    return gesture;
  }
}

export function executeGesture(player: Playback, gesture: Command) {
  switch (gesture) {
    case 'CLOSED_FIST': return player.play();
    case 'OPEN_PALM': return player.pause();
    case 'THUMB_UP': return player.increaseVolume();
    case 'THUMB_DOWN': return player.decreaseVolume();
    case 'VICTORY': return player.toggleMute();
    case 'SWIPE_RIGHT': return player.forward();
    case 'SWIPE_LEFT': return player.rewind();
  }
}
