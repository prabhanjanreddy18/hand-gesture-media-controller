"""Offscreen checks. No capture device, physical keystrokes or system changes."""
import os
import time
from datetime import timedelta
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

os.environ["QT_QPA_PLATFORM"] = "offscreen"
import cv2
import numpy as np
from PySide6.QtCore import QTimer
from PySide6.QtWidgets import QApplication
from main import GestureController, CameraWorker
from src.controllers.media_controller import MediaController
from src.detection.gesture_detector import GestureDetector, GestureGate, GestureType as G

FIXTURE = Path(__file__).resolve().parents[2] / ".verification/victory.jpg"


class DetectionTests(unittest.TestCase):
    def test_hold_and_release(self):
        gate = GestureGate()
        self.assertEqual([gate.accept(G.VICTORY, t) for t in [0, 0.1, 0.2, 1.5]],
                         [False, False, True, False])
        gate.accept(G.NONE, 1.6)
        gate.accept(G.NONE, 1.9)
        self.assertEqual([gate.accept(G.VICTORY, t) for t in [2, 2.1, 2.2]],
                         [False, False, True])

    def test_swipe_cooldown(self):
        gate = GestureGate()
        self.assertTrue(gate.accept(G.SWIPE_RIGHT, 0))
        self.assertFalse(gate.accept(G.SWIPE_LEFT, 0.1))
        self.assertTrue(gate.accept(G.SWIPE_LEFT, 0.5))

    def test_swipe_tail_does_not_trigger_another_seek(self):
        detector = GestureDetector()
        commands = []
        for i, x in enumerate([0.1, 0.3, 0.4, 0.5, 0.65, 0.8, 0.85, 0.85, 0.6]):
            wrist = SimpleNamespace(x=x, y=0.5)
            motion = detector.motion([wrist], i * 0.1)
            if motion in (G.SWIPE_LEFT, G.SWIPE_RIGHT):
                commands.append(motion)
        self.assertEqual(commands, [G.SWIPE_LEFT, G.SWIPE_RIGHT])

    def test_no_hand(self):
        detector = GestureDetector()
        self.addCleanup(detector.close)
        result = detector.detect(np.zeros((240, 320, 3), dtype=np.uint8), 0)
        self.assertEqual(result.gesture, G.NONE)
        self.assertIsNone(result.confidence)

    @unittest.skipUnless(FIXTURE.exists(), 'Download the MediaPipe test image per docs/testing.md')
    def test_real_model(self):
        detector = GestureDetector()
        self.addCleanup(detector.close)
        result = detector.detect(cv2.imread(str(FIXTURE)), time.monotonic())
        self.assertEqual(result.gesture, G.VICTORY)
        self.assertEqual(len(result.landmarks), 21)
        self.assertGreater(result.confidence, 0.55)
        print(f'Victory score {result.confidence:.4f}, {len(result.landmarks)} landmarks')

    @patch("src.controllers.media_controller.current_session", new_callable=AsyncMock)
    def test_transport(self, current):
        session = MagicMock()
        current.return_value = session
        session.try_play_async = AsyncMock(return_value=True)
        session.try_pause_async = AsyncMock(return_value=True)
        session.try_change_playback_position_async = AsyncMock(return_value=True)
        timeline = session.get_timeline_properties.return_value
        timeline.min_seek_time = timedelta(0)
        timeline.position = timedelta(seconds=3)
        timeline.max_seek_time = timedelta(seconds=12)
        media = MediaController()
        for action in ("play", "pause", "forward", "rewind"):
            media.send_transport(action)
        session.try_play_async.assert_awaited_once()
        session.try_pause_async.assert_awaited_once()
        seeks = session.try_change_playback_position_async.await_args_list
        self.assertEqual([call.args[0] for call in seeks], [120_000_000, 0])

    @patch("pyautogui.press")
    def test_single_key_per_action(self, press):
        media = MediaController()
        for action, key in [(media.toggle_play, 'playpause'), (media.toggle_mute, 'volumemute'),
                            (media.increase_volume, 'volumeup'), (media.decrease_volume, 'volumedown')]:
            action()
            press.assert_called_once_with(key)
            press.reset_mock()


class DesktopTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])

    @patch("pyautogui.press")
    @patch("main.cv2.VideoCapture")
    def test_offscreen_startup(self, capture, press):
        window = GestureController()
        window.show()
        self.assertTrue(window.isVisible())
        self.assertFalse(window.worker.isRunning())
        window._on_gesture_detected(G.VICTORY)
        QTimer.singleShot(50, window.close)
        self.assertEqual(self.app.exec(), 0)
        capture.assert_not_called()
        press.assert_not_called()

    @patch("main.GestureDetector")
    @patch("main.cv2.VideoCapture")
    def test_worker_failure_releases_camera_and_detector(self, capture, detector):
        worker = CameraWorker()
        messages = []
        worker.error.connect(messages.append)
        for opened in (False, True):
            capture.return_value.isOpened.return_value = opened
            capture.return_value.read.return_value = (False, None)
            worker.run()
        self.assertEqual(len(messages), 2)
        self.assertEqual(capture.return_value.release.call_count, 2)
        self.assertEqual(detector.return_value.close.call_count, 2)

    @patch("pyautogui.press")
    @patch.object(GestureController, '_send')
    def test_dispatch(self, send, press):
        window = GestureController()
        window.toggle_btn.setChecked(True)
        for command in G:
            if command != G.NONE:
                window._on_gesture_detected(command)
        self.assertEqual(press.call_count, 3)
        self.assertEqual(send.call_count, 4)
        window.close()


if __name__ == '__main__':
    unittest.main()
