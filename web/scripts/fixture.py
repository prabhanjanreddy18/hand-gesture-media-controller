"""Verify the public MediaPipe test image and make a looping virtual camera input."""
from hashlib import sha256
from pathlib import Path
import subprocess

import imageio_ffmpeg

directory = Path(__file__).resolve().parents[2] / ".verification"
image = directory / "victory.jpg"
if sha256(image.read_bytes()).hexdigest() != "84cb8853e3df614e0cb5c93a25e3e2f38ea5e4f92fd428ee7d867ed3479d5764":
    raise ValueError("Unexpected fixture checksum")
subprocess.run([
    imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-loop", "1", "-i", str(image),
    "-vf", "scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2,setsar=1",
    "-r", "15", "-frames:v", "15", "-pix_fmt", "yuv420p", str(directory / "victory.y4m"),
], check=True)
