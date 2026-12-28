import { walkable, W, H } from './world.js';

// Fast binary-heap A* pathfinder with nearest-walkable snap & line-of-sight smoothing.
// Prevents main-thread stalls when clicking far across the 4096x4096 yard or on blocked buildings/water.
function snapTarget(scene, b) {
  if (walkable(scene, b.x, b.y)) return b;
  const maxR = scene === 'yard' ? 96 : 45;
  const step = scene === 'yard' ? 12 : 5;
  for (let r = step; r <= maxR; r += step) {
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI) / 8;
      const nx = b.x + Math.cos(ang) * r,
        ny = b.y + Math.sin(ang) * r;
      if (walkable(scene, nx, ny)) return { x: nx, y: ny };
    }
  }
  return b;
}

export function route(scene, a, rawB) {
  const b = snapTarget(scene, rawB);
  const step = scene === 'yard' ? 12 : 5,
    cols = Math.ceil(W / step),
    rows = Math.ceil(H / step),
    size = cols * rows;
  const id = ({ x, y }) => Math.round(y / step) * cols + Math.round(x / step),
    point = (i) => ({ x: (i % cols) * step, y: Math.floor(i / cols) * step });
  const line = (u, v) => {
    const n = Math.ceil(Math.hypot(v.x - u.x, v.y - u.y) / 4);
    for (let i = 1; i <= n; i++)
      if (!walkable(scene, u.x + ((v.x - u.x) * i) / n, u.y + ((v.y - u.y) * i) / n)) return false;
    return true;
  };
  if (line(a, b)) return [b];

  const startId = id(a);
  if (startId <= 0 || startId >= size) return [];

  const gScore = new Float32Array(size).fill(Infinity);
  const prev = new Int32Array(size);
  const walkCache = new Uint8Array(size);
  gScore[startId] = 0;
  prev[startId] = -1;

  // Min-heap of [nodeId, fScore] stored in parallel arrays for zero GC overhead.
  const heapN = [startId],
    heapF = [Math.hypot(a.x - b.x, a.y - b.y)];
  const push = (node, f) => {
    let i = heapN.length;
    heapN.push(node);
    heapF.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= f) break;
      heapN[i] = heapN[p];
      heapF[i] = heapF[p];
      i = p;
    }
    heapN[i] = node;
    heapF[i] = f;
  };
  const pop = () => {
    const top = heapN[0],
      lastN = heapN.pop(),
      lastF = heapF.pop();
    if (heapN.length) {
      let i = 0,
        len = heapN.length;
      while (true) {
        let l = (i << 1) + 1,
          r = l + 1,
          best = i;
        if (l < len && heapF[l] < lastF) best = l;
        if (r < len && heapF[r] < (best === i ? lastF : heapF[best])) best = r;
        if (best === i) break;
        heapN[i] = heapN[best];
        heapF[i] = heapF[best];
        i = best;
      }
      heapN[i] = lastN;
      heapF[i] = lastF;
    }
    return top;
  };

  const dirs = [
    [1, 0, step],
    [-1, 0, step],
    [0, 1, step],
    [0, -1, step],
    [1, 1, step * 1.414],
    [1, -1, step * 1.414],
    [-1, 1, step * 1.414],
    [-1, -1, step * 1.414],
  ];

  let bestDist = Infinity,
    finish = startId,
    expanded = 0;
  const maxNodes = scene === 'yard' ? 10000 : 3200;

  while (heapN.length && expanded++ < maxNodes) {
    const cur = pop();
    const cx = cur % cols,
      cy = Math.floor(cur / cols);
    const pos = cur === startId ? a : { x: cx * step, y: cy * step };
    const d = Math.hypot(pos.x - b.x, pos.y - b.y);
    if (d < bestDist) {
      bestDist = d;
      finish = cur;
    }
    if (d < step * 1.4 && line(pos, b)) {
      finish = cur;
      break;
    }
    const baseG = gScore[cur];
    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx <= 0 || nx >= cols - 1 || ny <= 0 || ny >= rows - 1) continue;
      const m = ny * cols + nx;
      const ng = baseG + cost;
      if (ng >= gScore[m]) continue;
      if (!walkCache[m]) walkCache[m] = walkable(scene, nx * step, ny * step) ? 1 : 2;
      if (walkCache[m] === 2) continue;
      // Diagonal corner check: avoid clipping through solid corners.
      if (dx && dy) {
        const m1 = cy * cols + nx,
          m2 = ny * cols + cx;
        if (!walkCache[m1]) walkCache[m1] = walkable(scene, nx * step, cy * step) ? 1 : 2;
        if (!walkCache[m2]) walkCache[m2] = walkable(scene, cx * step, ny * step) ? 1 : 2;
        if (walkCache[m1] === 2 || walkCache[m2] === 2) continue;
      }
      gScore[m] = ng;
      prev[m] = cur;
      push(m, ng + Math.hypot(nx * step - b.x, ny * step - b.y));
    }
  }

  if (finish === startId) return [];
  const result = [];
  if (line(point(finish), b)) result.push(b);
  for (let k = finish; k !== startId && k > 0; k = prev[k]) result.push(point(k));
  const path = [];
  let pos = a;
  while (result.length) {
    let index = 0;
    while (index < result.length - 1 && !line(pos, result[index])) index++;
    pos = result[index];
    path.push(pos);
    result.length = index;
  }
  return path;
}
