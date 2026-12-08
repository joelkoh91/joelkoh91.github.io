"""Builds the site's 8-bit sound effects into assets/sfx/*.mp3.

Every sound is synthesised from scratch here (square, triangle, saw and noise
voices with simple envelopes), so there is nothing to license.
Run:  python3 tools/make_sfx.py      (needs numpy and ffmpeg)
"""
import os, subprocess, tempfile, wave
import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")
rng = np.random.default_rng(8)


def t_(d):
    return np.arange(int(SR * d)) / SR


def osc(f0, d, wave="square", f1=None, vib=0, vibrate=6, duty=.5):
    """One voice; f1 makes a pitch sweep, vib is vibrato depth in semitones."""
    t = t_(d)
    f = np.full_like(t, f0, dtype=float) if f1 is None else f0 * (f1 / f0) ** (t / max(d, 1e-6))
    if vib:
        f = f * 2 ** (vib / 12 * np.sin(2 * np.pi * vibrate * t))
    ph = np.cumsum(f) / SR
    if wave == "square":
        return np.where(ph % 1 < duty, 1., -1.)
    if wave == "tri":
        return 2 * np.abs(2 * (ph % 1) - 1) - 1
    if wave == "saw":
        return 2 * (ph % 1) - 1
    raise ValueError(wave)


def noise(d, lp=1.0, hp=0.0, metallic=False):
    n = len(t_(d))
    if metallic:  # short-period noise, like the NES "metal" mode
        base = rng.choice([-1., 1.], 93)
        x = np.tile(base, n // 93 + 1)[:n]
    else:
        x = rng.uniform(-1, 1, n)
    y = np.zeros(n); a = lp; acc = 0.
    for i in range(n):  # one-pole low pass
        acc += a * (x[i] - acc); y[i] = acc
    if hp:
        y = y - np.convolve(y, np.ones(int(1 / hp)) * hp, "same")
    return y / (np.max(np.abs(y)) + 1e-9)


def env(x, a=.005, d=None, curve=3.0, hold=0.):
    n = len(x); t = np.arange(n) / SR; dur = n / SR
    e = np.minimum(1, t / max(a, 1e-6))
    rel = np.clip((t - hold) / max(dur - hold, 1e-6), 0, 1)
    e = e * (1 - rel) ** curve if d is None else e * np.exp(-t / d)
    return x * e


def cat(*xs):
    return np.concatenate(xs)


def mix(total, *parts):
    """parts: (offset_seconds, signal, gain)"""
    out = np.zeros(int(SR * total))
    for off, s, g in parts:
        i = int(SR * off); j = min(len(out), i + len(s))
        out[i:j] += s[: j - i] * g
    return out


def notes(seq, wave="square", gap=0., **kw):
    """seq: list of (freq, dur); freq 0 is a rest"""
    out = []
    for f, d in seq:
        out.append(np.zeros(int(SR * d)) if f == 0 else env(osc(f, d, wave, **kw), curve=1.5))
        if gap: out.append(np.zeros(int(SR * gap)))
    return cat(*out)


N = lambda name: 440 * 2 ** ((("C C# D D# E F F# G G# A A# B".split().index(name[:-1])) - 9) / 12 + int(name[-1]) - 4)

S = {}
S["click"] = env(osc(1320, .03), curve=2)
S["move"] = env(osc(990, .018, "tri"), curve=2) * .6
S["open"] = env(osc(300, .12, f1=900, duty=.25), curve=1.2)
S["close"] = env(osc(900, .12, f1=300, duty=.25), curve=1.2)
S["tab"] = notes([(660, .04), (990, .05)], duty=.25)
S["select"] = mix(.32, (0, notes([(N("C5"), .06), (N("G5"), .1)], duty=.25), 1), (.14, notes([(N("C5"), .06), (N("G5"), .1)], duty=.25), .35))
S["step"] = env(noise(.04, lp=.25), curve=4) * .7
S["type"] = env(osc(1800, .012, "tri"), curve=3) * .5
S["err"] = env(osc(120, .14, "saw"), curve=.8) * .8
S["toast"] = notes([(N("E6"), .06), (N("B6"), .12)], "tri")
# dice
rattle = mix(.42, *[(o, env(noise(.03, lp=.6), curve=5), g) for o, g in [(0, .9), (.05, .7), (.11, .8), (.16, .6), (.22, .7), (.29, .5), (.35, .4)]])
S["roll"] = mix(.5, (0, rattle, .8), (.4, env(osc(140, .08, "tri"), curve=2), .9))
S["nat20"] = mix(1.0, (0, notes([(N("C5"), .07), (N("E5"), .07), (N("G5"), .07), (N("C6"), .07)], duty=.25), 1),
                 (.28, env(osc(N("C6"), .7, duty=.25, vib=.25), curve=1.5), .8), (.28, env(osc(N("G5"), .7, "tri"), curve=1.5), .6),
                 (.28, env(osc(N("E5"), .7, "tri"), curve=1.5), .5))
S["nat1"] = cat(*[env(osc(N(n), d, "tri", vib=.4 if i == 3 else 0), curve=1) for i, (n, d) in enumerate([("G4", .2), ("F#4", .2), ("F4", .2), ("E4", .5)])])
S["ok"] = notes([(N("C5"), .07), (N("E5"), .07), (N("G5"), .14)], duty=.25)
S["no"] = notes([(N("A3"), .12), (N("E3"), .22)])
S["ach"] = mix(.9, (0, notes([(N("G5"), .07), (N("C6"), .07), (N("E6"), .07), (N("G6"), .07)], duty=.125), 1),
               (.28, env(osc(N("C7"), .5, duty=.125, vib=.2), curve=2), .7), (.28, env(osc(N("C6"), .5, "tri"), curve=2), .6))
# battle
S["encounter"] = notes([(N(n), .035) for n in ["G6", "F#6", "F6", "E6", "D#6", "D6", "C#6", "C6", "B5", "A#5", "A5", "G#5"]], duty=.25) * .9
S["swing"] = env(noise(.2, lp=.5), a=.03, curve=2) * np.linspace(.3, 1, len(t_(.2)))
S["hit"] = mix(.16, (0, env(noise(.12, lp=.7), curve=4), .9), (0, env(osc(110, .16, f1=50), curve=2), .9))
S["crit"] = mix(.35, (0, S["hit"], 1), (.02, env(osc(1760, .25, duty=.125), curve=3), .6), (.05, env(noise(.25, lp=.3), curve=3), .6))
S["miss"] = mix(.22, (0, env(noise(.14, lp=.35), a=.02, curve=2), .7), (.12, env(osc(300, .1, "tri", f1=200), curve=2), .5))
S["block"] = mix(.32, (0, env(osc(1800, .3), d=.06), .6), (0, env(osc(2710, .3), d=.05), .45), (0, env(noise(.08, metallic=True), curve=3), .7))
S["cast"] = mix(.5, (0, notes([(N(n), .045) for n in ["C6", "E6", "G6", "C7", "E7", "G7"]], duty=.125), .8),
                (.12, notes([(N(n), .045) for n in ["C6", "E6", "G6", "C7", "E7", "G7"]], duty=.125), .3))
S["holy"] = mix(.9, *[(i * .05, env(osc(N(n), .8 - i * .05, "tri", vib=.15), a=.15, curve=1.2), .5) for i, n in enumerate(["C5", "E5", "G5", "C6"])])
S["fire"] = env(noise(.6, lp=.18), a=.08, curve=1.4) * (1 + .3 * np.sin(2 * np.pi * 18 * t_(.6)))
S["ice"] = mix(.55, *[(o, env(osc(N(n), .25, "tri"), d=.06), .7) for o, n in [(0, "C7"), (.07, "G7"), (.14, "E7"), (.22, "C8"), (.3, "G7")]])
S["dark"] = env(osc(110, .55, "saw", f1=70, vib=1.2, vibrate=9), a=.05, curve=1.3) * .8
S["zap"] = env(osc(1500, .25, f1=180, vib=2, vibrate=40, duty=.25), curve=1.2)
S["splash"] = mix(.45, (0, env(noise(.4, lp=.9, hp=.05), curve=3), .8), (0, env(osc(400, .15, "tri", f1=900), curve=2), .6))
S["buzz"] = env(osc(220, .45, "saw", vib=.8, vibrate=28), a=.05, curve=1) * .7
S["roar"] = mix(.6, (0, env(noise(.6, lp=.12), a=.06, curve=1.5), 1), (0, env(osc(85, .6, f1=60, vib=.6), a=.06, curve=1.5), .7))
S["heal"] = notes([(N(n), .07) for n in ["C5", "G5", "C6", "E6", "G6"]], "tri") * .9
S["faint"] = mix(.75, (0, env(osc(600, .6, f1=70, duty=.25), curve=1), .8), (.3, env(noise(.45, lp=.3), curve=2), .5))
S["victory"] = mix(1.3, (0, notes([(N(n), d) for n, d in [("G5", .1), ("G5", .1), ("G5", .1), ("D#6", .3), ("F6", .3), ("G6", .4)]], duty=.25, gap=.015), .9),
                   (0, notes([(N(n), d) for n, d in [("C5", .1), ("C5", .1), ("C5", .1), ("G#4", .3), ("A#4", .3), ("C5", .4)]], "tri", gap=.015), .7))
S["defeat"] = cat(*[env(osc(N(n), d, "tri", vib=.2), curve=1.2) for n, d in [("E5", .25), ("C5", .25), ("A4", .3), ("E4", .6)]])
S["flee"] = mix(.5, *[(i * .1, env(noise(.04, lp=.3), curve=4), .7) for i in range(5)])
S["start"] = notes([(N("A5"), .08), (0, .07), (N("A5"), .08), (0, .07), (N("A6"), .2)], duty=.25)
S["over"] = notes([(N("G4"), .15), (N("D4"), .15), (N("G3"), .35)])


QUIET = {"click", "move", "type", "tab", "step", "toast"}


def write(name, x):
    x = np.asarray(x, dtype=float)
    # even out loudness: aim every sound at the same average level (UI ticks a little quieter), never clipping
    target = 10 ** ((-20 if name in QUIET else -15) / 20)
    rms = np.sqrt(np.mean(x ** 2)) or 1
    x = x * target / rms
    peak = np.max(np.abs(x))
    if peak > .95: x = x * .95 / peak
    pcm = (x * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp = f.name
    with wave.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    out = os.path.join(OUT, name + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-ar", str(SR), "-b:a", "48k", out], check=True)
    os.remove(tmp)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k, v in S.items():
        write(k, v)
    print(len(S), "sounds written to", os.path.abspath(OUT))
