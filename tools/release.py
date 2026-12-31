#!/usr/bin/env python3
"""release.py TARGET: copy the game to TARGET and stamp every file it loads with this release, so no browser can mix old files with new ones."""
import sys, os, shutil, hashlib, re, json
src = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); dst = sys.argv[1]; skip = {'dev.html'}; files = []
for d, _, fs in os.walk(src):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), src)
        if p not in skip and '/.' not in '/' + p and not p.endswith('.bak'): files.append(p)
h = hashlib.sha1()
for p in sorted(files):
    if p.startswith(('js/', 'assets/', 'vendor/')) or p in ('index.html', 'style.css'): h.update(open(os.path.join(src, p), 'rb').read())
v = h.hexdigest()[:8]; changed = []
for p in files:
    a = open(os.path.join(src, p), 'rb').read()
    if p == 'index.html':
        t = a.decode(); m = {'./' + q: './' + q + '?v=' + v for q in sorted(files) if q.endswith('.js') and q.startswith(('js/', 'vendor/three'))}
        t = t.replace('href="style.css"', f'href="style.css?v={v}"').replace('<script type="module" src="js/main.js">', '<script type="importmap">' + json.dumps({'imports': m}) + f'</script>\n<script type="module" src="js/main.js?v={v}">'); a = t.encode()
    q = os.path.join(dst, p); old = open(q, 'rb').read() if os.path.exists(q) else None
    if old != a: os.makedirs(os.path.dirname(q), exist_ok=True); open(q, 'wb').write(a); changed.append(p)
print('version', v); print('\n'.join(sorted(changed)))
