#!/usr/bin/env python3
"""dogsounds.py SRC: the voice of the robot dog, written to assets/snd/dog.mp3. Small clicks and motors, animal grunts heard through a steel throat, and a synthesizer
bass that growls. Recordings: OpenGameArt, Kenney, and the sound packs of the free-sfx-library. Uses the same cutting and levelling as sounds.py."""
import sys, os
HERE9 = os.path.dirname(os.path.abspath(__file__)); src = open(HERE9 + '/sounds.py').read(); exec(compile(src[:src.index("if __name__ == '__main__':")].replace('__file__', repr(HERE9 + '/sounds.py')), 'sounds.py', 'exec'))
SF = ROOT + '/src10/kenney-sci-fi-sounds-for-godot/'; SF = os.path.dirname(glob.glob(SF + '**/computer_noise_000.ogg', recursive=True)[0]) + '/'; rng = np.random.default_rng(9)
LC = ROOT + '/robj1925/free-sfx-library/sounds/lavender-cc0-sounds/'; from scipy.signal import lfilter
# One measure for everything the dog does. The ear hears little of a deep bass, so levelling by ear alone makes growls far too strong: whatever is louder counts, what the ear hears or the plain power of it less 7 dB
ear9 = loud
def loud(x, w=.06):
    y = np.pad(x, (int(.05 * SR), int(.1 * SR))).astype(np.float64); y = Sg.sosfilt(Sg.butter(2, 35 / (SR / 2), 'high', output='sos'), y); return max(ear9(x, w), 10 * np.log10(N.uniform_filter1d(y * y, int(.12 * SR)).max() + 1e-12) - 7)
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
def robot(x, f=70, comb=.72, ring=.55, drive=2.): # something alive, heard through a steel throat: it beats against a tone and rings in a pipe
    x = unit(np.asarray(x, np.float32)); z = x * (1 - ring) + x * np.sin(ph(np.full(len(x), float(f)))) * ring; d = int(SR / (f * 2.01)); a = np.zeros(d + 1); a[0] = 1; a[d] = -comb
    return fade(np.tanh(unit(lfilter([1.], a, np.pad(z, (0, int(.12 * SR))))) * drive).astype(np.float32), .004, .1)
def dog():
    A = 'dog'; sf = lambda n, k=1., h=60, m=2., l=None: S(SF + n + '.ogg', h=h, k=k, most=m, l=l); ch = [S(LV + f'/BB_Retail Therapy Sample Pack/Alien Chittering {i}.wav', h=90, k=.52, most=1.3) for i in (1, 2, 3)]
    # walking: small hard clicks on the ground. On most of them a little motor turns, so quiet that you notice it only up close
    mo = hp(load(LC + '100-CC0-SFX/machine_01.ogg'), 500); rs = hp(load(O + '-11/quick-drill-fix/roboticsqueeze.flac'), 500)
    def motor(i, d, k): # two real motors by turns, each time a little higher or lower, winding up and down
        x, a = (mo, .05 * (i % 6)) if i % 2 else (rs, .06 * (i % 5)); n = int(d * SR); g = k * ramp(d, (0, .84), (.4, 1.06), (1, .9)); q = np.cumsum(g) + a * SR; y = np.interp(q % (len(x) - 1), np.arange(len(x)), x); return lp(hp(fade(y, d * .4, d * .5).astype(np.float32), 450), 3400)
    def step(i, run): L = [(fade(S(SM + f'Click Button {1 + i % 4}.wav', h=200, k=.8 + .04 * (i % 3), most=.05), .001, .03), 0, .5), (fade(S(KI + f'footstep_concrete_00{i % 5}.ogg', h=120, k=1.7 - .06 * (i % 3), most=.07), .001, .042), 0, .7)]; return mix(*L, *([] if i % 4 == 3 else [(motor(i, (.1 if run else .17) + .015 * (i % 3), (.8 if run else .62) + .05 * (i % 4)), .025, .15 if run else .17)]))
    add(A, 'd_step', -43.5, [step(i, 0) for i in range(12)]); add(A, 'd_run', -40, [step(i, 1) for i in range(12)])
    # the beep of its laser. The game plays it faster and higher the closer it is to having you
    n = np.full(int(.045 * SR), 740.); add(A, 'd_beep', -35, [fade(np.sin(ph(n)) + .15 * np.sin(ph(3 * n)), .004, .02)])
    # on patrol it grunts to itself now and then
    gr = lambda p, k: S(LC + p + '.ogg', h=50, k=k); C1, C2 = '80-CC0-creature-SFX/', '80-CC0-creature-sfx-2/'
    add(A, 'd_talk', -32.5, [robot(gr(C1 + 'grunt_02', .85), 62, .6, .5, 1.6), robot(gr(C2 + 'grunt_07', .8), 48, .6, .5, 1.6), robot(gr(C2 + 'grunt_08', .72), 55, .66, .6, 1.6), robot(gr(C1 + 'grunt_02', .7), 52, .64, .5, 1.6), robot(gr(C2 + 'grunt_07', .68), 58, .62, .55, 1.6), robot(gr(C2 + 'grunt_06', .8), 50, .6, .5, 1.6)])
    # it has heard something: the growl rises and wobbles faster
    L = []
    for i, (f0, f1, a, b) in enumerate(((41, 62, 'o', 'a'), (46, 69, 'u', 'e'), (38, 58, 'o', 'i'))): d = 1.25; x = growl(d, ramp(d, (0, f0), (.65, f1), (1, f1 * .93)), ramp(d, (0, 2.6), (.7, 9.5), (1, 11)), a, b, 4., .8) * ramp(d, (0, .15), (.18, .8), (.7, 1), (1, 0)); L.append(mix((x, 0, 1), (sf(f'force_field_00{i}', .5, 90, d), .1, .2), (crush(sf(f'computer_noise_00{i}', .55, 150, .5), 4, 6), .05, .14)))
    add(A, 'd_seek', -27.5, L)
    # on your trail: short growls
    L = []
    for i, (f, r, a, b) in enumerate(((52, 7, 'o', 'a'), (44, 5.5, 'a', 'u'), (58, 10, 'u', 'e'), (48, 8, 'e', 'o'), (39, 6, 'o', 'i'))): d = .5 + .07 * (i % 3); L.append(mix((growl(d, ramp(d, (0, f * .9), (.3, f * 1.1), (1, f * .8)), np.full(int(d * SR), float(r)), a, b, 4.4, .9) * ramp(d, (0, .1), (.1, 1), (.6, .8), (1, 0)), 0, 1), (pitch(ch[i % 3], .8)[:int(d * SR)] * ramp(min(d, len(pitch(ch[i % 3], .8)) / SR), (0, 1), (1, 0))[:len(pitch(ch[i % 3], .8)[:int(d * SR)])], .03, .2)))
    add(A, 'd_prowl', -28.5, L)
    # it has you: steel tears, with a low laser under it
    add(A, 'd_locked', -26.5, [mix((S(LC + '100-CC0-SFX/metal_12.ogg', h=90, k=k), 0, 1), (sf('laser_large_002', .45 * k / .7, 60, .9), 0, .5)) for k in (.7, .66, .74)])
    # lost you: everything sinks back
    add(A, 'd_lost', -30.5, [mix((growl(.8, ramp(.8, (0, 98 * k), (.25, 70 * k), (1, 36 * k)), ramp(.8, (0, 11), (1, 2.5)), 'a', 'u', 3.5, .7) * ramp(.8, (0, .9), (.5, .7), (1, 0)), 0, 1), (crush(sf(f'computer_noise_00{i}', .7, 150, .45), 4, 5) * ramp(1, (0, 1), (1, .2))[:len(sf(f'computer_noise_00{i}', .7, 150, .45))], .1, .16)) for i, k in ((2, 1.), (3, .88))])
    # and the end of it: the voice runs down and stops
    pd = O + '-8/electricity-game-sound-pack/powerdown.wav'; add(A, 'd_die', -29, [mix((growl(1.7, ramp(1.7, (0, 110 * k), (.2, 88 * k), (.6, 40 * k), (1, 17 * k)), ramp(1.7, (0, 15), (.5, 6), (1, 1.6)), 'a', 'o', 4, 1.) * ramp(1.7, (0, 1), (.5, .85), (1, 0)), 0, 1), (S(pd, h=50, k=k * .8, most=1.9), 0, .4), (crush(sf('computer_noise_001', .5 * k, 150, .8), 4, 6), .1, .2)) for k in (1., .86)])
if __name__ == '__main__':
    used.clear(); cache.clear(); W = {}; dog(); W['dog'] = set(used); write()
