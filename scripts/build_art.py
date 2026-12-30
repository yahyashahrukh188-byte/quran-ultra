"""Draws the app icon and the splash lettering mask. python3 scripts/build_art.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent; A = R / "assets"
FONT = R / "node_modules/@expo-google-fonts/marcellus/400Regular/Marcellus_400Regular.ttf"

# Splash mask. R: letter coverage. G: relief height, used to light the metal. B: order in which grains arrive.
W, H = 1200, 720; im = Image.new("L", (W, H)); d = ImageDraw.Draw(im); f = ImageFont.truetype(str(FONT), 268)
def spaced(txt, y, track):
    ws = [d.textlength(c, font=f) for c in txt]; x = (W - sum(ws) - track * (len(txt) - 1)) / 2
    for c, w in zip(txt, ws): d.text((x, y), c, font=f, fill=255, stroke_width=3, stroke_fill=255); x += w + track
spaced("QURAN", 40, 26); spaced("ULTRA", 350, 40)
a = np.asarray(im, float) / 255; dist = nd.distance_transform_edt(a > .5); h = np.clip(dist / 15, 0, 1) ** .7
h = nd.gaussian_filter(h, 1.2); yy, xx = np.mgrid[0:H, 0:W]; rng = np.random.default_rng(7)
n = nd.gaussian_filter(rng.standard_normal((H, W)), 46); n = (n - n.min()) / (n.max() - n.min())
order = np.clip(.55 * xx / W + .45 * n, 0, 1)
Image.fromarray((np.dstack([a, h, order]) * 255).astype("uint8")).save(A / "splash-mask.png", optimize=True)

# Icon: a khatam (two squares turned an eighth) set in gold grain on black.
def icon(size, scale, bg):
    S = size; yy, xx = np.mgrid[0:S, 0:S]; x = (xx - S/2) / (S/2) / scale; y = (yy - S/2) / (S/2) / scale
    sq = lambda s: np.minimum(np.maximum(abs(x), abs(y)) - s, (abs(x) + abs(y)) / 2**.5 - s)
    band = lambda s, w: np.clip(1 - abs(sq(s)) / w, 0, 1) ** .8
    r = np.hypot(x, y); inner = np.clip(1 - abs(r - .20) / .016, 0, 1)
    m = np.maximum.reduce([band(.52, .034), .55 * band(.40, .010), inner * .9])
    rng = np.random.default_rng(3); g = nd.gaussian_filter(rng.random((S, S)), S / 1500); g = (g - g.mean()) / g.std()
    grain = np.clip(.72 + .30 * g, .12, 1.25); light = np.clip(.62 - .42 * (x * .55 + y * .85), .3, 1.15)
    halo = np.exp(-np.clip(sq(.52), 0, 9) * 11) * (sq(.52) > 0) * (g > 1.75) * .8
    v = m * grain * light + halo * light
    ramp = np.array([[0, 0, 0], [84, 62, 26], [168, 134, 72], [214, 184, 124], [250, 236, 202]], float); t = np.clip(v, 0, 1) * 4; i = np.clip(t.astype(int), 0, 3); fr = (t - i)[..., None]
    c = ramp[i] * (1 - fr) + ramp[i + 1] * fr
    if bg:
        glow = np.exp(-((x + .25)**2 + (y + .5)**2) * 1.3)[..., None] * np.array([26, 21, 13]); return Image.fromarray(np.clip(c + glow + [5, 5, 6], 0, 255).astype("uint8"))
    al = np.clip(np.maximum(m, halo) * 1.4, 0, 1) * 255; return Image.fromarray(np.dstack([np.clip(c, 0, 255), al]).astype("uint8"))
icon(1024, 1.12, True).save(A / "icon.png"); icon(1024, .74, False).save(A / "icon-foreground.png")
n = Image.new("RGBA", (96, 96)); nd_ = ImageDraw.Draw(n)
for k in (0, 45): nd_.polygon([(48 + 38 * np.cos(np.radians(k + 45 + 90 * j)), 48 + 38 * np.sin(np.radians(k + 45 + 90 * j))) for j in range(4)], outline=(255,) * 4, width=6)
nd_.ellipse((40, 40, 56, 56), fill=(255,) * 4); n.save(A / "notification.png"); Image.new("RGBA", (8, 8)).save(A / "blank.png")

# Web opening: where each grain comes to rest. x, y (16-bit) and a light value (8-bit), packed for the page itself.
import base64, struct
ys, xs = np.where(a > .5); g = np.gradient(h); lit = np.clip(.46 - 3.4 * g[0] - 1.7 * g[1], .08, 1); r2 = np.random.default_rng(11)
w = .55 + .9 * np.hypot(g[0], g[1])[ys, xs] / np.hypot(g[0], g[1]).max(); pick = r2.choice(len(xs), 15000, replace=False, p=w / w.sum()); buf = bytearray()
for i in pick: buf += struct.pack("<HHB", int((xs[i] + r2.random()) / W * 65535), int((ys[i] + r2.random()) / H * 65535), int(lit[ys[i], xs[i]] * 255))
(R / "web" / "grains.txt").write_text(base64.b64encode(bytes(buf)).decode())
