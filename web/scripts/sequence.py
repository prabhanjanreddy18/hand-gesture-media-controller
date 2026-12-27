"""Build a virtual camera stream from public MediaPipe fixtures. No webcam access."""
from pathlib import Path
from hashlib import sha256
import cv2
import numpy as np

root = Path(__file__).resolve().parents[2] / '.verification'
hashes = {
    "victory": "84cb8853e3df614e0cb5c93a25e3e2f38ea5e4f92fd428ee7d867ed3479d5764",
    "thumb_up": "5d673c081ab13b8a1812269ff57047066f9c33c07db5f4178089e8cb3fdc0291",
    "fist": "43fa1cabf3f90d574accc9a56986e2ee48638ce59fc65af1846487f73bb2ef24",
    "left_hands": "240c082e80128ff1ca8a83ce645e2ba4d8bc30f0967b7991cf5fa375bab489e1",
}


def load(name):
    path = root / (name + '.jpg')
    if sha256(path.read_bytes()).hexdigest() != hashes[name]:
        raise ValueError('Unexpected fixture ' + name)
    return cv2.imread(str(path))


def render(image, x=0.5):
    frame = np.full((480, 640, 3), 214, dtype=np.uint8)
    if image is not None:
        size = 300
        left = round(x * (640 - size))
        frame[90:390, left:left+size] = cv2.resize(image, (size, size))
    return frame


def sequence():
    palm = load('left_hands')[:, :360]
    thumb = load('thumb_up')
    for photo in (load('fist'), thumb, cv2.rotate(thumb, cv2.ROTATE_180), load('victory'), palm):
        yield from [render(None)] * 12
        yield from [render(photo)] * 23
    for start, end in ((0, 1), (1, 0)):
        yield from [render(None)] * 12
        yield from [render(palm, start)] * 14
        for x in np.linspace(start, end, 8):
            yield render(palm, x)
        yield from [render(palm, end)] * 4
    yield from [render(None)] * 12


if __name__ == '__main__':
    with (root / 'gestures.y4m').open('wb') as stream:
        stream.write(b'YUV4MPEG2 W640 H480 F15:1 Ip A1:1 C420jpeg\n')
        for frame in sequence():
            stream.write(b'FRAME\n')
            stream.write(cv2.cvtColor(frame, cv2.COLOR_BGR2YUV_I420).tobytes())
