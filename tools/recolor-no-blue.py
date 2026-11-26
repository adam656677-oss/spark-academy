"""One-off recolour used for the Live Panel redesign: replaces blue, teal, cyan and purple interface colours with
warm graphite, steel, safety amber, run-lamp green and hazard yellow. Physical blues that are real (water and
sky in the well and tank scenes) are kept. Run from the repository root: python3 tools/recolor-no-blue.py"""
import re, colorsys, glob

KEEP = {
    'plc-scenes-well.js': {'#7fa6cf', '#c9d8e6', '#e8edf2', '0x3aa0ff', '0x0c3a6a', '0x0e4b8a', '0x8fd3ff',
                           '0x3fa9ff', '#cfeaff', '0x2f6fbf'},
    'plc-scenes-d.js': {'0x9fd4ff', '0x2aa8ff', '0x0a5a9a', '0x8fdcff', '0x6fd0ff'},
}
PAT = re.compile(r'(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|0x[0-9a-fA-F]{6}\b)')


def parse(c):
    h = c.lower().replace('#', '').replace('0x', '')
    if len(h) == 3:
        h = ''.join(x * 2 for x in h)
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def fmt(rgb, like):
    hx = ''.join('%02x' % round(max(0, min(1, v)) * 255) for v in rgb)
    return ('0x' + hx) if like.startswith('0x') else ('#' + hx)


def remap(c):
    r, g, b = parse(c)
    H, L, S = colorsys.rgb_to_hls(r, g, b)
    H *= 360
    if not (158 <= H <= 290 and S > 0.18):
        return c
    if L < 0.2:
        nh, ns, nl = 28, min(S, 0.12), L
    elif L < 0.5 and S < 0.5:
        nh, ns, nl = 30, 0.07, L
    elif L >= 0.78:
        nh, ns, nl = 38, min(S, 0.3), L
    elif S < 0.45:
        nh, ns, nl = 34, 0.12, L
    elif H < 200:
        nh, ns, nl = 140, min(S, 0.8), L
    elif H < 255:
        nh, ns, nl = 30, S, L
    else:
        nh, ns, nl = 48, S, L
    return fmt(colorsys.hls_to_rgb(nh / 360, nl, ns), c)


files = [f for f in glob.glob('*.js') + glob.glob('*.css') + glob.glob('*.html') + glob.glob('*.svg')
         if not f.startswith('tests')]
changed = 0
for f in files:
    src = open(f, encoding='utf8').read()
    keep = KEEP.get(f, set())
    out = PAT.sub(lambda m: m.group(1) if m.group(1).lower() in keep else remap(m.group(1)), src)
    if out != src:
        changed += 1
        open(f, 'w', encoding='utf8').write(out)
print('files changed', changed)
