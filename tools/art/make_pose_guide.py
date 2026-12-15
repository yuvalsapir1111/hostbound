# Draws assets/hosts/templates/pose_guide.png: the 1536x2304 host sheet grid with a stick-figure pose in every
# animation frame, so frame-by-frame art (painted by hand or by an image tool) lines up with the game.
# Run: python3 tools/art/make_pose_guide.py   (needs Pillow)
import math, os
from PIL import Image, ImageDraw, ImageFont

CW, CH, COLS, ROWS = 256, 384, 6, 6
FEET, CX, TOP = 372, 128, 72          # soles row, centre line, top of head (300 px tall)
THIGH, SHIN, UPPER, FORE = 74, 72, 56, 54
HIP_Y, SHOULDER_UP, NECK, HEAD_R = FEET - THIGH - SHIN, 80, 14, 30

def font(n):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
F_S, F_B = font(13), font(17)

def v(deg, L):  # angle from straight down; positive swings forward (to the right)
    r = math.radians(deg); return (L * math.sin(r), L * math.cos(r))

def pose(p):
    """p: dict of angles. Returns named points (cell coords) before any whole-body rotation."""
    dy, lean = p.get('dy', 0), p.get('lean', 0)
    hip = (CX + p.get('dx', 0), HIP_Y + dy)
    pts = {'hip': hip}
    for side in ('near', 'far'):
        t = p[side + 'Thigh']; s = t + p.get(side + 'Knee', 0)
        k = (hip[0] + v(t, THIGH)[0], hip[1] + v(t, THIGH)[1]); pts[side + 'Knee'] = k
        f = (k[0] + v(s, SHIN)[0], k[1] + v(s, SHIN)[1]); pts[side + 'Foot'] = f
    up = v(180 - lean, SHOULDER_UP)  # spine goes up, leaning forward with +lean
    sh = (hip[0] + up[0], hip[1] + up[1]); pts['shoulder'] = sh
    nk = v(180 - lean - p.get('headTilt', 0), NECK + HEAD_R)
    pts['head'] = (sh[0] + nk[0], sh[1] + nk[1])
    for side in ('near', 'far'):
        a = p[side + 'Arm'] - lean; b = a + p.get(side + 'Elbow', 0)
        e = (sh[0] + v(a, UPPER)[0], sh[1] + v(a, UPPER)[1]); pts[side + 'Elbow'] = e
        h = (e[0] + v(b, FORE)[0], e[1] + v(b, FORE)[1]); pts[side + 'Hand'] = h
        pts[side + 'HandDir'] = b
    return pts

def rotate(pts, pivot, deg):
    r = math.radians(deg); c, s = math.cos(r), math.sin(r)
    out = {}
    for k, q in pts.items():
        if k.endswith('Dir'): out[k] = q - deg; continue
        x, y = q[0] - pivot[0], q[1] - pivot[1]; out[k] = (pivot[0] + x * c - y * s, pivot[1] + x * s + y * c)
    return out

STAND = dict(nearThigh=4, farThigh=-4, nearArm=10, nearElbow=30, farArm=-6, farElbow=12)
def P(**kw): d = dict(STAND); d.update(kw); return d

ROWS_SPEC = []
# idle: breathing
ROWS_SPEC.append(('IDLE  4 frames @ 6 fps, loops', [
    (P(), 'standing'), (P(dy=-2, nearArm=12), 'chest rises'), (P(dy=-3, nearArm=13, dx=-2), 'chest high, weight back'), (P(dy=-1), 'settling')]))
# walk
walk = []
names = ['near foot fwd, planted', 'passing (near swings back)', 'far foot reaching', 'far foot fwd, planted', 'passing (far swings back)', 'near foot reaching']
for i in range(6):
    c = math.cos(2 * math.pi * i / 6); sn = math.sin(2 * math.pi * i / 6)
    near, far = 26 * c, -26 * c
    walk.append((P(nearThigh=near, farThigh=far, nearKnee=-38 * max(0, -sn) - 6, farKnee=-38 * max(0, sn) - 6,
                   nearArm=-22 * c + 8, nearElbow=28, farArm=22 * c, farElbow=18, dy=-5 * abs(sn), lean=6), names[i]))
ROWS_SPEC.append(('WALK  6 frames @ 10 fps, loops', walk))
# attack (weapon in the near hand)
st = dict(nearThigh=20, farThigh=-16, farKnee=-4)
ROWS_SPEC.append(('ATTACK  4 frames, timed to the swing (weapon in NEAR hand)', [
    (P(**st, nearArm=195, nearElbow=40, lean=-8, farArm=20, farElbow=40, weapon=200), 'wind-up: weapon high behind head'),
    (P(**st, nearArm=100, nearElbow=-5, lean=4, farArm=-20, weapon=110), 'swing: arm level'),
    (P(**st, nearArm=45, nearElbow=-15, lean=16, dy=6, farArm=-30, weapon=60), 'hit: arm down+fwd, lean in'),
    (P(**st, nearArm=20, nearElbow=25, lean=6, dy=2, weapon=30), 'recover')]))
# cast (far hand reaches)
ROWS_SPEC.append(('CAST  3 frames @ 8 fps, loops (FAR hand reaches, green glow at mouth+eyes)', [
    (P(nearThigh=14, farThigh=-10, farArm=80, farElbow=8, nearArm=12, lean=-6, headTilt=-12, glow=1), 'hand thrust out'),
    (P(nearThigh=14, farThigh=-10, farArm=86, farElbow=4, nearArm=12, lean=-9, headTilt=-18, glow=2), 'straining'),
    (P(nearThigh=14, farThigh=-10, farArm=92, farElbow=0, nearArm=12, lean=-12, headTilt=-24, glow=3), 'straining harder')]))
# hurt
ROWS_SPEC.append(('HURT  2 frames @ 6 fps, loops', [
    (P(lean=26, dy=8, nearKnee=-10, farKnee=-10, nearArm=30, nearElbow=105, farArm=10, farElbow=60), 'hunched, hand to gut'),
    (P(lean=-18, headTilt=-25, nearThigh=-14, farThigh=12, dx=-8, nearArm=-30, nearElbow=20, farArm=-40, farElbow=30), 'staggered back, head thrown back')]))
# death
d1 = P(dy=26, nearThigh=34, farThigh=24, nearKnee=-70, farKnee=-60, lean=10, nearArm=10, farArm=5)
d2 = P(dy=72, nearThigh=8, farThigh=4, nearKnee=-98, farKnee=-94, lean=8, nearArm=5, nearElbow=10, farArm=0)
ROWS_SPEC.append(('DEATH  4 frames @ 8 fps, holds the last', [
    (d1, 'knees buckle'), (d2, 'on the knees'), (dict(d2, lean=50, headTilt=-10, nearArm=90, farArm=100, nearElbow=0, farElbow=0), 'falling forward, hands out'),
    (P(rot=88, pivot='hip', nearThigh=36, farThigh=22, nearKnee=-70, farKnee=-20, lean=0, headTilt=-20, nearArm=165, farArm=175, nearElbow=-40, farElbow=-40, flat=True), 'face-down on the ground')]))

NEAR, FAR, BODY, WEAP = (240, 140, 40), (70, 120, 200), (200, 200, 200), (230, 60, 60)
img = Image.new('RGBA', (CW * COLS, CH * ROWS), (0, 0, 0, 0))
g = ImageDraw.Draw(img)

def line(a, b, c, w=7): g.line([a, b], fill=c, width=w); g.ellipse([b[0] - 4, b[1] - 4, b[0] + 4, b[1] + 4], fill=c)

for r, (title, frames) in enumerate(ROWS_SPEC):
    for col in range(COLS):
        ox, oy = col * CW, r * CH
        used = col < len(frames)
        g.rectangle([ox, oy, ox + CW - 1, oy + CH - 1], outline=(90, 90, 90, 255) if used else (60, 30, 30, 255), width=1)
        if not used:
            g.line([ox, oy, ox + CW, oy + CH], fill=(60, 30, 30, 255)); g.text((ox + 70, oy + 180), 'leave empty', font=F_S, fill=(120, 60, 60, 255)); continue
        # guides
        g.line([ox, oy + FEET, ox + CW, oy + FEET], fill=(60, 200, 90, 255), width=1)
        g.line([ox + CX, oy, ox + CX, oy + CH], fill=(60, 200, 90, 120), width=1)
        g.line([ox, oy + TOP, ox + CW, oy + TOP], fill=(230, 150, 40, 200), width=1)
        p, label = frames[col]
        pts = pose(p)
        if p.get('rot'):
            piv = pts[p.get('pivot', 'nearKnee')]; pts = rotate(pts, piv, p['rot'])
            if p.get('flat'):  # rest the body on the ground line
                low = max([q[1] for k, q in pts.items() if not k.endswith('Dir')] + [pts['head'][1] + HEAD_R - 6]); sh = FEET - 8 - low
                xs = [q[0] for k, q in pts.items() if not k.endswith('Dir')] + [pts['head'][0] + HEAD_R + 4]; sx = CX - (min(xs) + max(xs)) / 2
                pts = {k: (q if k.endswith('Dir') else (q[0] + sx, q[1] + sh)) for k, q in pts.items()}
        T = lambda q: (ox + q[0], oy + q[1])
        # far limbs first, then body, then near limbs (the draw order the game uses)
        for a, b in (('hip', 'farKnee'), ('farKnee', 'farFoot'), ('shoulder', 'farElbow'), ('farElbow', 'farHand')): line(T(pts[a]), T(pts[b]), FAR)
        line(T(pts['hip']), T(pts['shoulder']), BODY, 12)
        hc = T(pts['head']); g.ellipse([hc[0] - HEAD_R, hc[1] - HEAD_R, hc[0] + HEAD_R, hc[1] + HEAD_R], outline=BODY, width=5)
        # facing marker: the eye/nose side
        g.ellipse([hc[0] + 12 - 4, hc[1] - 4 - 4, hc[0] + 12 + 4, hc[1] - 4 + 4], fill=(90, 255, 120, 255) if p.get('glow') else BODY)
        if p.get('glow'):
            for k in range(p['glow']): g.ellipse([hc[0] + 14 - 8 - k * 6, hc[1] + 8 - 8 - k * 6, hc[0] + 14 + 8 + k * 6, hc[1] + 8 + 8 + k * 6], outline=(90, 255, 120, 180), width=2)
        for a, b in (('hip', 'nearKnee'), ('nearKnee', 'nearFoot'), ('shoulder', 'nearElbow'), ('nearElbow', 'nearHand')): line(T(pts[a]), T(pts[b]), NEAR)
        if p.get('weapon'):
            h = T(pts['nearHand']); dd = p['weapon'] - p.get('lean', 0)  # blade angle from straight down
            tip = (h[0] + v(dd, 120)[0], h[1] + v(dd, 120)[1])
            g.line([h, tip], fill=WEAP, width=5)
        g.text((ox + 6, oy + 4), f'r{r + 1}c{col + 1}', font=F_B, fill=(255, 230, 80, 255))
        g.text((ox + 6, oy + 24), label, font=F_S, fill=(230, 230, 230, 255))
    g.text((CW * len(frames) + 8 + 0, r * CH + 8), title, font=F_S, fill=(255, 200, 120, 255)) if len(frames) < COLS else None

out = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'hosts', 'templates')
os.makedirs(out, exist_ok=True)
img.save(os.path.join(out, 'pose_guide.png'))
# the same grid, empty, to paint on
blank = Image.new('RGBA', img.size, (0, 0, 0, 0)); gb = ImageDraw.Draw(blank)
for r in range(ROWS):
    for col in range(COLS):
        ox, oy = col * CW, r * CH
        gb.rectangle([ox, oy, ox + CW - 1, oy + CH - 1], outline=(90, 90, 90, 255))
        gb.line([ox, oy + FEET, ox + CW, oy + FEET], fill=(60, 200, 90, 255)); gb.line([ox + CX, oy, ox + CX, oy + CH], fill=(60, 200, 90, 120)); gb.line([ox, oy + TOP, ox + CW, oy + TOP], fill=(230, 150, 40, 200))
blank.save(os.path.join(out, 'grid_guides.png'))
print('ok')
