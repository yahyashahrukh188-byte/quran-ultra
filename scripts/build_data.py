"""Builds assets/data/*.json from verified sources. Quran text is never edited here, only re-indexed.

Usage: python3 scripts/build_data.py <sources-dir>
Expected in <sources-dir>:
  hafs.json          @quran.ws/text        King Fahd Complex UthmanicHafs v3.0 text, pages and lines (CC BY 4.0)
  tajweed.json       @quran.ws/tajweed-annotations 0.5.0 (CC BY 4.0)
  tajweed-text.json  the edition those offsets are measured against
  morphology.txt     mustafa0x/quran-morphology (Quranic Arabic Corpus 0.4, GNU GPL)
  info.json          fawazahmed0/quran-api info.json (public domain)
  hilali.json sahih.json pickthall.json yusufali.json translit.json   Tanzil.net, via @ghoran/translation
  glove.json         wink-embeddings-sg-100d (MIT; GloVe vectors, PDDL)
"""
import base64, collections, json, math, re, sys, unicodedata
from pathlib import Path
import numpy as np

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent.parent / "assets" / "data"
load = lambda n: json.loads((SRC / n).read_text(encoding="utf-8"))
def save(name, obj):
    p = OUT / name; p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{name:22} {p.stat().st_size/1024:8.0f} KB")

h = load("hafs.json"); W = h["words"]; A = h["ayah_starts"] + [len(W)]
NB = "\u00a0"
marks = collections.defaultdict(list)
for pos, kind in h["marks"]: marks[pos].append(h["mark_types"][kind])
def token(i):
    before = after = ""
    for m in marks.get(i, []):
        if m["side"] == "before": before += m["sign"] + NB
        else: after += m["sign"]
    return before + W[i] + after

ayahs = [" ".join(token(i) for i in range(A[k], A[k+1])) for k in range(6236)]
def simple(w):  # the source leaves the everyday spelling of 76 words empty: fold those from the Uthmani form (search only)
    w = w.replace("\u0670", "ا").replace("ٱ", "ا").replace("ىا", "ى").replace("وا", "ا") if "\u0670" in w else w.replace("ٱ", "ا")
    return "".join(c for c in w if unicodedata.category(c) == "Lo")
plain = [" ".join(h["rasm_imlai"][i] or simple(W[i]) for i in range(A[k], A[k+1])) for k in range(6236)]
assert len(ayahs) == 6236 and all(ayahs)

info = load("info.json")
surahs = []
for s, c in zip(h["surahs"], info["chapters"]):
    assert s["number"] == c["chapter"] and s["ayah_count"] == len(c["verses"])
    surahs.append([s["name_ar"], s["name_en"], c["englishname"], 1 if s["revelation"] == "makki" else 0,
                   s["ayah_count"], s["first_ayah"], 1 if s["has_basmalah"] and s["number"] != 1 else 0])

def ayah_of(word):  # index of ayah containing word
    import bisect; return bisect.bisect_right(A, word) - 1
save("quran.json", {"ayahs": ayahs, "plain": plain, "surahs": surahs})
save("layout.json", {"wordStarts": A, "pageStarts": h["page_starts"], "lineStarts": h["line_starts"],
     "juz": [ayah_of(w) for w in h["juz_starts"]], "hizb": [ayah_of(w) for w in h["hizb_starts"]],
     "rub": [ayah_of(w) for w in h["rubu_al_hizb_starts"]],
     "sajdah": [ayah_of(p) for p, k in h["marks"] if h["mark_types"][k]["kind"] == "sajdah"]})

for n in ("hilali", "sahih", "pickthall", "yusufali", "translit"):
    t = load(n + ".json"); assert len(t) == 6236 and all(isinstance(x, str) and x.strip() for x in t), n
    save(f"tr-{n}.json", t)

# ---- roots: root -> {l: {lemma: [word positions...]}} ------------------------------------------
key = {}
k = 0
for s in h["surahs"]:
    for a in range(1, s["ayah_count"] + 1): key[(s["number"], a)] = k; k += 1
corpus_len = collections.Counter(); rows = []
for line in (SRC / "morphology.txt").read_text(encoding="utf-8").splitlines():
    f = line.split("\t")
    if len(f) < 4: continue
    s, a, w, _ = map(int, f[0].split(":"))
    corpus_len[(s, a)] = max(corpus_len[(s, a)], w)
    r = re.search(r"ROOT:([^|]+)", f[3])
    if r:
        l = re.search(r"LEM:([^|]+)", f[3]); rows.append((s, a, w, r[1], l[1] if l else r[1]))
roots = {}; skipped = 0
for s, a, w, r, l in rows:
    i = key[(s, a)]
    exact = corpus_len[(s, a)] == A[i+1] - A[i]
    if not exact: skipped += 1
    # In the 5 ayahs the corpus divides differently, record the ayah but no word position.
    roots.setdefault(r, {}).setdefault(l, []).append([i, w - 1 if exact else -1])
save("roots.json", {r: {l: [x for p in v for x in p] for l, v in d.items()} for r, d in sorted(roots.items())})
print("roots", len(roots), "root words", len(rows), "without position", skipped)

# ---- tajweed: transfer letter spans from the corpus edition onto this text -----------------------
CAT = {"ghunnah": ["noon-mushaddadah", "meem-mushaddadah"],
       "idgham": ["idgham-bi-ghunnah", "idgham-naqis", "idgham-shafawi"],
       "idghamNo": ["idgham-bila-ghunnah"],
       "ikhfa": ["ikhfa-haqiqi", "ikhfa-shafawi"], "iqlab": ["iqlab"], "qalqalah": ["qalqalah"],
       "maddLazim": ["madd-lazim"], "maddMuttasil": ["madd-muttasil"], "maddMunfasil": ["madd-munfasil", "madd-silah-kubra"]}
cats = list(CAT)
def cat(rule):
    for c, ps in CAT.items():
        if any(rule.startswith(p) for p in ps): return cats.index(c)
T = load("tajweed.json"); E = load("tajweed-text.json")["ayahs"]
isletter = lambda ch: unicodedata.category(ch) == "Lo"
taj = []; dropped = 0; kept = 0
for (s, a), i in key.items():
    ed = E[f"{s}:{a}"]; mine = ayahs[i]
    el = [j for j, c in enumerate(ed) if isletter(c)]; ml = [j for j, c in enumerate(mine) if isletter(c)]
    out = []
    spans = T["spans"].get(f"{s}:{a}", [])
    if [ed[j] for j in el] != [mine[j] for j in ml]: dropped += len(spans); taj.append([]); continue
    for sp in spans:
        c = cat(T["ruleIds"][sp[2]])
        if c is None: continue
        b, e = (sp[3], sp[4]) if len(sp) == 5 else (sp[0], sp[1])
        idx = [n for n, j in enumerate(el) if b <= j < e]
        if not idx: continue
        st = ml[idx[0]]; last = idx[-1]; en = ml[last+1] if last + 1 < len(ml) else len(mine)
        while en > st and mine[en-1] in " " + NB + "۞": en -= 1
        out.append((st, en, c)); kept += 1
    out.sort(); flat = []; end = 0
    for st, en, c in out:
        if st < end: continue
        flat += [st, en, c]; end = en
    taj.append(flat)
(OUT.parent.parent / "tests" / "tajweed-corpus.json").write_text(json.dumps({"categories": cats, "spans": taj}, separators=(",", ":")))  # only used to check src/data/tajweed.ts
print("tajweed kept", kept, "ayahs without letter match", dropped)

# ---- offline meaning search: GloVe vectors, reduced and quantised ---------------------------------
tok = lambda t: re.findall(r"[a-z]+", unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode())
STOP = set("a an the of to in and or is are was were be been it its that this these those for on at by with from as he she they them his her their who whom which what when where how why do does did not no nor but if then so we you i me my your our us him will shall would should can could may might have has had there here than into upon unto o ye thou thee thy about quran verse verses ayah ayahs say says said tell".split())
trs = [load(n + ".json") for n in ("hilali", "sahih", "pickthall", "yusufali")]
G = load("glove.json"); D = 64
G["vectors"] = G.get("vectors") or {}
docs = [[w for t in trs for w in tok(t[i]) if w not in STOP] for i in range(6236)]
df = collections.Counter(w for d in docs for w in set(d))
def vec(w):
    v = G["vectors"].get(w); return None if v is None else np.array(v[:100], dtype=np.float32)
common = [w for w in G["words"][:14000] if re.fullmatch(r"[a-z]{3,}", w)]
vocab = [w for w in dict.fromkeys(list(df) + common) if w not in STOP and vec(w) is not None]
M = np.stack([vec(w) for w in vocab]); M /= np.linalg.norm(M, axis=1, keepdims=True)
mean = M.mean(0); X = M - mean; U, S, Vt = np.linalg.svd(X[:12000], full_matrices=False); P = Vt[1:D+1].T
V = X @ P; V /= np.linalg.norm(V, axis=1, keepdims=True)
ix = {w: i for i, w in enumerate(vocab)}
idf = np.array([math.log(1 + 6236 / (1 + df.get(w, 0))) for w in vocab], dtype=np.float32)
AV = np.zeros((6236, D), np.float32)
for i, d in enumerate(docs):
    for w, n in collections.Counter(d).items():
        if w in ix: AV[i] += V[ix[w]] * idf[ix[w]] * math.log(1 + n)
AV -= AV.mean(0); AV /= np.linalg.norm(AV, axis=1, keepdims=True) + 1e-9
q8 = lambda m: base64.b64encode(np.clip(np.round(m / np.abs(m).max(1, keepdims=True) * 127), -127, 127).astype(np.int8).tobytes()).decode()
save("semantic.json", {"dims": D, "vocab": " ".join(vocab), "idf": [round(float(x), 2) for x in idf], "words": q8(V), "ayahs": q8(AV)})
print("vocab", len(vocab))
