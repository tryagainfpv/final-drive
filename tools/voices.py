#!/usr/bin/env python3
"""voices.py FOLDER: take recordings named after the blocks of js/lines.js (rusty-quiet.mp3, dot.wav, ...), cut every one into its lines at the pauses,
bring them to one loudness, and write assets/voice/<block>.mp3 plus js/clips.js. A folder named after a block, with one file per line (01.mp3, 02.mp3, ...), works too.
Blocks that are not in FOLDER keep what they have. Says for every block whether the number and the length of the lines make sense."""
import sys, os, re, json, subprocess, glob, tempfile
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'assets/voice'); SR = 44100; os.makedirs(OUT, exist_ok=True)
S = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{SCRIPT, linesOf}} from '{ROOT}/js/lines.js'; console.log(JSON.stringify(Object.fromEntries(Object.keys(SCRIPT).map(f => [f, linesOf(f).map(l => l.t)]))))"]))
def read(p): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), np.float32).copy()
H = SR // 100
def level(x): n = len(x) // H; e = np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1) + 1e-12); return np.convolve(e, np.ones(3) / 3, 'same')
def weight(t): return sum(1 for c in re.sub(r'[^a-zA-Z]', '', t)) + 4 + 3 * len(re.findall(r'[.!?,]', t)) # roughly how long it takes to say
def cut(x, lines):
    """the pauses between lines are the long ones, but somebody may take a breath inside a line. So: of all ways to choose the pauses, take the one where the lengths fit the words best and the pauses are the longest"""
    e = level(x); floor = np.percentile(e, 8); top = np.percentile(e, 97); on = e > max(floor * 2.2, top * .028); runs = []; i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            if j - i >= 4: runs.append([i, j])
            i = j
        else: i += 1
    seg = []
    for r in runs: # closer than .16 s belongs together in any case
        if seg and r[0] - seg[-1][1] < 16: seg[-1][1] = r[1]
        else: seg.append(list(r))
    n, m = len(lines), len(seg)
    if m < n: return None, f'only {m} pieces of speech for {n} lines'
    far = sorted(range(m - 1), key=lambda k: seg[k][1] - seg[k + 1][0]); wide = [seg[k + 1][0] - seg[k][1] for k in far] # pauses, longest first. If the longest ones stand apart from all others, they are the ones between the lines
    if 1 < n <= m and wide[n - 2] > 110 and (m == n or wide[n - 2] > 1.25 * wide[n - 1]): at = sorted(far[:n - 1]); a = [0] + [k + 1 for k in at]; b = at + [m - 1]; return [(seg[p][0], seg[q][1]) for p, q in zip(a, b)], []
    w = np.array([weight(t) for t in lines], float); rate = sum(s[1] - s[0] for s in seg) / w.sum(); gap = [seg[k + 1][0] - seg[k][1] for k in range(m - 1)]; G = sorted(gap)[-(n - 1):] if n > 1 else [0]; ref = np.median(G) if n > 1 else 1; INF = 1e18
    best = [[INF] * (m + 1) for _ in range(n + 1)]; back = [[0] * (m + 1) for _ in range(n + 1)]; best[0][0] = 0
    for a in range(1, n + 1):
        for b in range(a, m - (n - a) + 1):
            for c in range(max(a - 1, b - 12), b):
                if best[a - 1][c] >= INF: continue
                inner = sum((min(gap[k], ref * 1.5) / ref) ** 2 for k in range(c, b - 1)) * 2.2; speech = sum(seg[k][1] - seg[k][0] for k in range(c, b)); want = w[a - 1] * rate; fit = np.log(max(speech, 1) / want) ** 2 * 1.3; v = best[a - 1][c] + inner + fit
                if v < best[a][b]: best[a][b] = v; back[a][b] = c
    b = m; out = []
    for a in range(n, 0, -1): c = back[a][b]; out.append((seg[c][0], seg[b - 1][1])); b = c
    out.reverse(); odd = [k for k, (p, q) in enumerate(out) if not .45 < (q - p) / (w[k] * rate) < 2.3]
    return out, [f'{k + 1}. "{lines[k]}" {(out[k][1] - out[k][0]) / 100:.1f} s' for k in odd]
def tight(x, most): # nobody waits this long in the middle of a line: takes the middle out of every longer pause
    e = level(x); on = e > max(np.percentile(e, 8) * 2.2, np.percentile(e, 97) * .028); out = []; i = 0; keep = int(most * 50)
    while i < len(on):
        j = i
        while j < len(on) and on[j] == on[i]: j += 1
        y = x[i * H:j * H if j < len(on) else len(x)]
        if not on[i] and j - i > most * 100 and i and j < len(on): a, b = y[:keep * H].copy(), y[-keep * H:].copy(); f = H; a[-f:] *= np.linspace(1, 0, f); b[:f] *= np.linspace(0, 1, f); y = np.concatenate([a, b])
        out.append(y); i = j
    return np.concatenate(out)
def loud(x): # how loud the speech in it is, leaving out the gaps
    e = level(x); return np.sqrt((e[e > e.max() * .12] ** 2).mean())
def mp3(x):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
def main(src):
    p = os.path.join(ROOT, 'js/clips.js'); m = re.search(r'CLIPS = (\{.*\});', open(p).read(), re.S) if os.path.exists(p) else None; C = json.loads(m.group(1)) if m else {}; found = {}
    for q in sorted(glob.glob(os.path.join(src, '**/*'), recursive=True)):
        k = re.sub(r'[\s_]+', '-', os.path.splitext(os.path.basename(q))[0].lower()); ext = q.lower().rsplit('.', 1)[-1]
        if k in S and (os.path.isdir(q) or ext in ('mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'opus', 'webm')): found[k] = q
    for k, q in found.items():
        L = S[k]; say = []
        if os.path.isdir(q):
            fs = sorted([f for f in os.listdir(q) if re.search(r'\.(mp3|wav|m4a|ogg|flac|aac)$', f.lower())], key=lambda f: [int(d) for d in re.findall(r'\d+', f)] or [0])
            if len(fs) != len(L): print(f'{k}: {len(fs)} files for {len(L)} lines. Left out'); continue
            parts = []
            for f in fs:
                x = read(os.path.join(q, f)); e = level(x); on = np.where(e > max(np.percentile(e, 8) * 2.2, np.percentile(e, 97) * .028))[0]; parts.append(x[max(0, on[0] - 4) * H:(on[-1] + 9) * H] if len(on) else x)
        else:
            x = read(q); c, say = cut(x, L)
            if c is None: print(f'{k}: {say}. Left out'); continue
            parts = [x[max(0, a - 4) * H:min(len(x), (b + 9) * H)].copy() for a, b in c]
        parts = [tight(x, .45 if k.endswith('loud') else .7) for x in parts]
        med = np.median([loud(x) for x in parts]); data = b''; l = []; peak = 0
        for x in parts:
            r = loud(x); g = .15 / med * (med / r) ** .55; x = x * g; x = np.tanh(x * .9) / .9 if abs(x).max() > .9 else x; f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); f = int(.05 * SR); x[-f:] *= np.linspace(1, 0, f); b = mp3(x); l.append([len(data), len(b), round(len(x) / SR, 2)]); data += b
        open(os.path.join(OUT, k + '.mp3'), 'wb').write(data); C[k] = l; print(f'{k}: {len(l)} lines, {sum(a[2] for a in l):.0f} s, {len(data) // 1024} KB' + ('. LOOK AT: ' + '; '.join(say) if say else ''))
    open(p, 'w').write('// Written by tools/voices.py. For every recorded file: where each line starts in it, how many bytes it has and how long it takes\nexport const CLIPS = ' + json.dumps(C, separators=(',', ':')) + ';\n'); miss = [k for k in S if k not in C]; print('missing:', ', '.join(miss) or 'nothing')
main(sys.argv[1])
