"""Makes the nature sounds from noise and mathematics, so they belong to the app. python3 scripts/build_sounds.py"""
import subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
R = Path(__file__).resolve().parent.parent / "assets/sounds"; SR = 32000; N = SR * 32; F = SR * 2; rng = np.random.default_rng(4); t = np.arange(N + F) / SR
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x); noise = lambda: rng.standard_normal(N + F)
slow = lambda k, lo, hi: np.interp(t, np.linspace(0, t[-1], k), rng.uniform(lo, hi, k))
def drops(n, lo, hi, d, amp):
    x = np.zeros(N + F)
    for _ in range(n):
        i = rng.integers(0, N + F - 4000); L = 3800; u = np.arange(L) / SR; f = rng.uniform(lo, hi); x[i:i + L] += amp * rng.uniform(.2, 1) ** 2 * np.sin(2 * np.pi * f * u * (1 + u * 2)) * np.exp(-u / d)
    return x
def crackle(n):
    x = np.zeros(N + F)
    for _ in range(n): i = rng.integers(0, N + F - 900); x[i:i + 800] += rng.uniform(.1, 1) ** 3 * rng.standard_normal(800) * np.exp(-np.arange(800) / rng.uniform(25, 160))
    return x
def crickets():
    x = np.zeros(N + F)
    for f, p, a in ((4150, .9, .5), (4480, 1.27, .3), (3820, 1.61, .25)): g = (np.sin(2 * np.pi * 31 * t) > .1) * ((t % p) < p * .42); x += a * np.sin(2 * np.pi * f * t) * np.convolve(g, np.ones(160) / 160, "same")
    return x
S = {"rain": band(noise(), 500, 7000) * slow(9, .75, 1) * .5 + band(noise(), 90, 400) * .5 + drops(1500, 900, 3200, .012, .5), "wind": sum(band(noise(), lo, hi) * slow(12, .1, 1) ** 1.6 for lo, hi in ((90, 260), (220, 520), (420, 900))), "stream": band(noise(), 350, 2600) * slow(30, .6, 1) * .5 + drops(5200, 350, 1500, .02, .45), "fire": band(noise(), 60, 320) * slow(24, .4, 1) * .9 + band(crackle(900), 700, 7000) * 5, "night": crickets() * slow(8, .5, 1) * .55 + band(noise(), 120, 700) * .16}
for k, x in S.items():
    e = np.sqrt(np.linspace(0, 1, F)); x = np.r_[x[N:] * e[::-1] + x[:F] * e, x[F:N]]; x = x / np.abs(x).max() * .8; w = tempfile.mktemp(".wav"); wavfile.write(w, SR, (x * 32767).astype("int16")); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-c:a", "libmp3lame", "-b:a", "64k", str(R / f"{k}.mp3")], check=True)
