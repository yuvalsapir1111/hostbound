// PARAXITICAL — gesture geometry: which spell a drawn stroke is (classifyStroke), and the line tests the spells use.
import { clamp } from './parts.js';
// ---------- gesture classification ----------
export function classifyStroke(pts) {
  // resample by distance
  const rs = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    acc += d;
    if (acc >= 10) { rs.push(pts[i]); acc = 0; }
  }
  if (rs.length < 3) return null;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const a = pts[0], b = pts[pts.length - 1];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const dur = (b.t - a.t);
  const straight = chord / (len || 1);
  // turning
  let turn = 0;
  for (let i = 2; i < rs.length; i++) {
    const a1 = Math.atan2(rs[i - 1].y - rs[i - 2].y, rs[i - 1].x - rs[i - 2].x);
    const a2 = Math.atan2(rs[i].y - rs[i - 1].y, rs[i].x - rs[i - 1].x);
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    turn += d;
  }
  const absTurn = Math.abs(turn) * 180 / Math.PI;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, cx = 0, cy = 0;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); cx += p.x; cy += p.y; }
  cx /= pts.length; cy /= pts.length;
  const diag = Math.hypot(maxX - minX, maxY - minY);
  if (absTurn >= 560 && diag > 50) return { type: 'spiral', cx, cy };
  if (absTurn >= 270 && chord < diag * 0.45 && diag > 60) return { type: 'circle', cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  // zigzag: the stroke doubles back on itself sideways at least twice, without winding round like a circle
  {
    let rev = 0, lastS = 0, run = 0;
    for (let i = 1; i < rs.length; i++) {
      const dx = rs[i].x - rs[i - 1].x; const s = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
      if (!s) continue;
      if (s !== lastS) { if (lastS && run > 30) rev++; lastS = s; run = 0; }
      run += Math.abs(dx);
    }
    if (run > 30 && rev >= 2 && straight < 0.6 && diag > 70 && absTurn < 270) return { type: 'zigzag', cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }
  if (straight > 0.82 && chord > 80 && dur < 520) {
    const dy = b.y - a.y, dx = b.x - a.x;
    const down = dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.6;
    if (down) return { type: 'swipeDown', a, b };
    if (dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.6) return { type: 'swipeUp', a, b };
    return { type: 'slash', a, b, down: dy > 0 && Math.abs(dy) > Math.abs(dx) };
  }
  return null;
}

export function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
export function segIntersect(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-6) return false;
  const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
