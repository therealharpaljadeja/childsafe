# /// script
# dependencies = ["numpy", "scipy"]
# ///
"""Makes the soundtrack from the video's own cue list. Usage: sound.py cues.json out.wav
Key presses are cut from a typing recording that is not in the public repo, so supply your own at TYPING. The rest is synthesized here."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, find_peaks, sosfilt

TYPING = Path(__file__).parent.parent / "ElevenLabs_Fast_typing_on_keyboard.mp3"

SR, BEAT = 48000, .4
data = json.load(open(sys.argv[1]))
END = data["duration"]; N = int(END * SR); PAD = SR * 4
cues = data["cues"]; when = lambda k: [t for kind, t, *_ in cues if kind == k]
rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)
def bus(): return np.zeros((2, N + PAD))
def put(b, x, at, gain=1, pan=0):
    i = int(round(at * SR)); a = (pan + 1) * np.pi / 4
    if i < 0: x = x[-i:]; i = 0
    j = min(b.shape[1], i + len(x)); x = x[:j - i] * gain
    b[0, i:j] += x * np.cos(a) * 1.414; b[1, i:j] += x * np.sin(a) * 1.414
def edges(x, a=.003, r=.01):
    n, m = int(a * SR), int(r * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x

# ---- effects
def load_keys():
    """Cut the recording into single presses, each with its attack 4 ms in. Returns (letters, spaces)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(TYPING), "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = filt(np.frombuffer(raw, "<f4").astype(float), "highpass", 90)
    w = int(.004 * SR); env = np.sqrt(np.convolve(filt(x, "highpass", 1500) ** 2, np.ones(w) / w, "same"))
    top, _ = find_peaks(20 * np.log10(env + 1e-6), height=-30, prominence=8, distance=int(.05 * SR))
    cuts = []
    for i, p in enumerate(top):
        lo = max(0, p - w); start = lo + int(np.argmax(np.abs(x[lo:p + w]) > .3 * np.abs(x[lo:p + w]).max())) - int(.004 * SR)
        stop = min(start + int(.13 * SR), top[i + 1] - int(.008 * SR) if i + 1 < len(top) else len(x))
        if start < 0 or stop - start < .055 * SR: continue
        c = edges(x[start:stop], .002, .02); f = np.abs(np.fft.rfft(c, SR)) ** 2
        cuts.append((float((f * np.arange(len(f))).sum() / f.sum()), c / np.sqrt((c[:int(.03 * SR)] ** 2).mean())))
    cuts.sort(key=lambda c: c[0]); k = max(3, len(cuts) // 5)  # the deepest-sounding presses become the space bar
    return [c for _, c in cuts[k:]], [c for _, c in cuts[:k]]
LETTERS, SPACES = load_keys(); recent = []
def key(space=False):
    pool = SPACES if space else LETTERS
    i = rng.choice([i for i in range(len(pool)) if (space, i) not in recent[-(len(pool) // 2):]])
    recent.append((space, i)); return pool[i] * rng.uniform(.8, 1.1)
def bleep(up=0):  # the TV censor tone, tuned to B so it sits in the music, with a block landing under it
    u = T(.2); s = np.sin(2 * np.pi * hz(83 + up) * u) + .22 * np.sin(2 * np.pi * hz(95 + up) * u)
    return edges(s, .004, .03)
def thud():
    u = T(.32); s = np.sin(2 * np.pi * (62 * u + 4.5 * (1 - np.exp(-u * 32)))) * np.exp(-u * 13)
    return edges(s + filt(rng.normal(size=len(u)), "lowpass", 900) * np.exp(-u * 60) * .5, .001)
def mallet(m, d=.7, bright=.35):
    u = T(d); f = hz(m)
    return edges(np.sin(2 * np.pi * f * u) * np.exp(-u * 7) + bright * np.sin(2 * np.pi * f * 4 * u) * np.exp(-u * 26), .002)
def send():
    u = T(.17); f = 520 + 620 * (u / .17) ** 1.6
    return edges(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / .17) ** .7, .004, .03)
def swish(d, lo, hi, rise):
    u = T(d); n = rng.normal(size=len(u)); steps = 24; out = np.zeros(len(u)); L = len(u) // steps + 1
    for i in range(steps):  # sweep a band-pass by crossfading short overlapping blocks
        f = lo * (hi / lo) ** (i / steps); a, b = max(0, (i - 1) * L), min(len(u), (i + 1) * L)
        if b > a: out[a:b] += filt(n[a:b], "bandpass", [f * .7, min(f * 1.4, SR * .45)]) * np.hanning(b - a)
    return out * ((u / d) ** 2.4 if rise else np.exp(-u * 9)) 

KEY_LEVEL = .08
fx, wet = bus(), bus()
for i, (kind, t, *note) in enumerate(cues):
    pan = rng.uniform(-.3, .3)
    if kind in ("key", "space"): put(fx, key(kind == "space"), t - .004, KEY_LEVEL, pan * .6)
    elif kind == "bleep":
        put(fx, bleep(*note), t, .13); put(fx, thud(), t, .5); put(wet, bleep(*note), t, .035)
    elif kind == "send": put(fx, send(), t, .2, .35); put(wet, send(), t, .1, .35)
    elif kind == "pop":
        for m, d in ((79, 0), (83, .06)): put(fx, mallet(m), t + d, .15, .1); put(wet, mallet(m), t + d, .12)
    elif kind == "ding":
        for m, d in ((83, 0), (86, .07), (91, .14)): put(fx, mallet(m, 1.2), t + d, .15, (d - .07) * 4); put(wet, mallet(m, 1.2), t + d, .16)
    elif kind == "riser": x = swish(.75, 250, 6000, True); put(fx, x, t - .75, .55); put(wet, x, t - .75, .2)
    elif kind == "flip": put(fx, swish(.16, 4000, 900, False), t - .02, .16, rng.choice([-.4, .4]))
    elif kind == "cut":
        x = swish(.42, 5000, 500, False); put(fx, x, t - .03, .3, -.4); put(fx, x[::-1] * .4, t - .3, .3, .4); put(fx, thud(), t, .55)

# ---- music: G  D  Em  C, one chord every four beats
START, LAST = (when("band") or when("cut"))[0], when("cut")[-1]
CH = [(43, (59, 62, 67, 69)), (38, (57, 62, 66, 69)), (40, (59, 62, 64, 67)), (36, (59, 60, 64, 67))]
keys, low, drums = bus(), bus(), bus()
def epiano(m, d, vel):
    u = T(d); f = hz(m); mod = np.sin(2 * np.pi * f * u) * 1.3 * vel * np.exp(-u * 5)
    return edges(np.sin(2 * np.pi * f * u + mod) * np.exp(-u * 2.6) + .12 * np.sin(2 * np.pi * f * 7 * u) * np.exp(-u * 24), .003, .05)
def pad(ms, d):
    u = T(d); s = sum(np.sin(2 * np.pi * hz(m) * k * u + rng.uniform(0, 6)) / k ** 1.6 for m in ms for k in (1, 1.004, 2, 3))
    return filt(s, "lowpass", 1400) * np.minimum(1, u / .35) * np.minimum(1, (d - u) / .5)
def bass(m, d):
    u = T(d); f = hz(m); s = np.sin(2 * np.pi * f * u) + .35 * np.sin(4 * np.pi * f * u) + .15 * np.sin(6 * np.pi * f * u)
    return edges(np.tanh(s * 1.3) * np.exp(-u * 2.4), .006, .04)
def kick():
    u = T(.3); return edges(np.sin(2 * np.pi * (48 * u + 5.5 * (1 - np.exp(-u * 38)))) * np.exp(-u * 11), .0008)
def clap():
    u = T(.2); n = filt(rng.normal(size=len(u)), "bandpass", [900, 3800]); e = np.exp(-u * 26)
    for d in (.011, .022): k = int(d * SR); e[k:] += np.exp(-u[:-k] * 55) * .6
    return n * e
def shaker(): u = T(.06); return edges(filt(rng.normal(size=len(u)), "highpass", 7000) * np.exp(-u * 75), .004)

# Opening: a quiet held chord, so the typing and the first bleep are what you notice.
put(keys, pad((55, 59, 62), START), 0, .035)
kicks, b = [], 0
STOP = (when("stop") or [LAST])[0]  # the band drops out here
for t in when("quiet"): put(keys, pad((52, 55, 59, 64), LAST - t + .3), t, .035)
BACK = (when("resume") or [LAST])[0]  # and comes back here
while START + b * BEAT < LAST - 1e-6:
    t = START + b * BEAT
    if STOP - 1e-6 <= t < BACK - 1e-6: b += 1; continue
    root, notes = CH[(b // 4) % 4]; step = b % 4
    if step == 0:
        for v, sgn in ((notes[:2], -.6), (notes[2:], .6)): put(keys, pad(v, BEAT * 4 + .4), t, .024, sgn)
    if t < LAST - BEAT:
        for m, off in ((notes[(b * 2) % 4], 0), (notes[(b * 2 + 1) % 4] + 12 * (step == 3), .5)):
            put(keys, epiano(m, .9, .8), t + off * BEAT, .075, -.35 if off else .35)
    if step in (0, 2):
        put(low, bass(root if step == 0 else root + (7 if b % 8 == 6 else 0), BEAT * 1.7), t, .2); put(drums, kick(), t, .42); kicks.append(t)
    if step == 3: put(low, bass(root + 12, BEAT * .45), t + BEAT / 2, .1)
    if step in (1, 3): put(drums, clap(), t, .13, .08)
    for off, g in ((0, .05), (.5, .09)): put(drums, shaker(), t + off * BEAT, g, .3)
    b += 1
# Last scene: one big chord left to ring.
for i, m in enumerate((55, 59, 62, 67, 71, 74)): put(keys, epiano(m, 3.4, .9), LAST + i * .035, .09, (i - 2.5) / 4)
put(keys, pad((55, 59, 62, 67), END - LAST), LAST, .03); put(low, bass(31, 2.6), LAST, .28)

# ---- mix: music ducks for kicks and for every bleep, so the joke is always on top
n = N + PAD; duck = np.ones(n); u = T(.5)
for t, amt, rel in [(t, .3, .16) for t in kicks] + [(t, .6, .3) for t in when("bleep")]:
    i = int(t * SR); e = 1 - amt * np.exp(-(u / rel) ** 2); duck[i:i + len(e)] = np.minimum(duck[i:i + len(e)], e)
music = (keys + low) * duck + drums * (.4 + .6 * duck)
ir_t = T(1.5); ir = np.stack([filt(rng.normal(size=len(ir_t)), "bandpass", [250, 6500]) * np.exp(-ir_t * 4.6) for _ in range(2)])
ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
sends = wet + keys * .3 + drums * .08
rev = np.stack([fftconvolve(sends[c], ir[c])[:n] for c in range(2)])
mix = np.stack([filt(c, "highpass", 28) for c in music * 1.0 + fx + rev * .8])[:, :N]
fade = int(.5 * SR); mix[:, -fade:] *= np.linspace(1, 0, fade) ** 1.5
mix = np.tanh(mix * 1.5 / np.percentile(np.abs(mix), 99.7) * .62); mix *= .85 / np.abs(mix).max()
# Balance report, since a script can't listen: effect level against the music under it.
rms = lambda b, t, d: 20 * np.log10(np.sqrt((b[:, int(t * SR):int((t + d) * SR)] ** 2).mean()) + 1e-9)
print("bleep over music, dB:", [round(rms(fx, t, .18) - rms(music + rev * .8, t, .18), 1) for t in when("bleep")])
print("presses cut:", len(LETTERS), "letters,", len(SPACES), "spaces; lengths ms:", sorted(round(len(c) / SR * 1000) for c in LETTERS + SPACES))
print("keys over music, dB:", round(np.median([rms(fx, t, .03) - rms(music + rev * .8, t, .03) for t in when("key")]), 1))
print("off the beat, ms:", max(round(abs(t / BEAT - round(t / BEAT)) * BEAT * 1000, 1) for t in when("bleep") + when("cut") + when("send")))
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
