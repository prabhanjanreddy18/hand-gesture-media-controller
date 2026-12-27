# Build from desktop/ with pyinstaller gestureflow.spec
from PyInstaller.utils.hooks import collect_data_files

a = Analysis(
    ['main.py'],
    pathex=['.'],
    datas=collect_data_files('mediapipe') + [
        ('../web/public/models/gesture_recognizer.task', 'models'),
    ],
)
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name='GestureFlow', console=False)
coll = COLLECT(exe, a.binaries, a.datas, name='GestureFlow')
