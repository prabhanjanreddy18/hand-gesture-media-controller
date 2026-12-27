import { useCallback, useEffect, useRef, useState } from 'react';

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const [status, setStatus] = useState<'off' | 'starting' | 'connected'>('off');
  const [error, setError] = useState('');

  const release = useCallback(() => {
    request.current++;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const stopCamera = useCallback((message = '') => {
    release();
    setStatus('off');
    setError(message);
  }, [release]);

  useEffect(() => {
    const stop = () => stopCamera();
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      release();
    };
  }, [release, stopCamera]);

  async function startCamera(deviceId: string) {
    release();
    const id = request.current;
    setError('');
    setStatus('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access requires HTTPS or localhost and a supported browser.');
      }
      const media = await navigator.mediaDevices.getUserMedia({
        video: { frameRate: {ideal: 24, max: 30}, width: { ideal: 640 }, height: { ideal: 480 },
          deviceId: deviceId ? { exact: deviceId } : undefined },
        audio: false,
      });
      const video = videoRef.current;
      if (id !== request.current || !video) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = media;
      media.getVideoTracks()[0].onended = () => {
        if (request.current === id) stopCamera('Camera disconnected. Check the device and try again.');
      };
      video.srcObject = media;
      await video.play();
      if (request.current === id) setStatus('connected');
    } catch (reason) {
      if (request.current !== id) return;
      if (reason instanceof Error && reason.name === 'NotAllowedError') {
        stopCamera('Camera access denied. Allow camera access in your browser and try again.');
      } else if (reason instanceof Error && ['NotFoundError', 'OverconstrainedError'].includes(reason.name)) {
        stopCamera('Camera unavailable. Check your connection or select the default camera in Settings.');
      } else {
        stopCamera(reason instanceof Error ? reason.message : 'Unable to open camera.');
      }
    }
  }

  return { status, error, videoRef, startCamera, stopCamera };
}
