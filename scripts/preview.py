"""Turns a web export into a folder that works from any address: python3 scripts/preview.py dist preview [live]"""
import re, shutil, sys
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2]); live = len(sys.argv) > 3 and sys.argv[3] == "live"; shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)
for f in ("metadata.json", "favicon.ico"): (out / f).unlink(missing_ok=True)
names = {}
for i, p in enumerate(sorted((out / "assets").rglob("*.*"))):  # flat, plain names
    n = f"a/{i}{p.suffix}"; names["/" + str(p.relative_to(out))] = n; (out / "a").mkdir(exist_ok=True); p.rename(out / n)
shutil.rmtree(out / "assets")
def fix(t):
    for old, new in names.items(): t = t.replace(f'"{old}"', f'(self.__B+"{new}")')
    return t.replace('"/_expo/', 'self.__B+"_expo/').replace("`/${", "`${self.__B}${")
for p in (out / "_expo").rglob("*.js"): p.write_text(fix(p.read_text()))
js = {str(p.relative_to(out)): f"j/{i}.js" for i, p in enumerate(sorted((out / "_expo").rglob("*.js")))}; (out / "j").mkdir()
for old, new in js.items():
    t = (out / old).read_text()
    for a, b in js.items(): t = t.replace(a, b)
    (out / new).write_text(t)
shutil.rmtree(out / "_expo")
html = (out / "index.html").read_text(); scripts = [js[s] for s in re.findall(r'<script src="/([^"]+)"', html)]
about = "Quran Ultra: read the 604-page Madinah mushaf, listen with word-by-word highlighting, search by meaning, study tafsir and word roots, memorise, and see prayer times." if live else "A working preview of Quran Ultra, a mobile Quran app in black and gold. Opens with the name forming from gold dust, then lets you read the 604-page mushaf, search by word or meaning, explore word roots, memorise and see prayer times. Recitations and tafsir load only in the installed app."
tag = "description" if live else "claude:search"
(out / ".nojekyll").touch() if live else None
(out / "index.html").write_text(f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Quran Ultra</title>
<meta name="{tag}" content="{about}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,#root{{height:100%;margin:0;background:#050506}}body{{overflow:hidden}}#root{{display:flex;flex:1}}#w{{position:fixed;inset:0;display:grid;place-items:center;color:#8A857A;font:15px system-ui,sans-serif;text-align:center;padding:24px}}</style></head>
<body><div id="w">Opening Quran Ultra</div><div id="root"></div>
<script>self.__B=new URL('./',location.href.split('#')[0].split('?')[0]).href;
try{{localStorage.setItem('_t','1');localStorage.removeItem('_t')}}catch(e){{const m=new Map();Object.defineProperty(window,'localStorage',{{value:{{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}}})}}
try{{history.replaceState(null,'','/')}}catch(e){{}}
new MutationObserver((r,o)=>{{o.disconnect()}}).observe(document.getElementById('root'),{{childList:true}});
addEventListener('error',e=>{{if(!document.getElementById('root').childElementCount&&self.__ready)self.__ready()}});
for(const s of {scripts}){{const e=document.createElement('script');e.src=self.__B+s;e.async=false;document.body.append(e)}}</script></body></html>""")
import subprocess
subprocess.run([sys.executable, str(Path(__file__).with_name('opening.py')), str(out / 'index.html')], check=True)
