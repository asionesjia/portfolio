"""Embeds the parts of Inter the page needs into public/index.html.

Run after adding or renaming a work:
uv run --no-project --with fonttools --with brotli python font/embed.py
"""
import base64, html, io, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = pathlib.Path(__file__).parent
page = root.parent / "public/index.html"
source = page.read_text()
names = html.unescape("".join(re.findall(r'<a href="#\w+"[^>]*>([^<]+)</a>', source)))


def cut(text, weight):
    font = TTFont(root / "inter-latin.woff2")
    options = subset.Options(hinting=False, layout_features=["kern", "tnum"], name_IDs=[0, 13, 14])
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    font = instancer.instantiateVariableFont(font, {"wght": weight})
    font.flavor = "woff2"
    out = io.BytesIO()
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    return f'@font-face {{ font-family: Inter; font-weight: {weight}; src: url(data:font/woff2;base64,{data}); }}\n'


faces = cut("".join(map(chr, range(32, 127))) + "’‘“”–—…·", 400) + cut(names, 600)
source, count = re.subn(r"(/\* font \*/\n).*?(/\* end font \*/)", lambda m: m[1] + faces + m[2], source, flags=re.S)
assert count == 1
page.write_text(source)
print(len(faces), "bytes for", "".join(sorted(set(names))))
