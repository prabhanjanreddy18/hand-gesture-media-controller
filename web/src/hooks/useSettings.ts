import { useState } from 'react';
import type { GestureSettings } from '@/types';

const key = 'gestureflow-settings';
export const defaults: GestureSettings = {
  confidenceThreshold: 0.5, gestureCooldown: 0.3, swipeThreshold: 0.15,
  mirrored: true, skeletonVisible: true, visualFeedback: true, soundFeedback: false, cameraDeviceId: '',
};

export function parseSettings(raw: string | null): GestureSettings {
  if (!raw) return defaults;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return defaults;
    const values: Record<string, unknown> = { ...saved };
    const result = { ...defaults };
    for (const field of ['mirrored', 'skeletonVisible', 'visualFeedback', 'soundFeedback'] as const) {
      if (typeof values[field] === 'boolean') result[field] = values[field];
    }
    if (typeof values.cameraDeviceId === 'string') result.cameraDeviceId = values.cameraDeviceId;
    for (const [field, min, max] of [
      ['confidenceThreshold', 0.1, 0.9], ['gestureCooldown', 0.1, 1], ['swipeThreshold', 0.05, 0.3],
    ] as const) {
      const value = values[field];
      if (typeof value === 'number' && value >= min && value <= max) result[field] = value;
    }
    return result;
  } catch {
    return defaults;
  }
}

let temporary: GestureSettings | undefined;
export function useSettings() {
  const [settings, setSettings] = useState(() => {
    try { return temporary ?? parseSettings(localStorage.getItem(key)); }
    catch { return temporary ?? defaults; }
  });
  const [persistent, setPersistent] = useState(!temporary);
  function updateSettings(changes: Partial<GestureSettings>) {
    const updated = { ...settings, ...changes };
    setSettings(updated);
    try {
      localStorage.setItem(key, JSON.stringify(updated));
      temporary = undefined;
      setPersistent(true);
    } catch {
      temporary = updated;
      setPersistent(false);
    }
  }
  return { settings, updateSettings, persistent };
}
