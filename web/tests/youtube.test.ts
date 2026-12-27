import {expect, it} from 'vitest';
import {youtubeId, youtubeError} from '@/services/youtube';

it.each([
  'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=10',
  'https://youtu.be/M7lc1UVf-VE?si=abc',
  'https://m.youtube.com/shorts/M7lc1UVf-VE',
  'www.youtube.com/shorts/M7lc1UVf-VE/',
  'https://youtube.com/embed/M7lc1UVf-VE',
])('extracts a single video ID from %s', url => {
  expect(youtubeId(url)).toBe('M7lc1UVf-VE');
});

it.each([
  'https://www.youtube.com.example.com/watch?v=M7lc1UVf-VE',
  'https://www.youtube.com@evil.example/watch?v=M7lc1UVf-VE',
  'https://youtube.com/watch?v=<script>',
  'https://youtu.be/short',
  'https://www.youtube.com/playlist?list=M7lc1UVf-VE',
  'javascript:alert(1)',
  'https://youtu.be/1234567890AB',
  '',
])('rejects invalid sources %s', value => expect(youtubeId(value)).toBeNull());

it('explains embedded playback restrictions and unavailable videos', () => {
  expect(youtubeError(101)).toMatch(/disabled/);
  expect(youtubeError(150)).toBe(youtubeError(101));
  expect(youtubeError(100)).toMatch(/private/);
  expect(youtubeError(153)).toMatch(/verify/);
});
