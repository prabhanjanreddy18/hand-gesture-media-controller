# GestureFlow architecture

## Browser

The React hash router provides Home, Player, Gesture Guide, Practice and Settings. The player supports the bundled sample, local files via object URLs and eligible YouTube videos via the [official IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Selecting YouTube loads external scripts and an iframe. The iframe is denied camera and microphone access. Media controls and the camera stream use separate elements.

1. Enabling gesture control requests video only. A request counter invalidates permissions that arrive after cancellation. The camera stays hidden in the player. Practice has a separate camera preview with an optional skeleton.
2. The recognition hook loads same-origin WASM and the gesture model in VIDEO mode. It processes fresh frames synchronously with at least 40 ms between starts and skips hidden tabs. It releases tracks and closes the model when stopped or on route exit.
3. The detector combines five model categories with two wrist motion directions. The command gate requires a stable pose and inhibits held commands. Cinema sends accepted commands to the active player. Practice sends them only to an in-memory history.
4. Local playback synchronizes the timeline immediately during seeks and again on media events. Fullscreen uses the enclosing player so camera state and controls remain available. YouTube retains its native controls. The app checks YouTube state before displaying command feedback.
5. Practice displays measured latency, a rolling processing rate and the classifier score for static gestures. The player avoids per-frame UI updates from inference. Settings persist locally.

## Windows

The PySide6 window starts idle. A QThread owns OpenCV capture and a MediaPipe Tasks recognizer. Signals update the Qt UI and dispatch accepted actions on the main thread. The worker checks for interruption between reads, releases resources in a finally block and finishes before the window closes. A second short-lived thread sends Play, Pause and Seek to the active Windows media session. PyAutoGUI emits one system key for manual play/pause, mute or relative volume. Hardware and the receiving application determine their effect.

The original standalone Python script remains independent. It uses legacy MediaPipe Hands, opens the webcam immediately and may change brightness and volume. The desktop UI never invokes that script.
