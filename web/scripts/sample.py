"""Recreate the original, silent WebM with numpy, opencv and imageio-ffmpeg."""
from math import sin, pi
from pathlib import Path
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np

width, height, fps, duration = 960, 540, 24, 30
output = Path(__file__).resolve().parents[1] / 'public' / 'sample.webm'
encoder = subprocess.Popen([
    imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-f', 'rawvideo',
    '-pix_fmt', 'rgb24', '-s', f'{width}x{height}', '-r', str(fps), '-i', '-',
    '-an', '-c:v', 'libvpx-vp9', '-threads', '4', '-row-mt', '1', '-cpu-used', '5',
    '-crf', '31', '-b:v', '0', '-pix_fmt', 'yuv420p', str(output),
], stdin=subprocess.PIPE)
y, x = np.mgrid[:height, :width]
sky = np.stack([np.interp(y, [0, 210, 350, 540], channel)
                for channel in zip((26, 29, 83), (190, 98, 155),
                                   (255, 163, 98), (45, 38, 89))], axis=2)
rng = np.random.default_rng(12)
for sx, sy in rng.integers([0, 0], [width, 205], (100, 2)):
    sky[sy, sx] = (255, 222, 210)
sky = sky.astype('uint8')
xs = np.arange(width)
for frame in range(fps * duration):
    t = frame / fps
    angle = 2 * pi * t / duration
    img = sky.copy()
    sun = (int(650 + 90 * sin(angle)), int(223 - 47 * sin(angle)))
    cv2.circle(img, sun, 74, (255, 221, 157), -1, cv2.LINE_AA)
    for i, color in enumerate([(153, 73, 132), (98, 57, 117), (51, 43, 91), (23, 27, 60)]):
        p = xs * pi / 480 + i + (i + 1) * angle
        ridges = 302 + 49 * i + 36 * np.sin(p) + 16 * np.cos(3*p) + 7 * np.sin(8*p)
        poly = np.vstack((np.column_stack((xs, ridges)), [width, height], [0, height]))
        cv2.fillPoly(img, [poly.astype('int32')], color, cv2.LINE_AA)
    for i in range(5):
        bx = int((40*t + i*32) % 1200) - 150
        by = int(150 + 20*sin(angle*2+i/2) + i*7)
        for side in (-1, 1):
            cv2.line(img, (bx, by), (bx+side*9, by+int(5*sin(5*t+i))-3), (32, 30, 66), 2, cv2.LINE_AA)
    cv2.putText(img, 'GESTUREFLOW    /    DUSK', (42, 58), cv2.FONT_HERSHEY_SIMPLEX,
                0.58, (255, 244, 230), 1, cv2.LINE_AA)
    encoder.stdin.write(img.tobytes())
encoder.stdin.close()
if encoder.wait():
    raise RuntimeError('Encoding failed')
