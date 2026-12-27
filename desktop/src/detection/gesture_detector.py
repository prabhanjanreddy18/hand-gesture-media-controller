"""Local MediaPipe inference and temporal filtering for webcam frames."""
import sys
from collections import deque
from dataclasses import dataclass
from enum import Enum
from pathlib import Path

import cv2
import mediapipe as mp

MODEL_NAME = "gesture_recognizer.task"
MODEL = (Path(sys._MEIPASS) / "models" if getattr(sys, "frozen", False)
         else Path(__file__).resolve().parents[3] / "web/public/models") / MODEL_NAME


class GestureType(Enum):
    OPEN_PALM = "open_palm"
    CLOSED_FIST = "closed_fist"
    THUMB_UP = "thumb_up"
    THUMB_DOWN = "thumb_down"
    VICTORY = "victory"
    SWIPE_RIGHT = "swipe_right"
    SWIPE_LEFT = "swipe_left"
    NONE = "none"


@dataclass
class GestureResult:
    gesture: GestureType
    confidence: float | None = None
    landmarks: list | None = None


class GestureGate:
    """Only emit stable poses once. Require release or a different pose."""

    def __init__(self, cooldown=0.3):
        self.cooldown = cooldown
        self.candidate = self.held = GestureType.NONE
        self.since = self.frames = 0
        self.last = float("-inf")

    def accept(self, gesture, now):
        if gesture != self.candidate:
            self.candidate, self.since, self.frames = gesture, now, 0
        self.frames += 1
        if gesture == GestureType.NONE:
            if now - self.since >= 0.15:
                self.held = GestureType.NONE
            return False
        if gesture not in (GestureType.SWIPE_LEFT, GestureType.SWIPE_RIGHT):
            if self.frames < 3 or now - self.since < 0.18:
                return False
        if gesture == self.held or now - self.last < self.cooldown:
            return False
        self.held, self.last = gesture, now
        return True


class GestureDetector:
    def __init__(self, confidence=0.55):
        self.recognizer = None
        self.confidence = confidence
        self.history = deque()
        self.swipe_until = 0
        self.last_ms = -1

    def initialize(self):
        vision = mp.tasks.vision
        options = vision.GestureRecognizerOptions(
            base_options=mp.tasks.BaseOptions(model_asset_buffer=MODEL.read_bytes()),
            running_mode=vision.RunningMode.VIDEO,
            num_hands=1,
            min_hand_detection_confidence=self.confidence,
            min_hand_presence_confidence=self.confidence,
        )
        self.recognizer = vision.GestureRecognizer.create_from_options(options)

    def motion(self, points, now):
        # Discard the tail of the previous swipe before starting fresh history.
        if now < self.swipe_until:
            return GestureType.NONE
        wrist = points[0]
        while self.history and now - self.history[0][0] > 0.35:
            self.history.popleft()
        self.history.append((now, wrist.x, wrist.y))
        _, x, y = self.history[0]
        dx = x - wrist.x  # Mirror horizontal motion for a front-facing camera.
        if abs(dx) >= 0.15 and abs(dx) > 1.5 * abs(wrist.y - y):
            self.history.clear()
            self.swipe_until = now + 0.45
            return GestureType.SWIPE_RIGHT if dx > 0 else GestureType.SWIPE_LEFT

        return None

    def detect(self, frame, current_time):
        if self.recognizer is None:
            self.initialize()
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        timestamp = max(self.last_ms + 1, int(current_time * 1000))
        if timestamp - self.last_ms > 500:
            self.reset_motion()
        self.last_ms = timestamp
        result = self.recognizer.recognize_for_video(image, timestamp)
        if not result.hand_landmarks:
            self.reset_motion()
            return GestureResult(GestureType.NONE)
        points = result.hand_landmarks[0]
        pose = GestureType.NONE
        score = None
        if result.gestures and result.gestures[0]:
            top = result.gestures[0][0]
            if top.score >= self.confidence:
                pose = GestureType.__members__.get(top.category_name.upper(), GestureType.NONE)
                if pose != GestureType.NONE:
                    score = top.score
        motion = self.motion(points, current_time)
        if motion is not None:
            return GestureResult(motion, None, points)
        return GestureResult(pose, score, points)

    def reset_motion(self):
        self.history.clear()
        self.swipe_until = 0

    def close(self):
        if self.recognizer is not None:
            self.recognizer.close()
            self.recognizer = None
        self.reset_motion()
