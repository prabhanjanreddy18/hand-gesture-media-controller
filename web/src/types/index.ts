export type GestureType =
  | 'OPEN_PALM' | 'CLOSED_FIST' | 'THUMB_UP' | 'THUMB_DOWN' | 'VICTORY'
  | 'SWIPE_RIGHT' | 'SWIPE_LEFT' | 'NONE';

export interface GestureSettings {
  confidenceThreshold: number;
  gestureCooldown: number;
  swipeThreshold: number;
  mirrored: boolean;
  skeletonVisible: boolean;
  visualFeedback: boolean;
  soundFeedback: boolean;
  cameraDeviceId: string;
}

export type Point = { x: number; y: number };
