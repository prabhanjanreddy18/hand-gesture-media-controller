// Optional live check. Only loads the official YouTube API developer example.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import process from 'node:process';

const base = process.argv[2] ?? 'http://127.0.0.1:4173/hand-gesture-media-controller/';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', args: [
  '--mute-audio', '--use-fake-device-for-media-stream',
  '--use-file-for-fake-video-capture=' + resolve('../.verification/gestures.y4m'),
  '--enable-unsafe-swiftshader',
] });
const log = (...args) => process.stdout.write(args.join(' ')+'\n');
const page = await browser.newPage({viewport:{width:1440,height:960}});
try {
  page.on('pageerror', e => log(e.message));
  page.on('console', m => { if (m.type()==='error') log(m.text().slice(0,160)); });
  await page.context().grantPermissions(['camera'],{origin:new URL(base).origin});
  await page.goto(base);
  await page.getByLabel('YouTube URL').fill('https://youtu.be/M7lc1UVf-VE');
  await page.getByTitle('Load YouTube video').click();
  const frame = page.frameLocator('iframe');
  await frame.locator('video').first().waitFor({state:'attached'});
  await page.locator('.yt-notice').waitFor({state:'detached'});
  await page.waitForTimeout(1000);
  await page.screenshot({path:'../.verification/youtube.png'});
  await page.locator('iframe').click();
  const media = frame.locator('video').first();
  await page.waitForTimeout(7000);
  log('YouTube player', (await frame.locator('body').innerText()).slice(0,220));
  const initial = await media.evaluate(v => v.currentTime);
  log('Playback time',initial);
  assert.ok(initial>0, 'External playback did not advance');
  await page.getByTitle('Fullscreen',{exact:true}).click();
  assert.ok(await page.evaluate(()=>!!document.fullscreenElement));
  await page.getByTitle('Exit fullscreen').click();
  // A second seek during the same swipe can be hidden by identical feedback.
  const seeks = await media.evaluateHandle(video => {
    const times = [];
    video.addEventListener('seeked', () => {
      if (video.paused) times.push(video.currentTime);
    });
    return times;
  });
  await page.getByText('Enable Gesture Control').click();
  const messages = new Set();
  const times = new Map();
  for(let i=0;i<140;i++){
    const value = await page.locator('.feedback').allTextContents();
    if(value.length && !messages.has(value[0])) {
      messages.add(value[0]);
      const state = await media.evaluate(v => ({time:v.currentTime,paused:v.paused,muted:v.muted,volume:v.volume}));
      log(value[0],JSON.stringify(state));
      if (state.paused) times.set(value[0], state.time);
    }
    if (messages.has('Playing') && times.has('Forward 10s') && times.has('Backward 10s')) break;
    await page.waitForTimeout(230);
  }
  await page.getByText('Stop camera').click();
  log('Confirmed feedback:',[...messages].join(', '));
  const completed = await seeks.jsonValue();
  log('Completed paused seeks', JSON.stringify(completed));
  assert.equal(completed.length, 2, 'Expected one completed seek per swipe');
  const backward = times.get('Paused') - times.get('Backward 10s');
  const forward = times.get('Forward 10s') - times.get('Backward 10s');
  assert.ok(Math.abs(backward - 10) < 0.5, 'Swipe Left did not rewind ten seconds');
  assert.ok(Math.abs(forward - 10) < 0.5, 'Swipe Right did not advance ten seconds');
  log('Measured seek distances (seconds)', backward, forward);
  await page.getByText('Use sample').click();
  assert.equal(await page.locator('iframe').count(),0);
} finally {
  log(await page.locator('body').innerText());
  await browser.close();
}
