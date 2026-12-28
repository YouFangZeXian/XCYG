import { cv, use, p, rect, rnd, pick } from './paint.js';
import { nav, point } from './world.js';
const base = new Image();
base.src = './campus.png';
await base.decode();

function insidePoly(x, z, poly) {
  let b = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, c] = poly[i],
      [u, v] = poly[j];
    if (c > z !== v > z && x < ((u - a) * (z - c)) / (v - c) + a) b = !b;
  }
  return b;
}

// Match the 3D campus botanical partition: golden Ginkgo along the Gate-to-Library central avenue,
// and lush green campus trees everywhere else (no cherry or London plane).
function isGinkgoAxis(x, z, h) {
  if (h < 3.2) return false;
  if (z >= 294 && z <= 332 && Math.abs(Math.abs(x - 135.9) - 17.0) < 2.6) return true;
  if (z >= 205 && z <= 270 && x >= 122 && x <= 150) return true;
  if (z >= 85 && z < 205 && ((x >= 114 && x <= 122) || (x >= 150 && x <= 158))) return true;
  return false;
}

function cleanPixelTree(x, z, h, buildings) {
  // Align with 3D tree wall-clearance fixes so sprites never clip over gate wings or dorm roofs.
  if (z >= 333 && z <= 362 && (Math.abs(x - 101.9) < 1.2 || Math.abs(x - 169.9) < 1.2)) {
    const west = x < 135.9;
    const edge = z < 340 ? (west ? 97.9 : 173.9) : z < 352 ? (west ? 100.1 : 171.7) : west ? 102.3 : 169.5;
    x = west ? Math.min(x, edge - 1.15) : Math.max(x, edge + 1.15);
  }
  if (z >= 112 && z <= 198 && Math.abs(x - 154.96) < 1.0) x = 152.35;
  if (z >= 192 && z <= 199 && Math.abs(x - 116.84) < 1.0) x = 119.15;
  for (const poly of buildings) {
    if (insidePoly(x, z, poly)) return null;
  }
  return [x, z, h];
}

// A tile-sized palette sprite is cached for each tree variant, and fades at the player's depth.
function canopy(hue, shape) {
  const img = cv(50, 61);
  use(img, 0);
  const palette = [
    ['#215550', '#26725a', '#499655', '#83bc54', '#cbdb68'],
    ['#275557', '#267662', '#3c9a73', '#62bc70', '#a2d96c'],
    ['#8d5d24', '#c28624', '#e5ae2d', '#f7cf48', '#fff08d'], // Golden Ginkgo biloba (银杏)
  ][hue];
  const blob = (x, y, r, c) => {
    for (let j = -r; j <= r; j++) {
      const w = Math.round(Math.sqrt(r * r - j * j) * 1.09 + rnd(1.3));
      rect(c, x - w, y + j, 2 * w + 1, 1);
    }
  };
  for (let i = 0; i < 6; i++) rect('#27384932', 13 + i, 51 + i, 30 - i * 3, 1);
  rect('#463334', 22, 30, 6, 22);
  rect('#8f583a', 23, 30, 3, 20);
  rect('#d49550', 23, 36, 1, 12);
  const groups =
    hue === 2
      ? [
          [24, 31, 11],
          [32, 26, 9],
          [16, 26, 9],
          [24, 20, 12],
          [29, 14, 8],
          [18, 14, 8],
          [24, 8, 7],
        ]
      : [
          [24, 30, 13],
          [34, 27, 10],
          [14, 26, 10],
          [23, 18, 14],
          [29, 14, 9],
          [16, 16, 8],
          [23, 10, 7],
        ];
  for (const [a, b, r] of groups) {
    const x = a + Math.round(rnd(3)),
      y = b + shape;
    blob(x, y, r, palette[0]);
    blob(x - 1, y - 2, r - 2, palette[1]);
    blob(x - 2, y - 4, r - 4, palette[2]);
    for (let i = 0; i < r * 1.3; i++) {
      const xx = Math.floor(x - r * 0.74 + rnd(r * 1.1)),
        yy = Math.floor(y - r * 0.76 + rnd(r * 0.77));
      rect(pick([palette[2], palette[3], palette[3], palette[4]]), xx, yy, 2 + rnd(3), 1 + rnd(2));
    }
  }
  return img;
}
export function landscape() {
  const sprites = [],
    variants = [canopy(0, 0), canopy(1, 1), canopy(2, -1)];
  const buildings = nav.solid.filter((_, idx) => idx < 28 || idx === 107);
  const source = nav.grove?.length ? nav.grove : nav.trees.map(([x, z]) => [x, 8.16, z, 6, 1.8]);
  for (const [i, t] of source.entries()) {
    const cleaned = cleanPixelTree(t[0], t[2], t[3], buildings);
    if (!cleaned) continue;
    const [x, z, h] = cleaned;
    const [u, v] = p(...point(x, z));
    const ginkgo = isGinkgoAxis(x, z, h);
    const image = variants[ginkgo ? 2 : i % 2];
    sprites.push({ image, u, v, w: 25, h: 52, depth: v });
  }
  // Lily clusters from the lake simulation.
  for (const [x, z, r] of nav.pads) {
    const [u, v] = p(...point(x, z));
    if (((u - 2686) / 136) ** 2 + ((v - 1158) / 112) ** 2 < 1.1) continue;
    const image = cv(32, 16);
    use(image, 0);
    for (let j = 0; j < 9; j++) {
      const a = 14 + (rnd(16) - 8) * r,
        b = 7 + rnd(6) - 3;
      rect('#2e8970', a, b, 5, 3);
      rect('#9bc550', a, b, 4, 2);
    }
    rect('#ff90a5', 15, 5, 4, 3);
    rect('#ffe6c6', 16, 4, 2, 2);
    sprites.push({ image, u, v, w: 16, h: 8, depth: v });
  }
  sprites.sort((a, b) => a.depth - b.depth);
  return { angle: 0, sprites, base, ox: 0, oy: 76, center: [1934, 1200], span: [3760, 2055] };
}
