# GestureFlow interview notes

**What failed before recognition could run?** The camera preview mounted only after connection, and the inference hook read an unrelated element. A single mounted video now receives the stream and feeds the recognizer. The browser test checks the resulting skeleton, mute state and track shutdown.

**Why use a model and a motion detector?** A single-frame classifier is useful for poses. A swipe depends on a sequence of wrist locations. The [algorithm notes](gesture-algorithms.md) describe thresholds and their limitations.

**Why did cooldown alone fail?** A held gesture outlasts the timer. The command gate also latches the accepted pose and waits for a stable release or a different gesture. The tests cover short detection dropouts.

**What do the measurements mean?** Frame rate counts processed frames over a rolling one-second window in Practice. Inference latency excludes media playback and DOM painting. A category score describes one prediction. To estimate accuracy, compare predictions with independently labeled examples across users and lighting conditions.

**What would you profile next?** Measure input lag and long tasks on lower-powered devices. Inference currently runs synchronously on the main thread. A worker would require transferring frames, preventing backlogs and releasing resources on cancellation.

**What can you demonstrate?** Run the unit tests and the virtual-camera test described in [testing.md](testing.md). Explain the difference between a known public test image, synthetic landmark sequences and live hardware. Avoid claiming measured gains without a reproducible baseline.
