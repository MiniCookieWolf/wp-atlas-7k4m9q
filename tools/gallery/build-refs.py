# Gallery references: web-sized copies of the concept art (assets-src/concept/**) for the in-game Gallery.
# Writes public/gallery/refs/<group>/<name>.webp (long edge 1600 px), .../thumbs/<name>.webp (360 px) and
# public/gallery/refs.json (titles, tool, date and prompt read from each image's .md sidecar).
# Run: H:/AIGame/_voicegen/venv/Scripts/python tools/gallery/build-refs.py   (any Python with Pillow works)
import json, os, re
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(R, 'assets-src', 'concept')
OUT = os.path.join(R, 'public', 'gallery', 'refs')
GROUPS = [('linda', 'Linda'), ('vixen', 'Vixen'), ('portraits', 'Comms portraits'), ('pilot', 'Pilot'),
          ('omnibus', 'The Omnibus'), ('rooms', 'Rooms'), ('zones', 'Interior zones')]
SKIP = {'vixen-reference.jpg'}  # outside input reference, not project art


def sidecar(group, stem):
    for name in (stem, stem.rsplit('-', 1)[0], group):
        p = os.path.join(SRC, group, name + '.md')
        if os.path.exists(p):
            return open(p, encoding='utf-8').read()
    return ''


def field(md, label):
    m = re.search(r'\*\*' + label + r':\*\*\s*([^\n]+)', md)
    return m.group(1).replace('`', '').strip() if m else None


def prompt_for(md, stem):
    blocks = re.findall(r'```text\n(.*?)```', md, re.S)
    if not blocks:
        return None
    if len(blocks) > 1:  # zone specs hold a mood and a layout prompt
        kind = stem.rsplit('-', 1)[-1]
        for b in blocks:
            pre = md[:md.index(b)][-300:].lower()
            if kind in pre:
                return b.strip()
    return blocks[0].strip()


def title(stem):
    t = stem.replace('_', ' ').replace('-', ' · ', 1).replace('-', ' ')
    return t[:1].upper() + t[1:]


items = []
for group, label in GROUPS:
    d = os.path.join(SRC, group)
    if not os.path.isdir(d):
        continue
    for f in sorted(os.listdir(d)):
        if not f.lower().endswith(('.png', '.jpg', '.webp')) or f in SKIP:
            continue
        stem = os.path.splitext(f)[0]
        img = Image.open(os.path.join(d, f)).convert('RGB')
        w, h = img.size
        os.makedirs(os.path.join(OUT, group, 'thumbs'), exist_ok=True)
        big = img.copy(); big.thumbnail((1600, 1600), Image.LANCZOS)
        big.save(os.path.join(OUT, group, stem + '.webp'), 'WEBP', quality=80, method=6)
        th = img.copy(); th.thumbnail((360, 360), Image.LANCZOS)
        th.save(os.path.join(OUT, group, 'thumbs', stem + '.webp'), 'WEBP', quality=72, method=6)
        md = sidecar(group, stem)
        items.append({'id': f'{group}/{stem}', 'group': group, 'groupTitle': label, 'title': title(stem),
                      'src': f'gallery/refs/{group}/{stem}.webp', 'thumb': f'gallery/refs/{group}/thumbs/{stem}.webp',
                      'width': big.size[0], 'height': big.size[1], 'tool': field(md, r'Tool / Model'),
                      'generated': field(md, 'Generated'), 'prompt': prompt_for(md, stem)})
# Transparent cut-outs of the character art for the voice archive's hero panel. Concept sheets are shot on flat
# studio grey: flood-fill the grey from the borders, then feather the edge.
import numpy as np
from scipy import ndimage

CUTOUTS = [('linda', 'linda-front'), ('vixen', 'vixen-front'), ('omnibus', 'omnibus-front')]
for group, stem in CUTOUTS:
    img = Image.open(os.path.join(SRC, group, stem + '.png')).convert('RGB')
    a = np.asarray(img).astype(np.float32)
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    near = np.linalg.norm(a - bg, axis=2) < 24
    lab, _ = ndimage.label(near)
    edge_labels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    background = np.isin(lab, list(edge_labels))
    alpha = ndimage.gaussian_filter((~background).astype(np.float32), 0.8)
    alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, 'RGBA')
    out = out.crop(out.getbbox())
    out.thumbnail((1200, 1200), Image.LANCZOS)
    os.makedirs(os.path.join(OUT, group, 'cutout'), exist_ok=True)
    out.save(os.path.join(OUT, group, 'cutout', stem + '.webp'), 'WEBP', quality=82, method=6)
print('cutouts:', len(CUTOUTS))

json.dump({'items': items}, open(os.path.join(OUT, '..', 'refs.json'), 'w', encoding='utf-8'), ensure_ascii=False,
          indent=1)
print('gallery refs:', len(items))
