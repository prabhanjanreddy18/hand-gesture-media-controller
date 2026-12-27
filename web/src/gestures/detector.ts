import type { GestureSettings, GestureType, Point } from '@/types';

const poses = new Map<string, GestureType>([
  ['Open_Palm', 'OPEN_PALM'], ['Closed_Fist', 'CLOSED_FIST'],
  ['Thumb_Up', 'THUMB_UP'], ['Thumb_Down', 'THUMB_DOWN'], ['Victory', 'VICTORY'],
]);


export class GestureDetector {
  private previous: Point[] = [];
  private history: { x: number; y: number; time: number }[] = [];

  private swipeUntil = 0;
  private lastFrame = -Infinity;

  constructor(private settings: GestureSettings) {}

  detect(points: Point[], category: string, score: number, now: number) {
    if (points.length !== 21 || now - this.lastFrame > 500) {
      this.history = [];
      this.previous = [];

      this.swipeUntil = 0;
    }
    this.lastFrame = now;
    if (points.length !== 21) return { gesture: 'NONE' as const, landmarks: [], confidence: null };

    // Exponential smoothing for wrist motion and the overlay.
    const landmarks = points.map(({x, y}, i) => {
      const prev = this.previous[i];
      return prev ? { x: 0.55*x + 0.45*prev.x, y: 0.55*y + 0.45*prev.y } : { x, y };
    });
    this.previous = landmarks;
    const pose = score >= this.settings.confidenceThreshold ? poses.get(category) : undefined;
    const motion = this.motion(landmarks, now);
    return {
      landmarks,
      gesture: motion ?? pose ?? 'NONE',
      confidence: pose && !motion ? score : null,
    };
  }

  private motion(p: Point[], now: number): GestureType | undefined {
    // The tail of a swipe must not seed another motion window after cooldown.
    if (now < this.swipeUntil) return 'NONE';
    const wrist = p[0];
    this.history = this.history.filter(sample => now - sample.time <= 350);
    this.history.push({ ...wrist, time: now });
    const first = this.history[0];
    const dx = (wrist.x - first.x) * (this.settings.mirrored ? -1 : 1);
    if (Math.abs(dx) >= this.settings.swipeThreshold && Math.abs(dx) > 1.5 * Math.abs(wrist.y - first.y)) {
      this.history = [];

      this.swipeUntil = now + 450;
      return dx > 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT';
    }
  }
}
