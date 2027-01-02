#!/usr/bin/env python3
"""credits.py SRC: writes SOUNDS.md from the list of recordings that tools/sounds.py really used"""
import json, os, re, sys, glob, collections
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = sys.argv[1] if len(sys.argv) > 1 else '/home/claude'; U = sorted(set(x for l in json.load(open(H + '/tools/sounds_used.json')).values() for x in l))
by, free, packs = collections.OrderedDict(), collections.OrderedDict(), collections.Counter(); bad = []
def cc(p):
    d = os.path.dirname(R + '/' + p)
    while d.startswith(R + '/fris0uman'):
        for c in glob.glob(d + '/credits.md'):
            for l in open(c, encoding='utf8'):
                q = [x.strip().strip('*') for x in l.split('|')]
                if len(q) > 4 and q[1].rstrip() == os.path.basename(p): return q[2], q[3].strip('* '), q[4]
        d = os.path.dirname(d)
for p in U:
    if p.startswith('fris0uman'):
        q = cc(p)
        if not q: bad.append(p); continue
        a, l, u = q; (free if 'CC0' in l or 'CC 0' in l else by if 'CC BY' in l or 'CC-BY' in l else bad.append(p) or free).setdefault((a, l), []).append((os.path.basename(p), u))
    elif 'restrained-firearms' in p: by.setdefault(('Restrained Firearms Soundpack / https://envalid.com', 'CC BY 4.0'), []).append((os.path.basename(p).replace('Restrained Freedom - ', ''), ''))
    elif 'sidekick' in p: packs['gun'] += 1
    elif 'kenney-sci-fi' in p or 'robj1925' in p: pass
    elif 'lavender' in p: packs[p.split('/')[2]] += 1
    elif 'opengameart' in p: packs['oga:' + p.split('/')[2]] += 1
    elif 'synth' not in p: bad.append(p)
if bad: raise SystemExit('no licence found: ' + ', '.join(bad))
o = ['# Where the sounds come from', '', 'Every recording in `assets/snd` was cut, cleaned, mixed and levelled for this game by `tools/sounds.py`. The gunshots are real shots mixed with a computed one. The RV engines are computed while you play.', '', '## Used under Creative Commons Attribution', '', 'These need to be named, and stay under their own licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) or [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). All of them were changed: cut, mixed and levelled.', '']
for (a, l), f in by.items():
    L = []; [L.append(u) for _, u in f if u.startswith('http') and u not in L]; o.append(f"- **{a}** ({l.replace('CC-BY', 'CC BY')}): {', '.join(sorted(set(re.sub(r'[-_ ]*[0-9]+(?=[.]|$)', '', n).rsplit('.', 1)[0].replace('_', ' ') for n, _ in f)))}" + (' — ' + ' '.join(L) if L else ''))
o += ['', '## Thunder', '', 'Every strike and every roll is a recording of a real storm, cut and levelled by `tools/thunder.py`.', '', '- [thunderstorm-raw-data.flac](https://freesound.org/people/Erdie/sounds/24524/) by Erdie, CC BY', '- [EQCloseLightningBolts20August2007.mp3](https://freesound.org/people/csengeri/sounds/39945/) by csengeri, CC BY', '- [thunder near](https://freesound.org/people/mrsorbias/sounds/574687/) by mrsorbias, CC BY 3.0', '- No conditions (CC0): [20120202 Bangkok Thunderstorm](https://freesound.org/people/kijjaz/sounds/144891/) by kijjaz, [Thunder.wav](https://freesound.org/people/chrscrwfrd18/sounds/156993/) and [Lightening.wav](https://freesound.org/people/chrscrwfrd18/sounds/156999/) by chrscrwfrd18, [20120720Thunder.wav](https://freesound.org/people/daveincamas/sounds/161519/) by daveincamas, [thunder far](https://freesound.org/people/chromakei/sounds/398287/) by chromakei, [thunderstorm](https://freesound.org/people/bruno.auzet/sounds/531041/) by bruno.auzet, and one strike from 100 CC0 SFX 2 by rubberduck', '', 'The short cuts were found through the attribution list of [ESC-50](https://github.com/karolpiczak/ESC-50) and the [CC-Sounds](https://github.com/Fris0uman/CDDA-Soundpacks) collection. All were shortened, filtered and levelled.']
o += ['', '## Free of any conditions (CC0)', '', 'Nobody has to be named here. Thank you all the same.', '', '- [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney: every gunshot', '- [Kenney](https://kenney.nl): ' + ', '.join(k.replace('kenney_', '') for k in packs if k.startswith('kenney')), '- The robot dog: [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds) by Kenney, found at [kenney-sci-fi-sounds-for-godot](https://github.com/Boyquotes/kenney-sci-fi-sounds-for-godot), and 80 CC0 creature SFX (1 and 2) and 100 CC0 SFX by rubberduck, found in the [free-sfx-library](https://github.com/Robj1925/free-sfx-library), with a computed bass. Made by `tools/dogsounds.py`', '- Sound packs by bb: ' + ', '.join(k for k in packs if k[:2].lower() == 'bb' or k.startswith('Micro'))]
for (a, l), f in free.items(): L = []; [L.append(u) for _, u in f if u.startswith('http') and u not in L]; o.append(f'- {a}: ' + ' '.join(L[:12]))
o += ['- From OpenGameArt: ' + ', '.join(f"[{k[4:].replace('-', ' ')}](https://opengameart.org/content/{k[4:]})" for k in sorted(packs) if k.startswith('oga:')), '', 'Many of the Freesound recordings were found through the [CC-Sounds](https://github.com/Fris0uman/CDDA-Soundpacks) collection.', '']
open(H + '/SOUNDS.md', 'w').write('\n'.join(o)); print('\n'.join(o)[:6000])
