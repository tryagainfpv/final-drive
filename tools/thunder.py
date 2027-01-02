#!/usr/bin/env python3
"""thunder.py SRC: real thunder, written to assets/thunder.mp3 and js/thundermap.js. Strikes close by, strikes a mile away, and the rolling that comes after them or from far off.
Uses the same cutting and levelling as sounds.py. Where each recording comes from stands in SOUNDS.md."""
import sys, os
HERE9 = os.path.dirname(os.path.abspath(__file__)); src = open(HERE9 + '/sounds.py').read(); exec(compile(src[:src.index("if __name__ == '__main__':")].replace('__file__', repr(HERE9 + '/sounds.py')), 'sounds.py', 'exec'))
WR = CC + '/environment/weather/'; ES = os.environ.get('ESC', '/tmp/th/karolpiczak_ESC-50/audio') + '/'; RD = ROOT + '/robj1925/free-sfx-library/sounds/lavender-cc0-sounds/100-cc0-sfx-2/'
def piece(p, a, d, out=1.2, into=.004, h=24): # from a to a + d seconds, and out again over the last stretch. The quiet before a strike is left away
    x = hp(load(p), h)[int(a * SR):int((a + d) * SR)].astype(np.float32).copy(); i, o = int(into * SR), int(out * SR); x[:i] *= np.linspace(0, 1, i); o = min(o, len(x)); x[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 1.5; return x
def tame(x, top=3.2): # one crack may stand out by this much over the loudest stretch, no more
    e = np.sqrt(N.uniform_filter1d(x.astype(np.float64) ** 2, int(.2 * SR)).max()); return (np.tanh(x / (e * top)) * e * top).astype(np.float32)
SETS = {'near': (-15, [(ES + '3-144891-B-19.wav', .86, 4.1, 2.6), (ES + '4-156993-A-19.wav', .76, 4.2, 1.6), (ES + '5-156999-A-19.wav', 1.16, 3.8, 2.2), (ES + '1-24524-C-19.wav', 1.02, 3.9, 1.8), (ES + '2-39945-C-19.wav', .02, 4.9, 2.6), (WR + 'thunder_near.ogg', .05, 9.4, 4.)]),
  'mid': (-21, [(ES + '4-161519-A-19.wav', 1.86, 3.1, 1.6), (ES + '3-144891-A-19.wav', .55, 4.1, 2.), (ES + '2-39945-A-19.wav', .84, 4.1, 2.), (RD + 'sfx100v2_thunder_01.ogg', .72, 4.4, 2.2)]),
  'roll': (-25, [(WR + 'thunder_far.ogg', 1.2, 9.2, 3.), (WR + 'thunderstorm.ogg', 15.6, 10., 4.), (WR + 'thunderstorm.ogg', 24.4, 11., 5.), (WR + 'thunder_near.ogg', 5.4, 8.2, 3.5)])}
part, t, M = [np.zeros(int(.3 * SR), np.float32)], int(.3 * SR), {}
for k, (db, L) in SETS.items():
    M[k] = []
    for p, a, d, o in L:
        x = tame(piece(p, a, d, o, .5 if k == 'roll' else .004)); r = np.sqrt(N.uniform_filter1d(x.astype(np.float64) ** 2, int(.4 * SR)).max()); pk = float(np.abs(x).max()); g = min(.89 / pk, 1e9); x = x * g; v = 10 ** (db / 20) / (r * g); M[k].append([round(t / SR, 4), round(len(x) / SR, 3), round(float(v), 4)]); part += [x, np.zeros(int(.12 * SR), np.float32)]; t += len(x) + int(.12 * SR)
x = np.concatenate(part); raw = '/tmp/thunder.wav'
import scipy.io.wavfile as wf; wf.write(raw, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); out = os.path.join(HERE, 'assets', 'thunder.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-ac', '1', '-b:a', '72k', out], check=True)
open(os.path.join(HERE, 'js', 'thundermap.js'), 'w').write('// Written by tools/thunder.py. Where each recording lies in assets/thunder.mp3: when it starts, how long it is, and how loud to play it\nexport const THUNDER = ' + json.dumps(M, separators=(',', ':')) + ';\n'); print(M, os.path.getsize(out), round(t / SR, 1))
