import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:4173/hand-gesture-media-controller/';
const dir = resolve('../.verification');
await mkdir(dir, { recursive: true });
const image = await readFile(resolve(dir, 'victory.jpg'));
assert.equal(createHash('sha256').update(image).digest('hex'), '84cb8853e3df614e0cb5c93a25e3e2f38ea5e4f92fd428ee7d867ed3479d5764');
const video = resolve(dir, 'victory.y4m');
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', args: [
  '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + video,
  '--enable-unsafe-swiftshader',
] });
const errors = [];
let runtimeInfo = 0;
const assets = new Set();
const log = (...args) => process.stdout.write(args.join(' ') + '\n');
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', message => {
    // MediaPipe routes this exact CPU initialization message through stderr.
    if (message.type() === 'error' && message.text() === 'INFO: Created TensorFlow Lite XNNPACK delegate for CPU.') {
      runtimeInfo++;
      return;
    }
    if (message.type() === 'error') errors.push(message.text());
    if (['warning', 'error'].includes(message.type())) log(message.type(), message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    if (response.ok()) assets.add(new URL(response.url()).pathname);
  });
  page.on('request', request => {
    if (request.url().startsWith('http') && (!request.url().startsWith(base) || request.method() !== 'GET')) {
      errors.push('Unexpected network request ' + request.url());
    }
  });
  const shot = name => page.screenshot({path: resolve(dir, name + '.png'), fullPage: true});
  const click = name => page.getByText(name, {exact: true}).first().click();
  const media = page.locator('video[aria-label="Media player"]');
  const control = name => page.getByTitle(name, {exact: true}).click();
  const noOverflow = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth));
  const loaded = async () => page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]')?.readyState >= 2);
  await page.goto(base);
  assert.ok(await page.evaluate(() => !document.querySelector('video')));
  await page.getByText('Launch Player').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot('home');
  assert.equal(await page.locator('.gesture-tile').count(),7);
  await page.getByLabel('YouTube URL').fill('https://example.com/watch?v=M7lc1UVf-VE');
  await control('Load YouTube video');
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('iframe').count(),0);
  await click('Gesture Guide');
  await page.locator('article').first().waitFor();
  await shot('library');
  await click('Settings');
  await page.getByRole('switch', { name: 'Mirror practice preview' }).click();
  await page.reload();
  assert.equal(await page.getByRole('switch', { name: 'Mirror practice preview' }).getAttribute('aria-checked'), 'false');
  await click('Reset preferences');
  await shot('settings');
  await click('Player');
  await loaded();
  await page.waitForTimeout(500);
  assert.equal(await media.evaluate(el => Math.round(el.duration)), 30);
  await shot('controller');
  await control('Play/Pause');
  await page.locator('.local-stage.idle').waitFor();
  assert.ok(await media.evaluate(el => el.currentTime > 1));
  await page.mouse.move(350,300);
  await page.locator('.local-stage:not(.idle)').waitFor();
  await page.keyboard.press('k');
  assert.ok(await media.evaluate(el => el.paused));
  await control('Forward 10s');
  assert.ok(await media.evaluate(el => el.currentTime >= 10));
  await control('Rewind 10s');
  assert.ok(await media.evaluate(el => el.currentTime < 9));
  await page.getByRole('slider',{name:'Volume'}).focus();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await media.evaluate(el=>el.volume),0.99);
  const timeline = page.getByRole('slider', {name:'Seek timeline'});
  await timeline.focus();
  await page.keyboard.press('Home');
  assert.equal(await media.evaluate(el=>el.currentTime),0);
  await timeline.fill('3.5');
  await page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]').currentTime === 3.5);
  await timeline.press('Home');
  await page.waitForFunction(() => !document.querySelector('video[aria-label="Media player"]').seeking);
  assert.equal(await media.evaluate(el=>el.currentTime),0);
  assert.equal(await timeline.inputValue(),'0');
  log('Timeline Home: 3.5s to 0s, playhead and slider agree');
  for (const value of [true, false]) {
    await control('Mute/Unmute');
    assert.equal(await media.evaluate(el => el.muted), value);
  }
  const input = page.locator('input[type=file]');
  // One second of silent 8-bit PCM, for local file selection and decoding.
  const wav = Buffer.alloc(8044, 128);
  wav.write('RIFF'); wav.writeUInt32LE(8036,4); wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(8000,24); wav.writeUInt32LE(8000,28); wav.writeUInt16LE(1,32);
  wav.writeUInt16LE(8,34); wav.write('data',36); wav.writeUInt32LE(8000,40);
  await input.setInputFiles({ name: 'test.wav', mimeType: 'audio/wav', buffer: wav });
  await page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]').duration === 1);
  await control('Play/Pause');
  await page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]').currentTime > 0.05);
  await input.setInputFiles('public/sample.webm');
  await page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]').videoWidth === 960);
  await control('Play/Pause');
  await page.waitForFunction(() => document.querySelector('video[aria-label="Media player"]').currentTime > 0.1);
  await click('Use sample');
  await loaded();
  log('Navigation, settings, sample, controls, local WAV and WebM passed');
  await page.context().grantPermissions([], {origin: new URL(base).origin});
  await click('Enable Gesture Control');
  await page.getByText(/Camera access denied/).waitFor();
  await page.context().grantPermissions(['camera'],{origin:new URL(base).origin});
  await control('Fullscreen');
  await page.waitForFunction(()=>!!document.fullscreenElement);
  await page.keyboard.press('f');
  await page.waitForFunction(()=>!document.fullscreenElement);
  await click('Enable Gesture Control');
  await control('Fullscreen');
  await page.getByText('Camera active').waitFor();
  const preview = page.locator('video[data-camera]');
  assert.equal(await preview.isVisible(),false);
  assert.equal(await page.locator('canvas').count(),0);
  assert.equal(await page.getByText(/FPS|VICTORY|Confidence/i).count(),0);
  await page.locator('.feedback').getByText('Muted').waitFor();
  assert.ok(await page.evaluate(()=>document.fullscreenElement?.classList.contains('cinema')));
  assert.ok(await media.evaluate(el => el.muted));
  const track = await preview.evaluateHandle(el=>el.srcObject.getVideoTracks()[0]);
  await page.waitForTimeout(1800);
  assert.equal(await page.locator('.feedback').count(),0);
  assert.ok(await media.evaluate(el=>el.muted),'Held pose triggered twice');
  await shot('cinema');
  await click('Stop camera');
  assert.equal(await track.evaluate(t=>t.readyState),'ended');
  assert.ok(await preview.evaluate(el=>!el.srcObject));
  await page.keyboard.press('f');
  await page.waitForFunction(()=>!document.fullscreenElement);
  log('Permission denial, fullscreen, hidden inference, feedback expiry, no repeats and track cleanup passed');
  await click('Practice');
  await page.getByRole('button',{name:'Start camera'}).waitFor();
  assert.equal(await page.locator('video[aria-label="Media player"], iframe').count(),0);
  await click('Start camera');
  await page.getByText('Victory recognized').waitFor();
  assert.equal(await page.locator('.recent time').count(),1);
  assert.ok(await page.locator('canvas').evaluate(c=>
    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>0)));
  const track2 = await page.locator('video').evaluateHandle(el=>el.srcObject.getVideoTracks()[0]);
  log('Practice',await page.locator('.metrics').innerText());
  await click('Settings');
  assert.equal(await track2.evaluate(t=>t.readyState),'ended');
  await page.getByRole('switch',{name:'Temporary command feedback'}).click();
  await click('Player');
  await loaded();
  await click('Enable Gesture Control');
  await page.waitForFunction(()=>document.querySelector('video[aria-label="Media player"]').muted);
  assert.equal(await page.locator('.feedback').count(),0);
  await click('Stop camera');
  await click('Settings');
  await click('Reset preferences');
  await click('Practice');
  await shot('practice');
  await page.setViewportSize({width:375,height:812});
  for(const route of ['settings','library','practice','','controller']){
    await page.goto(base+'#/'+route);
    await page.waitForTimeout(400);
    if(route==='controller') await loaded();
    await noOverflow();
    await shot('mobile-'+(route || 'home'));
  }
  for (const suffix of ['.task', '.wasm', '.webm', '.svg']) {
    assert.ok([...assets].some(path => path.endsWith(suffix)), 'missing asset ' + suffix);
  }
  assert.deepEqual(errors, []);
  log('XNNPACK INFO messages on stderr:', runtimeInfo);
  log('PASS: permission denial, real inference on fixture, skeleton, single mute, cleanup, mobile layouts. Zero unexpected errors.');
} catch (error) {
  const page = browser.contexts()[0]?.pages()[0];
  log('Page:', await page?.locator('body').innerText(), JSON.stringify(errors));
  throw error;
} finally {
  await browser.close();
}
