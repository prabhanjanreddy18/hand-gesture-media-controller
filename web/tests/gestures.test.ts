import { describe, it, expect, vi } from 'vitest';
import { GestureDetector } from '@/gestures/detector';
import { defaults, parseSettings } from '@/hooks/useSettings';
import { GestureHandler, executeGesture } from '@/services/gestureHandler';
import { WebMediaPlayer } from '@/services/mediaController';

const hand = (x = 0.5) => Array.from({length: 21}, () => ({x, y: 0.7}));

describe('landmarks and model categories', () => {
  it.each(['Open_Palm', 'Closed_Fist', 'Thumb_Up', 'Thumb_Down', 'Victory'])('maps %s and retains the score', category => {
    const result = new GestureDetector(defaults).detect(hand(), category, 0.82, 0);
    expect(result.gesture).toBe(category.toUpperCase());
    expect(result.confidence).toBe(0.82);
  });

  it('rejects low scores, unsupported poses and incomplete hands', () => {
    const detector = new GestureDetector(defaults);
    expect(detector.detect(hand(), 'Victory', 0.1, 0).gesture).toBe('NONE');
    expect(detector.detect(hand(), 'Pointing_Up', 0.9, 80).gesture).toBe('NONE');
    expect(detector.detect([], 'Victory', 1, 90).gesture).toBe('NONE');
  });

  it('smooths the wrist, then clears history on hand loss', () => {
    const detector = new GestureDetector(defaults);
    detector.detect(hand(0.2), '', 0, 0);
    expect(detector.detect(hand(0.3), '', 0, 50).landmarks[0].x).toBeCloseTo(0.255);
    detector.detect([], '', 0, 80);
    const result = detector.detect(hand(0.8), '', 0, 100);
    expect(result.landmarks[0].x).toBe(0.8);
    expect(result.gesture).toBe('NONE');
  });

  it.each([true, false])('tracks a multi-frame swipe, mirrored=%s', mirrored => {
    const detector = new GestureDetector({...defaults, mirrored});
    const results = [0.2, 0.3, 0.4, 0.5, 0.6].map((x, i) =>
      detector.detect(hand(x), 'Open_Palm', 0.95, i * 60));
    expect(results[3].gesture).toBe(mirrored ? 'SWIPE_LEFT' : 'SWIPE_RIGHT');
    expect(results[3].confidence).toBeNull();
    expect(results[4].gesture).toBe('NONE');
  });

  it.each([true, false])('does not replay motion sampled during swipe cooldown, mirrored=%s', mirrored => {
    const detector = new GestureDetector({...defaults, mirrored});
    const gate = new GestureHandler(defaults.gestureCooldown * 1000);
    const sweep = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.85, 0.85, 0.85, 0.85];
    const positions = [...sweep, ...sweep.slice().reverse()];
    const commands = positions.map((x, i) => {
      const time = i * 67;
      return gate.accept(detector.detect(hand(x), '', 0, time).gesture, time);
    }).filter(Boolean);
    expect(commands).toEqual(mirrored ? ['SWIPE_LEFT', 'SWIPE_RIGHT'] : ['SWIPE_RIGHT', 'SWIPE_LEFT']);
  });

});

describe('command gate', () => {
  it('requires stable frames, tolerates one dropout and never repeats a held mute', () => {
    const gate = new GestureHandler(300);
    for (const t of [0, 100]) expect(gate.accept('VICTORY', t)).toBeNull();
    expect(gate.accept('VICTORY', 200)).toBe('VICTORY');
    gate.accept('NONE', 250);
    for (const t of [300, 450, 600, 5000]) expect(gate.accept('VICTORY', t)).toBeNull();
    gate.accept('NONE', 5100);
    gate.accept('NONE', 5300);
    gate.accept('VICTORY', 5400);
    gate.accept('VICTORY', 5500);
    expect(gate.accept('VICTORY', 5600)).toBe('VICTORY');
  });

  it('honors global cooldown even across direction changes', () => {
    const gate = new GestureHandler(400);
    expect(gate.accept('SWIPE_LEFT', 0)).toBe('SWIPE_LEFT');
    expect(gate.accept('SWIPE_RIGHT', 399)).toBeNull();
    expect(gate.accept('SWIPE_RIGHT', 400)).toBe('SWIPE_RIGHT');
  });
});

function setup() {
  const video = { paused: true, play: vi.fn(async () => { video.paused = false; }),
    pause: vi.fn(() => { video.paused = true; }), volume: 0.5, muted: false, currentTime: 2, duration: 30 };
  return {video, player: new WebMediaPlayer(video)};
}

describe('media', () => {
  it('plays and pauses idempotently', async () => {
    const {player, video} = setup();
    await executeGesture(player, 'CLOSED_FIST');
    await executeGesture(player, 'CLOSED_FIST');
    executeGesture(player, 'OPEN_PALM');
    executeGesture(player, 'OPEN_PALM');
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(video.pause).toHaveBeenCalledTimes(1);
  });

  it('propagates a rejected play request', async () => {
    const {player, video} = setup();
    video.play.mockRejectedValueOnce(new Error('blocked'));
    await expect(player.play()).rejects.toThrow('blocked');
  });

  it('clamps seeks and ignores unavailable metadata', () => {
    const {player, video} = setup();
    executeGesture(player, 'SWIPE_LEFT');
    expect(video.currentTime).toBe(0);
    executeGesture(player, 'SWIPE_RIGHT');
    expect(video.currentTime).toBe(10);
    player.seek(80);
    expect(video.currentTime).toBe(30);
    video.duration = NaN;
    expect(player.rewind()).toBe(false);
  });

  it('uses native mute state and bounded volume', () => {
    const {player, video} = setup();
    video.muted = true;
    executeGesture(player, 'VICTORY');
    expect(video.muted).toBe(false);
    executeGesture(player, 'THUMB_DOWN');
    expect(video.volume).toBe(0.4);
    executeGesture(player, 'THUMB_UP');
    expect(video.volume).toBe(0.5);
    player.setVolume(2);
    expect(video.volume).toBe(1);
    player.setVolume(-1);
    expect(video.muted).toBe(true);
    player.toggleMute();
    expect(video.volume).toBeGreaterThan(0);
  });
});

it('recovers from malformed, partial and out-of-range settings', () => {
  expect(parseSettings('{')).toEqual(defaults);
  expect(parseSettings('{"gestureCooldown":-1,"mirrored":false,"soundFeedback":"yes"}'))
    .toEqual({...defaults, mirrored:false});
});
