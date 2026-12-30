"""Puts the opening into a built page, right after <body>. python3 scripts/opening.py <index.html>"""
import sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent; p = Path(sys.argv[1]); t = p.read_text()
o = (R / "web/opening.html").read_text().replace("@GRAINS@", (R / "web/grains.txt").read_text())
p.write_text(t.replace("<body>", "<body>" + o, 1).replace('<div id="w">Opening Quran Ultra</div>', ""))
