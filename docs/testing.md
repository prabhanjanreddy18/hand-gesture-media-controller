# Verification

The commands below start at the project root. Use Node 24 and the Python 3.11 environment described in the README. Install dependencies on a clean checkout first. On Windows, stop Vite before running npm ci because Rollup may lock a native module.

## Web checks and production preview

```powershell
Set-Location .\web
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

The project pins csstype 3.2.2 for compatibility with the installed React and Framer Motion declarations. TypeScript checks application, test and Vite sources with strict and library checks enabled.

## Browser and desktop tests

Run the following in a second PowerShell window from the root. The public image is used only in tests. The fixture script verifies its SHA-256 and converts it to a short virtual-camera loop. The sample script uses the same optional encoder. Neither script uses the physical camera.

```powershell
New-Item -ItemType Directory -Force .verification | Out-Null
curl.exe -fsSL https://storage.googleapis.com/mediapipe-assets/victory.jpg -o .verification/victory.jpg
.\desktop\.venv\Scripts\python.exe -m pip install imageio-ffmpeg==0.8.2
.\desktop\.venv\Scripts\python.exe web/scripts/fixture.py
Push-Location .\desktop
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m compileall -q main.py src tests
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location
Set-Location .\web
npm.cmd run test:browser
```

Playwright uses installed Microsoft Edge by default. Set `$env:BROWSER_CHANNEL = 'chrome'` to try installed Chrome. The headless shell alone returned NotSupportedError on this machine. To check the running development server, use `npm.cmd run test:browser -- http://127.0.0.1:5173/hand-gesture-media-controller/`.

The browser tests verify the rendered pages, file playback, seeking, settings, denied camera access, local asset loading, a real inference result, one mute action for a held pose, the skeleton, and track cleanup. Browser console errors fail the test apart from the exact TensorFlow Lite XNNPACK initialization INFO line, which is counted separately. Screenshots in `.verification` show camera-off pages. This directory is ignored by Git.

The desktop suite exercises the offscreen Qt window, detector, temporal gate, camera failure cleanup and mocked commands. The positive image test skips if the fixture is missing. No operating system keys are sent.

## Seven-gesture and YouTube checks

Use the same local preview and Python virtual environment. From the project root, prepare the additional public MediaPipe images for the sequence test. The script validates their hashes, rotates a thumbs-up example and moves an open-palm image horizontally. The resulting Y4M file drives the real model in Edge. Keep the generated files in the ignored verification folder.

```powershell
foreach ($name in 'thumb_up','fist','left_hands') {
    curl.exe -fsSL "https://storage.googleapis.com/mediapipe-assets/$name.jpg" -o ".verification/$name.jpg"
}
.\desktop\.venv\Scripts\python.exe web/scripts/sequence.py
Set-Location .\web
node tests/sequence.mjs
node tests/youtube.mjs
```

The first script checks all seven entries in Practice and watches for unintended playback, seeking and volume events. The second is an optional online test. It plays the official developer example with browser audio muted and checks the embedded video's actual timestamp before and after the two swipes. It requires YouTube availability, embeddability and sufficient frame throughput for the timed sequence.

## Physical checks still needed

Test the real webcam separately with permission granted and revoked. Check left and right hands, edge-of-frame tracking, low light, swipe direction, repeated holds and camera indicator shutdown. Verify the target Windows player accepts transport commands before relying on it. System volume changes require deliberate manual testing. Do not report a gesture accuracy rate from the single image test.
