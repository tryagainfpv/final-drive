#!/usr/bin/env python3
"""dogsounds.py SRC: the voice of the robot dog, written to assets/snd/dog.mp3. A synthesizer (bass that growls, a servo, data bursts) mixed with free recordings:
servos and metal from OpenGameArt and Kenney, computers, force fields and lasers from Kenney's Sci-Fi Sounds. Uses the same cutting and levelling as sounds.py."""
import sys, os
HERE9 = os.path.dirname(os.path.abspath(__file__)); src = open(HERE9 + '/sounds.py').read(); exec(compile(src[:src.index("if __name__ == '__main__':")].replace('__file__', repr(HERE9 + '/sounds.py')), 'sounds.py', 'exec'))
SF = ROOT + '/src10/kenney-sci-fi-sounds-for-godot/'; SF = os.path.dirname(glob.glob(SF + '**/computer_noise_000.ogg', recursive=True)[0]) + '/'; rng = np.random.default_rng(9)
T = lambda d: np.arange(int(d * SR)) / SR
def ramp(d, *p): # a line through points (share of the time, value)
    t = np.linspace(0, 1, int(d * SR)); return np.interp(t, [a for a, _ in p], [b for _, b in p])
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
def saw(f, top=9000): # a saw that never goes higher than it may
    p = ph(f); y = np.zeros(len(f)); n = int(min(90, top / f.min()))
    for h in range(1, n + 1): y += np.sin(h * p) / h * np.clip((top - h * f) / 1500, 0, 1)
    return y * .6
def svf(x, fc, q=1.2, out='lp'): # a filter that can be turned while it plays
    lo = bp = 0.; y = np.empty(len(x)); g = 2 * np.sin(np.pi * np.minimum(fc, SR / 6.5) / SR); d = 1 / np.broadcast_to(q, len(x))
    for i in range(len(x)): lo += g[i] * bp; h = x[i] - lo - d[i] * bp; bp += g[i] * h; y[i] = lo if out == 'lp' else bp
    return y
def vowel(x, a, b, u): # from one vowel to another: that is what makes a bass talk
    V = {'o': (420, 800), 'a': (760, 1250), 'i': (300, 2250), 'u': (310, 680), 'e': (480, 1850)}; y = 0
    for k, v in ((0, 1.), (1, .7)): y = y + svf(x, V[a][k] + (V[b][k] - V[a][k]) * u, 5.5, 'bp') * v
    return y
fade = lambda x, a=.008, b=.06: x * np.minimum(1, np.arange(len(x)) / SR / a) * np.minimum(1, (len(x) - np.arange(len(x))) / SR / b)
def crush(x, bits=5, hold=5): y = np.repeat(x[::hold], hold)[:len(x)]; y = np.pad(y, (0, len(x) - len(y))); k = 2 ** bits; return np.round(y / (np.abs(y).max() + 1e-9) * k) / k
def reese(f, det=(.0, .011, -.013, .021)): return sum(saw(f * (1 + d)) for d in det) / len(det)
def growl(d, f, rate, a='o', b='a', drive=3.2, dirt=.5):
    """the bass: four saws that beat against each other, a mouth that opens and closes, and a sine an octave down that you feel more than hear"""
    lf = .5 - .5 * np.cos(ph(rate)); x = reese(f); x = np.tanh(x * drive); m = vowel(x, a, b, lf); fm = np.sin(ph(f * 4) + (2 + 3 * lf) * np.sin(ph(f))) * lf; sub = np.sin(ph(f * (.5 if f.mean() > 75 else 1)))
    bite = hp(svf(np.tanh(x * 6 + fm * 1.5), 500 + 2900 * lf, 2.2).astype(np.float32), 420) # the part that small speakers can play
    y = unit(m) * 1. + fm * dirt * .4 + unit(bite) * (.45 + .35 * dirt) + unit(svf(x, 120 + 500 * lf, 1.1)) * .22; return hp(np.tanh(unit(y) * 2.1).astype(np.float32), 90) * .8 + sub * .26 * (.55 + .45 * lf)
def servo(d, f0, f1, k=1.): # a small motor winding up and down, with the teeth of its gears
    f = ramp(d, (0, f0), (.35, f1), (.7, f1 * .94), (1, f0 * .8)); p = ph(f); n = np.cumsum(rng.normal(size=len(f))) * .01; y = np.sin(p + .8 * np.sin(p * 2.01)) + .5 * np.sin(3 * p + n) + .3 * np.sin(7.02 * p); y = y * (1 + .35 * np.sin(ph(f * .125))); return fade(hp(y.astype(np.float32), 260), .012, d * .45) * k
def thump(d, f0, f1, c=.03): t = T(d); return fade(np.sin(ph(f1 + (f0 - f1) * np.exp(-t / c))) * np.exp(-t / (d * .32)), .0015, .02)
def dog():
    A = 'dog'; rs = hp(load(O + '-11/quick-drill-fix/roboticsqueeze.flac'), 120); R = lambda k, d, a=0.: fade(pitch(rs, k)[int(a * SR):int((a + d) * SR)], .01, d * .5); im = lambda n, i, k, m=.25: S(KI + f'{n}_00{i}.ogg', h=90, k=k, most=m); sf = lambda n, k=1., h=60, m=2., l=None: S(SF + n + '.ogg', h=h, k=k, most=m, l=l); ch = [S(LV + f'/BB_Retail Therapy Sample Pack/Alien Chittering {i}.wav', h=90, k=.52, most=1.3) for i in (1, 2, 3)]
    # walking: steel on the ground with weight under it, then the motor that lifts the leg again
    add(A, 'd_step', -38, [mix((thump(.13, 120, 46), 0, .5), (im('impactMetal_light', i % 5, .62 + .03 * (i % 3)), 0, .6), (im('impactPlate_light' if i % 2 else 'impactGeneric_light', i % 5, .8, .16), 0, .35), (servo(.15 + .02 * (i % 3), 210 + 23 * (i % 4), 430 + 47 * (i % 3)), .035, .26), (R(.74 + .06 * (i % 4), .15, .05 * i), .03, .26)) for i in range(8)])
    add(A, 'd_run', -34, [mix((thump(.16, 150, 42), 0, .7), (im('impactMetal_medium', i % 5, .7 + .04 * (i % 2)), 0, .6), (im('impactPlate_medium', i % 4, .72, .22), 0, .5), (np.tanh(servo(.11, 300 + 30 * (i % 3), 720 + 60 * (i % 2)) * 2), .02, .22), (R(1. + .07 * (i % 3), .1, .06 * i), .02, .3)) for i in range(6)])
    # looking around: the head turns on a slow motor, and something low comes and goes under it
    L = []
    for i, (f, v) in enumerate(((49, 'u'), (55, 'o'), (43.6, 'u'))): d = 1.7; x = growl(d, np.full(int(d * SR), float(f)) * ramp(d, (0, .97), (.5, 1.03), (1, .96)), np.full(int(d * SR), 1.15), v, 'o', 2., .2) * np.sin(np.pi * T(d) / d) ** 1.4; L.append(mix((x, 0, .9), (fade(pitch(rs, .46)[int(.1 * i * SR):int((.1 * i + .8) * SR)], .1, .3), .25, .16), (fade(np.sin(ph(np.full(int(.05 * SR), 1180. - 90 * i))), .003, .03), .2, .1), (fade(np.sin(ph(np.full(int(.05 * SR), 1180. - 90 * i))), .003, .03), 1.25, .07)))
    add(A, 'd_scan', -41, L)
    # it has heard something: the growl rises and wobbles faster
    L = []
    for i, (f0, f1, a, b) in enumerate(((41, 62, 'o', 'a'), (46, 69, 'u', 'e'), (38, 58, 'o', 'i'))): d = 1.25; x = growl(d, ramp(d, (0, f0), (.65, f1), (1, f1 * .93)), ramp(d, (0, 2.6), (.7, 9.5), (1, 11)), a, b, 4., .8) * ramp(d, (0, .15), (.18, .8), (.7, 1), (1, 0)); L.append(mix((x, 0, 1), (sf(f'force_field_00{i}', .5, 90, d), .1, .2), (crush(sf(f'computer_noise_00{i}', .55, 150, .5), 4, 6), .05, .14)))
    add(A, 'd_seek', -31, L)
    # on your trail: short growls
    L = []
    for i, (f, r, a, b) in enumerate(((52, 7, 'o', 'a'), (44, 5.5, 'a', 'u'), (58, 10, 'u', 'e'), (48, 8, 'e', 'o'), (39, 6, 'o', 'i'))): d = .5 + .07 * (i % 3); L.append(mix((growl(d, ramp(d, (0, f * .9), (.3, f * 1.1), (1, f * .8)), np.full(int(d * SR), float(r)), a, b, 4.4, .9) * ramp(d, (0, .1), (.1, 1), (.6, .8), (1, 0)), 0, 1), (pitch(ch[i % 3], .8)[:int(d * SR)] * ramp(min(d, len(pitch(ch[i % 3], .8)) / SR), (0, 1), (1, 0))[:len(pitch(ch[i % 3], .8)[:int(d * SR)])], .03, .2)))
    add(A, 'd_prowl', -34, L)
    # it has you: a brass stab with a scream of metal on top
    L = []
    for i, f in enumerate((55., 51.9)):
        d = 1.15; n = int(d * SR); x = sum(reese(np.full(n, f * k)) * v for k, v in ((1, 1), (1.5, .55), (2, .6), (2.12, .25), (4, .22))); cut = ramp(d, (0, 300), (.06, 5200), (.35, 2300), (1, 380)); x = np.tanh(svf(np.tanh(unit(x) * 3.2), cut, 1.6) * 2.4) * ramp(d, (0, 0), (.012, 1), (.45, .75), (1, 0)); al = np.sign(np.sin(ph(np.full(int(.07 * SR), 2350.)))) * .5
        L.append(mix((x, 0, 1), (thump(.5, 160, 36, .05), 0, .5), (sf(f'laser_large_00{i}', .42, 60, .8), 0, .32), (fade(al, .002, .01), 0, .2), (fade(al, .002, .01), .1, .2), (crush(pitch(ch[i], 1.5)[:int(.5 * SR)], 5, 3) * np.exp(-T(.5)[:len(pitch(ch[i], 1.5)[:int(.5 * SR)])] / .2), .02, .16)))
    add(A, 'd_locked', -25, L)
    # lost you: everything sinks back
    add(A, 'd_lost', -34, [mix((growl(.8, ramp(.8, (0, 98 * k), (.25, 70 * k), (1, 36 * k)), ramp(.8, (0, 11), (1, 2.5)), 'a', 'u', 3.5, .7) * ramp(.8, (0, .9), (.5, .7), (1, 0)), 0, 1), (crush(sf(f'computer_noise_00{i}', .7, 150, .45), 4, 5) * ramp(1, (0, 1), (1, .2))[:len(sf(f'computer_noise_00{i}', .7, 150, .45))], .1, .16)) for i, k in ((2, 1.), (3, .88))])
    # talking to itself: data, chatter, a question, a grunt
    L = []
    for i in range(4): x = sf(f'computer_noise_00{i}', .48 + .05 * i, 120, .9); y = x * np.sin(ph(np.full(len(x), 73. + 19 * i))); L.append(mix((crush(lp(y.astype(np.float32), 2600), 5, 4), 0, .8), (fade(np.sin(ph(np.full(len(x), 49. + 6 * i))) * (np.sin(ph(np.full(len(x), 6.5 + i))) > -.2), .03, .1), 0, .5)))
    for i in range(3): x = ch[i][:int(.85 * SR)]; L.append(mix((crush(fade(np.tanh(unit(lp(x, 2200)) * 3).astype(np.float32), .01, .2), 5, 4), 0, .7), (fade(growl(len(x) / SR, np.full(len(x), 46. + 5 * i), np.full(len(x), 13. - 2 * i), 'o', 'e', 3, .6), .02, .2), 0, .42)))
    for i, (a, b) in enumerate((('u', 'i'), ('o', 'e'))): d = .55; L.append(growl(d, ramp(d, (0, 72 - 12 * i), (.4, 66 - 12 * i), (1, 118 - 30 * i)), np.full(int(d * SR), 3.6), a, b, 3.5, .8) * ramp(d, (0, 0), (.08, 1), (.75, .9), (1, 0)))
    for i in range(2): n = 11; q = np.concatenate([np.full(int(.035 * SR), 65.4 * 2 ** (rng.integers(0, 22) / 12)) for _ in range(n)]); L.append(crush(fade(np.tanh(svf(np.sign(np.sin(ph(q))) * .6, np.full(len(q), 900. + 300 * i), 3.) * 2), .004, .05), 5, 4))
    add(A, 'd_talk', -39, L)
    # and the end of it: the voice runs down and stops
    pd = O + '-8/electricity-game-sound-pack/powerdown.wav'; add(A, 'd_die', -28, [mix((growl(1.7, ramp(1.7, (0, 110 * k), (.2, 88 * k), (.6, 40 * k), (1, 17 * k)), ramp(1.7, (0, 15), (.5, 6), (1, 1.6)), 'a', 'o', 4, 1.) * ramp(1.7, (0, 1), (.5, .85), (1, 0)), 0, 1), (S(pd, h=50, k=k * .8, most=1.9), 0, .4), (crush(sf('computer_noise_001', .5 * k, 150, .8), 4, 6), .1, .2)) for k in (1., .86)])
if __name__ == '__main__':
    used.clear(); cache.clear(); W = {}; dog(); W['dog'] = set(used); write()
