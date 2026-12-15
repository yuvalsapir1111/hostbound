# Turns generated host sheets (black background, any size with the 6x6 grid) into game-ready layers:
# black background -> transparent, scaled to 1536x2304, and shifted per build so the feet sit on row 372 and the
# body is centred on x=128 in every cell (all sheets of one build move together, so the pieces stay on the body).
# Usage: python3 tools/art/import_sheets.py MAPPING.json SRC_DIR OUT_DIR
#   MAPPING.json: { "broad_body": "g01.png", "broad_hauberk": "g03.png", ..., "wsheet_maul": "g64.png" }
#   wsheet_* (weapon animation sheets) are aligned with the broad build.
import json, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

W, H, CW, CH, FEET, CX = 1536, 2304, 256, 384, 372, 128

def key(path, weapon=False):
    im = Image.open(path).convert('RGB').resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    m = a.max(axis=2)
    if weapon:  # weapon sheets: repaint human-pink hands in host skin, and drop cell frame lines
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        skin = (r > 115) & (r - b > 30) & (g > 70) & (r - g > 12) & (r - g < 85) & (g - b > 5)
        if os.environ.get('HAND') == 'keep': skin[:] = False  # sheets painted with the host's own grey hand: keep it
        # text labels Gemini sometimes writes in a cell's top-left corner ("Idle", "Walk"): small bright islands there go
        lab_t, n_t = ndimage.label(ndimage.binary_dilation(m > 150, iterations=2))
        for i_t, sl in enumerate(ndimage.find_objects(lab_t) if n_t else []):
            if sl is None: continue
            y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
            if y0 // CH == (y1 - 1) // CH and x0 // CW == (x1 - 1) // CW and y1 - y0 < 50 and y0 % CH < 50 and x0 % CW < 140 and x0 % CW + (x1 - x0) < 160:
                a = a.copy(); a[sl][lab_t[sl] == i_t + 1] = 0
        m = a.max(axis=2)
        skin = ndimage.binary_closing(ndimage.binary_opening(skin, iterations=1), iterations=3)
        lab, n = ndimage.label(skin)
        if n: skin = np.isin(lab, np.where(ndimage.sum(skin, lab, range(1, n + 1)) > 150 * (W / 832) ** 2)[0] + 1)  # hands, not specks on wood
        # keep only the fist on the grip: painted forearms reach away from the body's own arm and look detached
        # (the weapon = lit pixels that are not the hand nor the hand's own ink outline)
        grip = ~ndimage.binary_dilation(skin, iterations=6) & (m >= 45)
        keep = skin & (ndimage.distance_transform_edt(~grip) <= 22)
        lost = skin & ~keep
        skin = keep
        a = a.copy(); a[ndimage.binary_dilation(lost, iterations=5) & ~ndimage.binary_dilation(keep, iterations=2) & ~grip] = 0  # the cut-away arm and its outline go
        # repaint the hands in the host's own grey-green skin (same shading), so the host is seen holding the weapon
        tone = np.array([122, 135, 105], np.float32)
        v = a.max(axis=2).astype(np.float32)
        if os.environ.get('HAND') == 'paint':  # (tried: a grey fist on the grip reads as a stray hand, so by default it goes)
            a = a.copy(); a[skin] = np.clip(tone * (v[skin] / 175.0)[:, None], 0, 255).astype(np.int16)
            hand = np.zeros_like(skin)
        else:
            hand = ndimage.binary_dilation(skin | lost, iterations=3) & ~grip
        border = np.zeros_like(m, bool)
        for r_ in range(7): border[max(0, r_ * CH - 5):r_ * CH + 5] = True
        for c_ in range(7): border[:, max(0, c_ * CW - 5):c_ * CW + 5] = True
        a = a.copy(); a[hand | border] = 0; m = a.max(axis=2)
    dark = m < 20
    lab, _ = ndimage.label(dark)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    # every cell border too: each frame's background touches its own cell edges
    for r in range(1, 6): edge |= set(np.unique(lab[r * CH])); 
    for c in range(1, 6): edge |= set(np.unique(lab[:, c * CW]))
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    # soft edge: pixels next to the background fade by brightness, the rest stay solid
    near = ndimage.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.full(m.shape, 255, np.float32)
    alpha[bg] = 0
    alpha[near] = np.clip((m[near] - 14) * 10, 0, 255)
    # drop specks: small islands far from any figure
    solid = alpha > 40
    lab2, n = ndimage.label(solid)
    if n:
        sizes = ndimage.sum(solid, lab2, range(1, n + 1))
        tiny = np.isin(lab2, np.where(sizes < 30)[0] + 1)
        alpha[tiny] = 0
    rgba = np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)])
    return Image.fromarray(rgba, 'RGBA')

def feet_and_centre(img):
    a = np.asarray(img)[:, :, 3] > 60
    feet, xs = [], []
    for r, n in ((0, 4), (1, 6)):  # idle and walk rows
        for c in range(n):
            cell = a[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW]
            rows = np.where(cell.any(axis=1))[0]
            if len(rows): feet.append(rows.max())
            cols = np.where(cell.any(axis=0))[0]
            if len(cols): xs.append((cols.min() + cols.max()) / 2)
    return float(np.median(feet)), float(np.median(xs))

def shift(img, dx, dy):
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    # move every cell's contents inside its own cell
    for r in range(6):
        for c in range(6):
            box = (c * CW, r * CH, (c + 1) * CW, (r + 1) * CH)
            cell = img.crop(box)
            moved = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); moved.alpha_composite(cell, (0, 0)) if False else moved.paste(cell, (int(round(dx)), int(round(dy))), cell)
            out.paste(moved, box[:2])
    return out

def main(mapping, src, out):
    M = json.load(open(mapping))
    os.makedirs(out, exist_ok=True)
    offs = {}
    for build in ('broad', 'lean', 'robed'):
        if f'{build}_body' in M:
            body = key(os.path.join(src, M[f'{build}_body']))
            f, x = feet_and_centre(body)
            offs[build] = (CX - x, FEET - f)
            print(build, 'feet', f, 'centre', x, '-> shift', offs[build])
    for name, file in M.items():
        build = name.split('_')[0]
        dx, dy = offs.get(build, offs.get('broad', (0, 0)))
        img = shift(key(os.path.join(src, file), weapon='_wsheet_' in name), dx, dy)
        img.save(os.path.join(out, name + '.webp'), 'WEBP', quality=88, method=6)
        print('wrote', name)

if __name__ == '__main__':
    main(*sys.argv[1:4])
