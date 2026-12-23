"""Trims and levels the drum recordings and packs them into src/recordings.js.

usage: python3 tools/sounds.py <folder with the Sonic Pi samples>
The recordings are CC0. See sounds/SOURCES.md.
"""
import base64, json, os, subprocess, sys
import numpy as np

SR = 44100
# name: (file, seconds, level in dB relative to Na)
PICK = {
    'na': ('tabla_na', 0.70, 0), 'tin': ('tabla_tas3', 1.0, -1.5), 'tun': ('tabla_tun3', 1.5, -1),
    'te': ('tabla_te1', 0.17, -3), 'te2': ('tabla_te2', 0.30, -3.5),
    'ge': ('tabla_ghe3', 1.5, -6.5), 'ge2': ('tabla_ghe2', 1.5, -6.5),
    'ke': ('tabla_ke2', 0.044, -5), 'ke2': ('tabla_ke3', 0.076, -5),
}

def ff(args, data=None):
    return subprocess.run(['ffmpeg', '-v', 'error', *args], input=data, capture_output=True, check=True).stdout

def loudness(x):
    """A-weighted level of the first 150 ms."""
    n = 6615
    F = np.fft.rfft(np.pad(x[:n], (0, max(0, n - len(x)))))
    f = np.fft.rfftfreq(n, 1 / SR) + 1e-9
    A = 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2))
    return 20 * np.log10(np.sqrt((abs(F * A)**2).sum()) / n + 1e-9)

out, ref = {}, None
for name, (file, secs, level) in PICK.items():
    raw = ff(['-i', os.path.join(sys.argv[1], file + '.flac'), '-af', 'highpass=f=35', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    x = np.frombuffer(raw, np.float32).astype(float)
    x = x[max(0, np.argmax(abs(x) > 0.05 * abs(x).max()) - 40):][:int(secs * SR)]
    if name.startswith('ge'):  # a little warmth, so the bass can be heard on phone speakers
        x = np.tanh(2.2 * x / abs(x).max())
    n = len(x) // 2 if len(x) > 9000 else 400
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    l = loudness(x)
    ref = l if ref is None else ref
    x *= 10 ** ((ref + level - l) / 20)
    out[name] = x

peak = max(abs(x).max() for x in out.values())
packed = {}
for name, x in out.items():
    pcm = (x / peak * 0.95).astype('<f4').tobytes()
    mp3 = ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-f', 'mp3', '-'], pcm)
    packed[name] = base64.b64encode(mp3).decode()
    print(f'{name:4} {len(x) / SR:.2f} s  peak {abs(x).max() / peak:.2f}  {len(mp3) // 1024} KB')
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(here, 'src/recordings.js'), 'w') as f:
    f.write('// Made by tools/sounds.py from CC0 recordings. See sounds/SOURCES.md.\nconst RECORDINGS = ' + json.dumps(packed, indent=0) + ';\n')
