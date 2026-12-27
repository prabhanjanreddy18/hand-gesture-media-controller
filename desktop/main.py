"""GestureFlow desktop media-key controller. Camera starts only on request."""
import sys
import time

import cv2
import pyautogui
from PySide6.QtCore import QThread, Signal, Slot
from PySide6.QtWidgets import (
    QApplication, QWidget, QVBoxLayout, QHBoxLayout, QPushButton, QLabel,
    QGroupBox, QProgressBar,
)

from src.detection.gesture_detector import GestureDetector, GestureType, GestureGate
from src.controllers.media_controller import MediaController


class CameraWorker(QThread):
    connected = Signal()
    gesture_detected = Signal(object)
    observation = Signal(object, object)
    fps_updated = Signal(float)
    error = Signal(str)

    def run(self):
        detector = GestureDetector()
        gate = GestureGate()
        cap = None
        try:
            detector.initialize()
            if self.isInterruptionRequested():
                return
            cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                raise RuntimeError("Cannot open camera. Check permissions and other camera apps.")
            start = time.monotonic()
            frames = 0
            first_frame = True
            while not self.isInterruptionRequested():
                ok, frame = cap.read()
                if not ok:
                    raise RuntimeError("Camera stopped delivering frames.")
                if first_frame:
                    first_frame = False
                    self.connected.emit()
                now = time.monotonic()
                result = detector.detect(frame, now)
                if self.isInterruptionRequested():
                    break
                self.observation.emit(result.gesture, result.confidence)
                if gate.accept(result.gesture, now):
                    self.gesture_detected.emit(result.gesture)
                frames += 1
                elapsed = time.monotonic() - start
                if elapsed >= 1:
                    self.fps_updated.emit(frames / elapsed)
                    start, frames = time.monotonic(), 0
        except Exception as exc:
            self.error.emit(str(exc))
        finally:
            if cap is not None:
                cap.release()
            detector.close()


class TransportWorker(QThread):
    error = Signal(str)

    def __init__(self, media, parent):
        super().__init__(parent)
        self.media = media
        self.action = None

    def run(self):
        try:
            self.media.send_transport(self.action)
        except TimeoutError:
            self.error.emit("The active media player timed out.")
        except Exception as exc:
            self.error.emit(str(exc))


class GestureController(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle('GestureFlow - Touchless Media Controller')
        self.resize(740, 390)
        self.media_controller = MediaController()
        media = self.media_controller
        self.transport = TransportWorker(media, self)
        self.transport.error.connect(self._error)
        self.transport.finished.connect(self._transport_finished)
        self.commands = {
            'toggle': media.toggle_play,
            GestureType.CLOSED_FIST: lambda: self._send('play'),
            GestureType.OPEN_PALM: lambda: self._send('pause'),
            GestureType.VICTORY: media.toggle_mute,
            GestureType.THUMB_UP: media.increase_volume,
            GestureType.THUMB_DOWN: media.decrease_volume,
            GestureType.SWIPE_LEFT: lambda: self._send('rewind'),
            GestureType.SWIPE_RIGHT: lambda: self._send('forward'),
        }
        self.worker = CameraWorker(self)
        self.worker.connected.connect(self._connected)
        self.worker.observation.connect(self._observe)
        self.worker.gesture_detected.connect(self._on_gesture_detected)
        self.worker.fps_updated.connect(self._fps)
        self.worker.error.connect(self._error)
        self.worker.finished.connect(self._finished)
        self.closing = False
        self._init_ui()

    def _init_ui(self):
        layout = QVBoxLayout(self)
        header = QHBoxLayout()
        title = QLabel('GestureFlow Media Controller')
        title.setStyleSheet('font-size: 18px; font-weight: bold; color: #0ea5e9;')
        header.addWidget(title)
        header.addStretch()
        self.camera_status = QLabel('Camera off')
        header.addWidget(self.camera_status)
        layout.addLayout(header)

        group = QGroupBox('System media controls')
        controls = QHBoxLayout(group)
        for name, command in [('Play/Pause', 'toggle'),
                              ('<< 10s', GestureType.SWIPE_LEFT),
                              ('10s >>', GestureType.SWIPE_RIGHT),
                              ('Mute/Unmute', GestureType.VICTORY),
                              ('Volume down', GestureType.THUMB_DOWN),
                              ('Volume up', GestureType.THUMB_UP)]:
            button = QPushButton(name)
            button.clicked.connect(lambda checked=False, key=command: self._execute(key))
            controls.addWidget(button)
        layout.addWidget(group)
        guide = QLabel('Palm pauses and fist plays. Victory toggles mute. Thumbs adjust volume.\n'
                       'Swipe left or right to seek 10 seconds in a compatible Windows media player.')
        guide.setWordWrap(True)
        layout.addWidget(guide)

        group = QGroupBox('Gesture status')
        status = QVBoxLayout(group)
        self.gesture_label = QLabel('Current gesture: None')
        self.fps_label = QLabel('FPS: —')
        self.confidence_bar = QProgressBar()
        self.confidence_bar.setRange(0, 100)
        self.confidence_bar.hide()
        for widget in (self.gesture_label, self.fps_label, self.confidence_bar):
            status.addWidget(widget)
        layout.addWidget(group)
        self.status_label = QLabel('Ready. Starting the camera enables system media keys.')
        self.status_label.setWordWrap(True)
        layout.addWidget(self.status_label)
        self.toggle_btn = QPushButton('Start Camera')
        self.toggle_btn.setCheckable(True)
        self.toggle_btn.clicked.connect(self._toggle_gestures)
        layout.addWidget(self.toggle_btn)

    @Slot(bool)
    def _toggle_gestures(self, checked):
        if checked:
            self.status_label.setText('Loading local model…')
            self.toggle_btn.setText('Stop Camera')
            self.worker.start()
        else:
            self.toggle_btn.setEnabled(False)
            self.worker.requestInterruption()

    @Slot()
    def _connected(self):
        self.camera_status.setText('Camera connected')
        self.status_label.setText('Gestures active')

    @Slot(object, object)
    def _observe(self, gesture, score):
        self.gesture_label.setText('Current gesture: ' + gesture.name.replace('_', ' '))
        self.confidence_bar.setVisible(score is not None)
        if score is not None:
            self.confidence_bar.setValue(round(score * 100))

    @Slot(float)
    def _fps(self, fps):
        self.fps_label.setText(f'FPS: {fps:.1f}')

    def _send(self, action):
        if not self.transport.isRunning():
            self.transport.action = action
            self.transport.start()

    @Slot()
    def _transport_finished(self):
        if self.closing and not self.worker.isRunning():
            self.close()

    def _execute(self, gesture):
        try:
            self.commands[gesture]()
        except (pyautogui.FailSafeException, OSError) as exc:
            self._error(str(exc))
            self.toggle_btn.setChecked(False)
            self.worker.requestInterruption()

    @Slot(object)
    def _on_gesture_detected(self, gesture):
        if self.toggle_btn.isChecked() and not self.closing:
            self._execute(gesture)

    @Slot(str)
    def _error(self, message):
        self.status_label.setText('Error: ' + message)

    @Slot()
    def _finished(self):
        self.toggle_btn.setChecked(False)
        self.toggle_btn.setText('Start Camera')
        self.toggle_btn.setEnabled(True)
        self.camera_status.setText('Camera off')
        self.fps_label.setText('FPS: —')
        self._observe(GestureType.NONE, None)
        if not self.status_label.text().startswith('Error:'):
            self.status_label.setText('Camera stopped')
        if self.closing:
            self.close()

    def closeEvent(self, event):
        if self.worker.isRunning() or self.transport.isRunning():
            self.closing = True
            self.toggle_btn.setChecked(False)
            self.toggle_btn.setEnabled(False)
            self.worker.requestInterruption()
            self.status_label.setText('Waiting for active operations…')
            event.ignore()
        else:
            event.accept()


def main():
    app = QApplication(sys.argv)
    window = GestureController()
    window.show()
    return app.exec()


if __name__ == '__main__':
    sys.exit(main())
