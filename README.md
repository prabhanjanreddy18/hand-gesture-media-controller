# GestureFlow

[**Live Demo**](https://prabhanjanreddy18.github.io/hand-gesture-media-controller/)

Control local media and YouTube playback with one hand. GestureFlow recognizes five hand poses and two swipes, then translates them into playback commands. The browser app controls its own player. The Windows app controls a compatible media session and system audio.

![GestureFlow homepage with a hand surrounded by six media controls over a sunset, the player and practice buttons, and seven gesture cards](docs/screenshots/homepage.png)

## Try it in the browser

1. Start the [web app](#web-app) and select **Launch Player**. The bundled silent clip lets you try seeking and playback without choosing a file.
2. Open **Practice** and select **Start camera** to see the camera preview, hand landmarks and recognition history. Practice Mode never sends playback commands.
3. In the player, select **Enable Gesture Control**. Cinema Mode keeps the camera preview hidden and shows brief feedback when a command takes effect. Recognition continues in fullscreen while the tab is visible.

Open a local audio or video file through **Quick play**, or paste a supported YouTube link. The YouTube integration uses the official IFrame Player API and retains the embedded player's controls. Settings include camera selection, confidence threshold, cooldown, swipe sensitivity and feedback preferences.

## Gesture guide

| Gesture | Browser player | Windows desktop |
| --- | --- | --- |
| Closed fist | Play | Request play |
| Open palm | Pause | Request pause |
| Thumbs up | Raise volume by 10 percentage points | Raise system volume one step |
| Thumbs down | Lower volume by 10 percentage points | Lower system volume one step |
| Victory sign | Toggle player mute | Toggle system mute |
| Swipe right | Seek forward 10 seconds | Request a 10-second forward seek |
| Swipe left | Seek back 10 seconds | Request a 10-second backward seek |

Hold a pose briefly, then relax your hand before repeating it. For a swipe, move your hand horizontally in one continuous motion.

## How it works

MediaPipe classifies poses and locates 21 hand landmarks. The motion detector compares wrist positions over a short time window to identify swipes. A command filter waits for stable poses and suppresses repeats. After a swipe, it discards the trailing movement so one gesture does not trigger two seeks.

```mermaid
flowchart TD
    Camera[Camera frames] --> Model[Local MediaPipe Gesture Recognizer]
    Model --> Pose[Static pose and confidence]
    Model --> Motion[Wrist motion over time]
    Pose --> Gate[Stability and cooldown checks]
    Motion --> Gate
    Gate --> Mode{Active mode}
    Mode -->|Practice| History[In-memory gesture history]
    Mode -->|Cinema| Web[Browser playback commands]
    Web --> Local[HTML audio or video]
    Web --> YT[YouTube IFrame API]
    Mode -->|Windows| OS[Media session and system audio]
```

| Layer | Technology |
| --- | --- |
| Web interface | React, TypeScript, Vite, React Router, CSS |
| Recognition | MediaPipe Tasks Vision, WebAssembly in the browser, OpenCV on Windows |
| Windows application | Python 3.11, PySide6, Windows Media Control, PyAutoGUI |
| Verification | Vitest, Playwright, Python unittest |

See the [architecture](docs/architecture.md) and [gesture algorithms](docs/gesture-algorithms.md) for the camera lifecycle, threading model and timing thresholds.

## Installation

Run each set of commands from the repository root in PowerShell.

### Web app

Use Node.js 24 and a recent browser with WebAssembly, WebGL and camera support.

```powershell
Set-Location web
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [GestureFlow on localhost](http://127.0.0.1:5173/hand-gesture-media-controller/). Manual playback works without camera access.

### Windows desktop

Use 64-bit Python 3.11 on Windows. Keep the repository layout intact because the desktop app shares the model in `web/public/models/`.

```powershell
Set-Location desktop
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip setuptools
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

Start playback in a compatible Windows player before enabling the camera. Volume and mute gestures affect system audio.

The original [standalone controller](gesture_controller.py) and its [requirements](requirements.txt) remain available for reference. That earlier implementation uses finger counts, opens the camera immediately and can change brightness. It runs separately from the two GestureFlow applications.

## Camera and privacy

- The browser requests video only. Recognition runs on the device using the bundled model and WASM. Neither application records or uploads camera frames.
- The browser uses local object URLs for selected files. Preferences, including the camera selection, can persist in local storage. Practice history stays in memory.
- Opening YouTube loads external scripts and an iframe. YouTube receives normal playback requests. The iframe is denied camera and microphone access.
- A hidden preview in Cinema Mode still means the camera is active. Use **Stop camera** to release it.

## Testing

After installation, run the following from the root with the development server stopped.

```powershell
Push-Location web
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
Pop-Location

Push-Location desktop
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location
```

The desktop image test skips when its fixture is missing. Follow the [test guide](docs/testing.md) to obtain the checksum-verified fixture, start a production preview and run the Playwright checks with a virtual camera. The separate YouTube test needs internet access.

## Known limitations

- Recognition tracks one hand. Lighting, occlusion and camera frame rate affect results.
- Camera access requires localhost or HTTPS in the browser. Background tabs can suspend frame processing.
- Some videos prohibit embedding. Browser autoplay rules may require a manual Play action.
- Windows players vary in their support for media-session commands. Virtual-camera tests do not measure accuracy across users or verify physical hardware.

## Copyright

Copyright © 2026 Prabhanjan Reddy Reddy. All rights reserved.

No general permission to reproduce, modify or redistribute the original project code is granted beyond applicable law and GitHub's terms.

Third-party components retain their respective licenses. See the [copyright notice](COPYRIGHT.md), [third-party notices](web/public/THIRD_PARTY_NOTICES.txt), [model attribution](web/public/models/README.md) and [asset notes](web/public/README.md).
