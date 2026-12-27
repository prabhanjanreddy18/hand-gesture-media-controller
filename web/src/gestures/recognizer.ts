import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';
import type { GestureRecognizerOptions } from '@mediapipe/tasks-vision';
import type { GestureSettings, Point } from '@/types';
import { GestureDetector } from './detector';

export async function createRecognizer(settings: GestureSettings) {
  const base = import.meta.env.BASE_URL;
  const files = await FilesetResolver.forVisionTasks(base + 'wasm');
  const options: GestureRecognizerOptions = {
    baseOptions: { modelAssetPath: base + 'models/gesture_recognizer.task', delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: settings.confidenceThreshold,
    minHandPresenceConfidence: settings.confidenceThreshold,
  };
  const recognizer = await GestureRecognizer.createFromOptions(files, options);
  const detector = new GestureDetector(settings);
  return {
    recognize(video: HTMLVideoElement, time: number) {
      const result = recognizer.recognizeForVideo(video, time);
      const top = result.gestures[0]?.[0];
      return detector.detect(result.landmarks[0] ?? [], top?.categoryName ?? '', top?.score ?? 0, time);
    },
    close() { recognizer.close(); },
  };
}

export function drawSkeleton(canvas: HTMLCanvasElement, points: Point[]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  if (!points.length) return;
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = Math.max(2, width / 320);
  ctx.beginPath();
  for (const { start, end } of GestureRecognizer.HAND_CONNECTIONS) {
    ctx.moveTo(points[start].x * width, points[start].y * height);
    ctx.lineTo(points[end].x * width, points[end].y * height);
  }
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(point.x * width, point.y * height, ctx.lineWidth * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
