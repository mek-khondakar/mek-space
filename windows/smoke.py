"""Test the distributed Windows executable with an isolated, unregistered caller."""
import json
import struct
import subprocess
from pathlib import Path

exe = Path(__file__).with_name("MEK Space Updater.exe")
msg = b'{"action":"status"}'
frame = struct.pack("<I",len(msg)) + msg
run = subprocess.run([str(exe.resolve()),"chrome-extension://"+"a"*32+"/","--parent-window=0"],
    input=frame, stdout=subprocess.PIPE, check=True, timeout=15)
length, = struct.unpack("<I",run.stdout[:4])
assert length == len(run.stdout)-4
assert json.loads(run.stdout[4:])["ok"] is False
print("Windows native host launched and rejected an unregistered origin.")
