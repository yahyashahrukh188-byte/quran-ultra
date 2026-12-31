"""Draws the paper the Quran is laid on: fibres, the fall of the page into its spine, and either sun through a carved
window or a lamp. Run: python3 scripts/sky/paper.py   (needs numpy, scipy, pillow)"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

def grain(H, W, seed=5):
    rng = np.random.default_rng(seed); g = lambda s: (lambda n: n / n.std())(nd.gaussian_filter(rng.standard_normal((H, W)), s))
    return g(1) + g(3) + 1.2 * g(18) + 1.6 * g(110) + 0.8 * g((0.7, 7))

def window(H, W, box, T, tilt):
    """The light of an arched window, cut with eight-pointed stars, laid slanting across the page."""
    k = 2; L = Image.new('L', (W * k, H * k), 0); d = ImageDraw.Draw(L); T *= k; r = T * 0.433
    star = lambda cx, cy: [(cx + (r if i % 2 == 0 else r * 0.755) * np.cos(np.pi * i / 8 + np.pi / 8), cy + (r if i % 2 == 0 else r * 0.755) * np.sin(np.pi * i / 8 + np.pi / 8)) for i in range(16)]
    q, s = T * 0.255, T * 0.091
    for j in range(-1, int(H * k / T) + 3):
        for i in range(-1, int(W * k / T) + 3):
            cx, cy = i * T + T * 0.48, j * T + T * 0.3; d.polygon(star(cx, cy), fill=255); X, Y = cx + T / 2, cy + T / 2
            d.polygon([(X, Y - q), (X + s, Y - s), (X + q, Y), (X + s, Y + s), (X, Y + q), (X - s, Y + s), (X - q, Y), (X - s, Y - s)], fill=255)
    M = Image.new('L', L.size, 0); m = ImageDraw.Draw(M); a0, a1, top, bot = [v * k for v in box]; w = a1 - a0; h = w * 0.48
    m.rectangle([a0, top + h, a1, bot], fill=255); side = lambda f: [(f(t), top + h - h * np.sin(np.pi / 2 * t) ** 0.9) for t in np.linspace(0, 1, 60)]
    m.polygon(side(lambda t: a0 + w / 2 * t) + side(lambda t: a1 - w / 2 * t)[::-1], fill=255)
    L = Image.fromarray((np.asarray(L) * (np.asarray(M) > 0)).astype('uint8'))
    return np.asarray(L.transform(L.size, Image.AFFINE, tuple(v * k if i in (2, 5) else v for i, v in enumerate(tilt)), Image.BICUBIC).resize((W, H), Image.LANCZOS)) / 255.0

def page(W, H, spine, night, name):
    yy, xx = np.mgrid[0:H, 0:W]; x, y = xx / W, yy / H; img = np.array([250, 241, 222.0])[None, None] + grain(H, W)[..., None] * np.array([1.0, 1.1, 1.35]); px = W / 900 if W < H else W / 1800
    if spine == 'right': d = 1 - x; img *= (1 - 0.42 * np.exp(-d * 17) - 0.09 * np.exp(-d * 4.5) + 0.03 * np.exp(-((x - 0.62) / 0.22) ** 2) - 0.07 * np.exp(-x * 26))[..., None]
    if spine == 'middle': d = np.abs(x - 0.5) * 2; img *= (1 - 0.46 * np.exp(-d * 24) - 0.10 * np.exp(-d * 5) + 0.03 * np.exp(-((d - 0.42) / 0.2) ** 2) - 0.07 * np.exp(-(1 - d) * 26))[..., None]
    if night:
        cx, cy = (0.5, 0.36) if W < H else (0.5, 0.42); r = np.hypot((x - cx) * (0.9 if W < H else 1.05), (y - cy) * (0.95 if W < H else 0.95)); g = np.exp(-(r / 0.52) ** 2)[..., None]
        img *= np.array([0.775, 0.665, 0.515]) * (1 - g) + np.array([0.985, 0.92, 0.79]) * g
    else:
        a = window(H, W, *(((22, 783, 110, 1820), 120, (1.04, -0.36, 204, 0.20, 0.95, -120)) if W < H else ((500, 1500, -120, 1500), 128, (1.04, -0.42, 90, 0.16, 0.97, -170))))
        soft = nd.gaussian_filter(a, 6.5) * (1 - y) + nd.gaussian_filter(a, 17) * y; soft = (soft * np.clip(1.1 - 0.3 * y, 0, 1))[..., None]
        if spine is None: soft = 0.3 + soft * 0.62  # quieter under the reader's text, which moves over it
        img *= np.array([0.925, 0.893, 0.852]) * (1 - soft) + np.array([1.03, 1.0, 0.935]) * soft
    Image.fromarray(img.clip(0, 255).astype('uint8')).save(f'assets/paper/{name}.jpg', quality=80, optimize=True, progressive=True)

for when, night in (('day', False), ('night', True)):
    page(900, 1950, 'right', night, f'page-{when}'); page(1800, 1240, 'middle', night, f'book-{when}'); page(1800, 1240, None, night, f'sheet-{when}'); page(900, 1950, None, night, f'leaf-{when}')
