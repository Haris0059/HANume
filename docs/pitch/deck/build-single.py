"""Pack the deck into one self-contained HTML file (images and the demo video inlined).

Run:  python3 build-single.py   ->  FactCheck-Pitch.html  (send it, or present from any laptop, offline)
"""

import base64
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
MIME = {".mp4": "video/mp4", ".png": "image/png"}


def data_uri(rel: str) -> str:
    path = HERE / rel
    return f"data:{MIME[path.suffix]};base64,{base64.b64encode(path.read_bytes()).decode()}"


html = (HERE / "index.html").read_text(encoding="utf-8")
html = re.sub(r'src="(assets/[^"]+\.(?:mp4|png))"', lambda m: f'src="{data_uri(m.group(1))}"', html)
assert 'src="assets/' not in html
out = HERE / "FactCheck-Pitch.html"
out.write_text(html, encoding="utf-8")
print(f"{out.name}: {out.stat().st_size / 1e6:.1f} MB")
