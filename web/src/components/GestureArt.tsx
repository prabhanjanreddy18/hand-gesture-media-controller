import type { Command } from '@/services/gestureHandler';

export const gestures: {key: Command; name: string; action: string; tip: string}[] = [
  {key:'OPEN_PALM', name:'Open Palm', action:'Pause', tip:'Face your palm toward the camera, fingers spread and pointing up.'},
  {key:'CLOSED_FIST', name:'Closed Fist', action:'Play', tip:'Curl all four fingers into your palm and rest your thumb across them.'},
  {key:'THUMB_UP', name:'Thumbs Up', action:'Volume up', tip:'Close your fingers and point your thumb straight up.'},
  {key:'THUMB_DOWN', name:'Thumbs Down', action:'Volume down', tip:'Rotate your fist so your extended thumb points down.'},
  {key:'VICTORY', name:'Victory', action:'Toggle mute', tip:'Raise your index and middle fingers in a V. Keep the other fingers folded.'},
  {key:'SWIPE_RIGHT', name:'Swipe Right', action:'Forward 10s', tip:'Move your hand briskly to your right in one continuous horizontal motion.'},
  {key:'SWIPE_LEFT', name:'Swipe Left', action:'Rewind 10s', tip:'Move your hand briskly to your left. Keep your wrist in view as you move.'},
];

export function details(key: Command) {
  return gestures.find(g => g.key === key)!;
}

function Palm() {
  return <>
    <path d="M33 83c-1-7-3-10-9-16L10 48c-4-6 2-11 7-7l12 11-7-29c-2-8 7-10 10-3l7 22-2-31c0-8 10-8 11 0l2 30 4-27c1-8 11-7 10 1l-3 29 8-18c3-7 12-3 9 5l-7 24c-2 10-8 16-8 23v5"/>
    <path className="fold" d="M29 52q10 3 13 15m-2-13q10-6 21-3m-23 26 19 1"/>
  </>;
}
function Thumb() {
  return <>
    <path d="M11 43h13c6-2 10-10 16-16 5-6 7-13 7-19 0-5 7-5 10 0 5 8 1 20-2 27h17c9 0 10 12 2 13 8 1 7 12-1 12 6 3 4 11-3 12 5 4 1 11-5 11H45c-10 0-14-6-22-6H11"/>
    <path d="M74 48H59c-7 0-7 12 0 12h14M60 60c-6 1-6 12 1 12h9m-7 0c-7 1-6 10 0 11"/>
    <path className="fold" d="M55 35q-9 3-10 12m-21-4-1 34"/>
  </>;
}
function Fist() {
  return <>
    <path d="M27 82v-7c0-5-10-13-11-22V34c0-4 2-7 6-8v-5c0-9 12-12 15-4 1-12 15-12 16 0 3-8 15-6 15 5v4c3-7 14-4 14 4v20c0 12-13 20-13 27v5"/>
    <path d="M22 26h24c11 0 11 14 0 15H34q-2 8-10 10m13-34v9m16-9v20m15-11v14c0 11-15 10-15 0m15 0c0 10 14 9 14-1M37 41c2 11 15 10 16-1"/>
    <path className="fold" d="M34 42q16 4 17 21m-17 13h27"/>
  </>;
}
function Victory() {
  return <>
    <path d="M29 83v-7c0-6-10-12-10-25 0-5 5-9 12-9L20 14c-3-9 8-13 12-5l14 30 11-30c3-9 15-5 12 5L59 42c3-8 14-5 13 4 5-5 13-1 11 7l-3 10c-2 7-11 10-11 17v3"/>
    <path d="M31 42l20 1c10 1 9 13-2 14l-12-1q-1 7-9 9m31-23-4 12c-3 8 9 13 13 4l4-12m-4 12c-2 8 9 11 12 4"/>
    <path className="fold" d="M37 56q11 3 14 12"/>
  </>;
}
export function GestureArt({gesture}: {gesture: Command}) {
  const swipe = gesture.startsWith('SWIPE');
  return <svg className="hand-art" width="92" height="92" viewBox="0 0 94 90" fill="none" stroke="currentColor" strokeWidth="2.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {gesture === 'OPEN_PALM' && <Palm/>}
    {gesture === 'CLOSED_FIST' && <Fist/>}
    {gesture === 'VICTORY' && <Victory/>}
    {gesture.startsWith('THUMB') && <g transform={gesture === 'THUMB_UP' ? undefined : 'rotate(180 46 44)'}><Thumb/></g>}
    {swipe && <g transform={gesture === 'SWIPE_LEFT' ? 'translate(94 0) scale(-1 1)' : undefined}>
      <g transform="translate(6 24) scale(.7)" strokeWidth="3.65"><Palm/></g>
      <path className="direction" d="M20 13h58M68 4l10 9-10 9M67 43h17m-19 9h11"/>
    </g>}
  </svg>;
}
