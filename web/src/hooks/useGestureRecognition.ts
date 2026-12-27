import { useEffect, useRef, useState, type RefObject } from 'react';
import { GestureHandler, type Command } from '@/services/gestureHandler';
import type { GestureSettings, GestureType } from '@/types';

const idle = { gesture: 'NONE' as GestureType, confidence: null as number | null, fps: 0, latency: 0, hand: false };

export function useGestureRecognition(
  videoRef: RefObject<HTMLVideoElement>, enabled: boolean, settings: GestureSettings,
  onCommand: (command: Command) => void, onError: (message: string) => void,
  practice = false,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [result, setResult] = useState(idle);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!enabled || !video) return;
    const gate = new GestureHandler(settings.gestureCooldown * 1000);
    let disposed = false;
    let animation = 0;
    let close: (() => void) | undefined;

    function fail(error: unknown) {
      if (!disposed) onError('Gesture recognition failed. ' + (error instanceof Error ? error.message : String(error)));
    }
    async function start() {
      const { createRecognizer, drawSkeleton } = await import('@/gestures');
      if (disposed || !video) return;
      // Cinema swipes always follow the user's own left/right, independent of the practice mirror.
      const model = await createRecognizer(practice ? settings : { ...settings, mirrored: true });
      if (disposed) return model.close();
      close = model.close;
      setReady(true);
      let previous = -Infinity, videoTime = -1, lastDisplay = -Infinity;
      const times: number[] = [];
      function tick() {
        if (disposed || !video) return;
        try {
          const now = performance.now();
          if (!document.hidden && video.readyState >= 2 && videoTime !== video.currentTime && now - previous >= 40) {
            previous = now;
            videoTime = video.currentTime;
            const { gesture, confidence, landmarks } = model.recognize(video, now);
            const latency = performance.now() - now;
            const command = gate.accept(gesture, now);
            if (command) onCommand(command);

            if (practice) {
              if (canvas && settings.skeletonVisible) {
                if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
                  canvas.width = video.videoWidth;
                  canvas.height = video.videoHeight;
                }
                drawSkeleton(canvas, landmarks);
              }
              times.push(now);
              while (times[0] < now - 1000) times.shift();
              if (command || now - lastDisplay >= 120) {
                const fps = times.length < 2 ? 0 : (times.length - 1) * 1000 / (now - times[0]);
                setResult({ gesture, confidence, latency, fps, hand: landmarks.length > 0 });
                lastDisplay = now;
              }
            }
          }
          animation = requestAnimationFrame(tick);
        } catch (error) { fail(error); }
      }
      animation = requestAnimationFrame(tick);
    }
    start().catch(fail);
    return () => {
      disposed = true;
      cancelAnimationFrame(animation);
      close?.();
      if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
      setReady(false);
      setResult(idle);
    };
  }, [videoRef, enabled, settings, onCommand, onError, practice]);

  return { result, canvasRef, ready };
}
