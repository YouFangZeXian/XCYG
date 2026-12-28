// Orthographic software renderer. Ground plane axes are perpendicular in world space.
export const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export let ctx,
  cos = 0.8660254,
  sin = 0.5,
  tilt = 0.54,
  lift = Math.sqrt(1 - tilt * tilt);
let seed = 12;
export function use(canvas, angle = 30) {
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  cos = Math.cos((angle * Math.PI) / 180);
  sin = Math.sin((angle * Math.PI) / 180);
  seed = 183;
}
export function srand(i) {
  seed = i | 0;
}
export function rnd(n = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 4294967296) * n;
}
export const pick = (arr) => arr[Math.floor(rnd(arr.length))];
export const p = (x, y, z = 0) => [cos * x - sin * y, tilt * (sin * x + cos * y) - lift * z];
export const inv = (u, v) => [u * cos + (v * sin) / tilt, (v * cos) / tilt - u * sin];
export function poly(c, points, stroke, width = 1) {
  ctx.beginPath();
  for (const a of points) ctx.lineTo(...a);
  ctx.closePath();
  if (c) {
    ctx.fillStyle = c;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
export const face = (c, ...points) =>
  poly(
    c,
    points.map((q) => p(...q)),
  );
export function line(c, w, ...a) {
  ctx.beginPath();
  for (const q of a) ctx.lineTo(...p(...q));
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.stroke();
}
export function rect(c, x, y, w, h) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function oval(c, x, y, a, b) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  ctx.fill();
}
export function disc(c, x, y, r, z = 0) {
  oval(c, ...p(x, y, z), r, r * tilt);
}
export const flat = (c, x, y, w, d, z = 0) =>
  face(c, [x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]);
export function box(x, y, z, w, d, h, top, front, side = front) {
  const X = x + w,
    Y = y + d,
    Z = z + h,
    fx = sin > 0 ? X : x,
    fy = cos > 0 ? Y : y;
  face(front, [x, fy, z], [X, fy, z], [X, fy, Z], [x, fy, Z]);
  face(side, [fx, y, z], [fx, Y, z], [fx, Y, Z], [fx, y, Z]);
  flat(top, x, y, w, d, Z);
}
export function words(str, x, y, z, size, color, vertical = false) {
  ctx.save();
  ctx.translate(...p(x, y, z));
  ctx.transform(vertical ? -sin : cos, (vertical ? cos : sin) * tilt, 0, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px PingFang SC, Microsoft YaHei, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, 0, 0);
  ctx.restore();
}
export function tiles(x, y, w, d, s = 24, palette = ['#e4dfc9', '#eee7d2', '#f0e9d6', '#eae4cf']) {
  flat('#c2bfac', x, y, w, d);
  for (let i = 0; i < w; i += s)
    for (let j = 0; j < d; j += s) {
      flat(pick(palette), x + i + 0.5, y + j + 0.5, Math.min(w - i, s) - 1, Math.min(d - j, s) - 1);
    }
}
export function to(x, y, fn, z = 0) {
  ctx.save();
  ctx.translate(...p(x, y, z));
  fn();
  ctx.restore();
}
export function sprite(canvas, x, y) {
  ctx.drawImage(canvas, Math.round(x), Math.round(y));
}
