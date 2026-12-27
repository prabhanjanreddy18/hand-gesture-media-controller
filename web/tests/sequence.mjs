// Optional multi-pose integration check. Supply the test video from scripts/sequence.py.
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://127.0.0.1:4173/hand-gesture-media-controller/';
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge', args:[
  '--use-fake-device-for-media-stream', '--enable-unsafe-swiftshader',
  '--use-file-for-fake-video-capture='+resolve('../.verification/gestures.y4m'),
]});
try {
  const page = await browser.newPage();
  await page.context().grantPermissions(['camera'],{origin:new URL(base).origin});
  page.on('pageerror',e=>process.stdout.write(e.message));
  await page.goto(base);
  await page.getByRole('link',{name:'Practice',exact:true}).click();
  await page.locator('.practice-feed').waitFor();
  // Observe real playback events without intercepting or replacing the recognizer.
  const mediaEvents = await page.evaluateHandle(() => {
    const events = [];
    for (const type of ['play','pause','seeking','volumechange']) {
      document.addEventListener(type, event => {
        if (!event.target.srcObject) events.push(type);
      }, true);
    }
    return events;
  });
  await page.getByRole('button',{name:'Start camera'}).click();
  await page.getByText('Camera active').waitFor();
  const found = new Set();
  for(let i=0;i<150 && found.size<7;i++) {
    for (const value of await page.locator('.recent strong').allTextContents()) {
      if (!found.has(value)) process.stdout.write(value+'\n');
      found.add(value);
    }
    await page.waitForTimeout(300);
  }
  assert.deepEqual(found,new Set(['Closed Fist','Open Palm','Thumbs Up','Thumbs Down','Victory','Swipe Left','Swipe Right']));
  assert.equal(await page.locator('iframe, audio, video:not(.preview video)').count(),0);
  assert.deepEqual(await mediaEvents.jsonValue(),[]);
  process.stdout.write('Practice: all seven recognized, zero media events outside the camera preview.\n');
  await page.getByText('Stop camera').click();
} finally { await browser.close(); }
