// The GLB origin is (2048,2048) in game coordinates. Five pixels per model metre.
export const nav = await fetch('../nav.json').then((r) => r.json());
export const W = 4096,
  H = 4096,
  unit = 5;
export const point = (x, z) => [W / 2 + x * unit, H / 2 + z * unit];
export function gamePoint(u, v) {
  u -= 754;
  v -= 608;
  return point(0.43892712097 * u - 0.92997467212 * v, 0.78215893044 * u + 0.52187744654 * v);
}
// Index the same rings and 0.7 m trunk footprints as the 3D walking controller.
const bins = new Map(),
  key = (x, z) => Math.floor(x / 12) * 1000 + Math.floor(z / 12);
function index(code, p, margin = 0) {
  const xx = p.map((a) => a[0]),
    zz = p.map((a) => a[1]);
  for (
    let i = Math.floor((Math.min(...xx) - margin) / 12);
    i <= Math.floor((Math.max(...xx) + margin) / 12);
    i++
  )
    for (
      let j = Math.floor((Math.min(...zz) - margin) / 12);
      j <= Math.floor((Math.max(...zz) + margin) / 12);
      j++
    ) {
      const id = i * 1000 + j;
      if (!bins.has(id)) bins.set(id, []);
      bins.get(id).push([code, p]);
    }
}
for (const group of ['water', 'land', 'solid']) for (const ring of nav[group]) index(group, ring);
for (const tree of nav.trees) index('tree', [tree], 0.7);
function inside(x, z, p) {
  let flag = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) flag = !flag;
  }
  return flag;
}
function free(x, z) {
  if (!inside(x, z, nav.boundary)) return false;
  let water = false,
    land = false;
  for (const [kind, p] of bins.get(key(x, z)) || []) {
    if (kind === 'tree') {
      if ((p[0][0] - x) ** 2 + (p[0][1] - z) ** 2 < 0.49) return false;
      continue;
    }
    if (!inside(x, z, p)) continue;
    if (kind === 'solid') return false;
    if (kind === 'land') land = true;
    else water = true;
  }
  return !water || land;
}
function safe(x, z) {
  if (free(x, z)) return point(x, z);
  for (let r = 0.5; r <= 35; r += 0.5)
    for (let i = 0; i < 32; i++) {
      const a = x + r * Math.sin((i * Math.PI) / 16),
        b = z + r * Math.cos((i * Math.PI) / 16);
      if (free(a, b)) return point(a, b);
    }
  throw Error('No landing at ' + [x, z]);
}
export const spawn = safe(129, 100),
  zones = ['高一', '高二', '高三'];
export const buildings = [],
  sites = [];
function add(id, name, position, kind, title, pin = true) {
  const [x, y] = safe(...(typeof position === 'number' ? nav.places[position][1] : position));
  sites.push({ id, kind, name, x, y, title: title || '进入' + name, pin });
  if (!title)
    buildings.push({
      id,
      kind,
      name,
      x,
      y,
      w: kind === 'library' ? 230 : 100,
      h: kind === 'library' ? 135 : 74,
    });
}
add('library', '湖心图书馆', [127.6, 78], 'library');
add('hall', '多功能楼', [160, 290], 'hall');
for (let i = 0; i < 3; i++) {
  add('class' + i, zones[i] + '教学楼', [10, 6, 0][i], 'class');
  add('food' + i, zones[i] + '食堂', 5 - i, 'food');
  add('dorm' + i, zones[i] + '宿舍', [[-224, -220], [197, 120], 14][i], 'dorm');
}
add('cat', '小橘', [136, 99], 'cat', '摸摸小橘', false);
add('plaza', '湖畔步道', [129, 100], 'plaza', '返回步道');
add('track', '大操场', 9, 'track', '跑一圈');
add('gate', '正门', 8, 'gate', '读校史');
add('lake', '湖畔钓点', [100, 66], 'lake', '池畔垂钓');
add('west', '高三小门', 12, 'west', '高三小门');
add('small', '小操场', 11, 'small', '小操场');
export const byId = (id) => sites.find((s) => s.id === id);
export const roomNames = {
  class: '教室',
  library: '阅览室',
  dorm: '我的宿舍',
  hall: '多功能教室',
  food: '一楼餐厅',
  lab: '实验室',
};
export const roomActions = {
  class: '翻开课桌里的信',
  library: '翻翻旧校刊',
  dorm: '布置我的床位',
  hall: '试试钢琴',
  food: '来碗面',
  lab: '点亮星图',
};
export const roomBlocks = { class: [], food: [], dorm: [], library: [], lab: [], hall: [] };
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 3; j++) {
    roomBlocks.class.push([48 + i * 81, 91 + j * 56, 44, 33]);
    if (i !== 2) roomBlocks.food.push([45 + i * 84, 87 + j * 54, 56, 36]);
  }
for (let i = 0; i < 3; i++) roomBlocks.library.push([30, 72 + i * 66, 98, 20], [264, 72 + i * 66, 95, 20]);
roomBlocks.dorm.push([20, 27, 61, 108], [305, 27, 61, 108], [24, 188, 76, 43], [271, 190, 91, 38]);
roomBlocks.hall.push([36, 120, 110, 22], [232, 120, 110, 22], [36, 189, 110, 22], [232, 189, 110, 22]);
roomBlocks.lab.push([26, 89, 104, 36], [244, 89, 104, 36], [26, 180, 104, 36], [244, 180, 104, 36]);
export function walkable(scene, x, y) {
  const outside = scene === 'yard';
  if (outside) return free((x - W / 2) / unit, (y - H / 2) / unit);
  if (x < 15 || x > 370 || y < 36 || y > 263) return false;
  const blocks = roomBlocks[byId(scene).kind];
  return !blocks.some(([a, b, w, d]) => x >= a && x <= a + w && y >= b && y <= b + d);
}
export const phrases = [
  '下课啦！',
  '好久不见',
  '一起去食堂？',
  '操场见！',
  '等等我～',
  '给你比心',
  '晚自习加油！',
  '这里集合',
];
export const styles = ['海蓝', '松绿', '莓红', '琥珀'];
