"""Windows transport commands and single-step system media keys."""
import asyncio

import pyautogui
from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager


async def current_session():
    manager = await GlobalSystemMediaTransportControlsSessionManager.request_async()
    session = manager.get_current_session()
    if session is None:
        raise RuntimeError("Start playback in a Windows media-session compatible player first.")
    return session


async def transport(action):
    session = await current_session()
    if action == "play":
        return await session.try_play_async()
    if action == "pause":
        return await session.try_pause_async()
    if action not in ("forward", "rewind"):
        raise ValueError("Unknown media command")
    timeline = session.get_timeline_properties()
    low = timeline.min_seek_time.total_seconds()
    high = timeline.max_seek_time.total_seconds()
    if high <= low:
        raise RuntimeError("The active player does not report a seekable timeline.")
    seconds = timeline.position.total_seconds() + (10 if action == "forward" else -10)
    target = max(low, min(high, seconds))
    # WinRT playback positions use 100 ns ticks.
    return await session.try_change_playback_position_async(round(target * 10_000_000))


class MediaController:
    def send_transport(self, action):
        if not asyncio.run(asyncio.wait_for(transport(action), timeout=3)):
            raise RuntimeError("The active player declined the playback command.")

    def toggle_play(self):
        pyautogui.press('playpause')

    def toggle_mute(self):
        pyautogui.press('volumemute')

    def increase_volume(self):
        pyautogui.press('volumeup')

    def decrease_volume(self):
        pyautogui.press('volumedown')
