"""Works out how the word is written, from the Quran font itself: its outline, and the path a pen takes through it.
python3 scripts/opening_art.py   (needs uharfbuzz, fonttools, scikit-image, scipy and rsvg-convert)"""
import io, json, subprocess
from pathlib import Path
import numpy as np, uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent; F = R / "assets/fonts/UthmanicHafs.ttf"
f = TTFont(F); gs = f.getGlyphSet(); order = f.getGlyphOrder(); font = hb.Font(hb.Face(F.read_bytes()))
b = hb.Buffer(); b.add_str("صُحُف"); b.guess_segment_properties(); hb.shape(font, b); x = 0; d = []
K = 0.25; X0, Y0, W, H = -150, -1700, 4860, 2700
for i, p in zip(b.glyph_infos, b.glyph_positions):
    pen = SVGPathPen(gs, lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    gs[order[i.codepoint]].draw(TransformPen(pen, (K, 0, 0, -K, (x + p.x_offset - X0) * K, (-p.y_offset - Y0) * K))); d.append(pen.getCommands()); x += p.x_advance
d = " ".join(d)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W*K} {H*K}" width="{int(W*K)}" height="{int(H*K)}"><path d="{d}"/></svg>'
ink = np.array(Image.open(io.BytesIO(subprocess.run(["rsvg-convert"], input=svg.encode(), capture_output=True, check=True).stdout)))[..., 3] > 128
deep = nd.distance_transform_edt(ink)
# The strokes in the order a hand makes them: sad, its tooth and the join; the head of ha and back; fa and its tail; then the marks.
STROKES = [
    [(922, 440), (934, 410), (962, 375), (1015, 322), (1085, 291), (1135, 308), (1143, 345), (1100, 388), (1010, 405), (942, 400), (905, 385), (891, 372), (893, 336), (890, 373), (862, 386), (800, 404), (752, 390), (734, 362), (731, 330)],
    [(519, 335), (540, 308), (575, 297), (625, 307), (668, 319), (725, 328), (775, 318), (730, 328), (676, 329), (655, 350), (600, 379), (545, 398), (497, 404), (445, 396), (427, 384), (455, 352), (463, 320), (443, 286), (408, 295), (382, 322), (384, 362), (396, 384), (330, 404), (260, 418), (190, 425), (125, 412), (82, 380), (64, 335), (70, 300), (87, 279)],
    [(1026, 139), (1016, 127), (1019, 95), (1008, 77), (988, 86), (980, 103), (992, 118), (1012, 126), (1000, 146), (970, 170), (934, 188)],
    [(650, 139), (640, 127), (643, 95), (632, 77), (612, 86), (604, 103), (616, 118), (636, 126), (624, 146), (594, 170), (558, 188)],
    [(400, 166), (406, 188), (410, 211)],
]
def curve(p):
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(q) - 2):
        a, b_, c, e = q[i - 1], q[i], q[i + 1], q[i + 2]; n = max(2, int(np.hypot(*(c - b_)) / 2))
        for t in np.arange(n) / n: out.append(0.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - e) * t * t + (3 * b_ - a - 3 * c + e) * t ** 3))
    return np.array(out + [p[-1]])
strokes = []; cover = np.zeros_like(ink); yy, xx = np.mgrid[:ink.shape[0], :ink.shape[1]]
for s in STROKES:
    c = curve(s); step = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; n = int(step[-1] / 5) + 1; at = np.linspace(0, step[-1], n + 1); pts = np.c_[np.interp(at, step, c[:, 0]), np.interp(at, step, c[:, 1])]; row = []
    for px, py in pts:
        m = deep[max(0, int(py) - 9):int(py) + 10, max(0, int(px) - 9):int(px) + 10]; r = max(7, float(m.max()) * 1.32 + 2); row.append([round(px), round(py), round(r)]); cover |= (xx - px) ** 2 + (yy - py) ** 2 <= r * r
    strokes.append(row)
print("strokes", [len(s) for s in strokes], "covered", round(float((cover & ink).sum() / ink.sum()), 4))
ys, xs = np.where(ink); art = {"box": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], "outline": d, "strokes": strokes}
(R / "assets/opening.json").write_text(json.dumps(art, separators=(",", ":"))); print(len(json.dumps(art)))
