import {
  ctx,
  cv,
  use,
  p,
  box,
  tiles,
  flat,
  face,
  line,
  words,
  pick,
  disc,
  rect,
  oval,
  rnd,
} from './paint.js';
import { roomBlocks } from './world.js';
const cream = '#ffefd1',
  wood = '#a55e38',
  dark = '#593e39',
  steel = '#375462',
  paper = '#fff9df';
function pot(x, y, z) {
  box(x, y, z, 12, 12, 13, '#513631', '#cb6849', '#8f4936');
  for (let i = 0; i < 17; i++) {
    const a = rnd(6.28),
      h = rnd(15) + 14;
    line(
      pick(['#629039', '#377252', '#91ba40']),
      3,
      [x + 6, y + 6, z + 9],
      [x + 6 + Math.cos(a) * 11, y + 6 + Math.sin(a) * 11, z + h],
    );
  }
}
function table(x, y, w, d, c) {
  for (let i of [x + 1, x + w - 4])
    for (let j of [y + 1, y + d - 4]) box(i, j, 0, 3, 3, 19, wood, steel, dark);
  box(x, y, 19, w, d, 4, c || '#f3bc65', wood, dark);
}
function books(x, y, w, h) {
  box(x, y, 0, w, 17, h, wood, dark, '#7d4533');
  for (let k = 0; k < h - 7; k += 18) {
    box(x, y, k, w, 20, 3, '#eab164', '#bf7147', wood);
    for (let i = 3; i < w - 5; i += 5)
      if (rnd() > 0.1) {
        box(
          x + i,
          y + 11,
          k + 3,
          4,
          8,
          10 + rnd(5),
          cream,
          pick(['#dc6456', '#4b9b98', '#dbb44d', '#7b84a6', '#e6ca88']),
        );
        line(paper, 1, [x + i, y + 19, k + 6], [x + i + 3, y + 19, k + 6]);
      }
  }
  box(x, y, h, w, 20, 3, '#f1b668', wood, dark);
}
function desk(kind, [x, y, w, d], i, color) {
  if (kind === 'class' || kind === 'food') {
    const food = kind === 'food';
    table(x, y, w, d - 12, food ? '#fff4d0' : '#ebaa55');
    box(x + 9, y + d - 12, 0, w - 18, 10, 12, '#fcbd66', wood, dark);
    box(x + 9, y + d - 3, 9, w - 18, 4, 12, cream, food ? '#4d8782' : wood, dark);
    if (!food) {
      flat(paper, x + 5, y + 5, 12, 12, 23);
      flat('#86b0ae', x + 5, y + 5, 2, 12, 23);
      if (i % 3) box(x + 23, y + 3, 23, 13, 9, 3, i % 2 ? '#78bca4' : '#d98364', paper, wood);
    } else if (i % 2) {
      disc('#e7a883', x + 23, y + 13, 8, 24);
      disc(cream, x + 23, y + 13, 7, 26);
      disc('#ed903c', x + 23, y + 13, 5, 26);
    }
  } else if (kind === 'library') books(x, y, w, 53);
  else if (kind === 'dorm') {
    if (i < 2) {
      for (const j of [x, x + w - 4])
        for (const k of [y, y + d - 4]) box(j, k, 0, 4, 4, 79, cream, steel, dark);
      for (const z of [13, 58]) {
        box(x, y, z, w, d, 6, cream, wood, dark);
        box(x + 3, y + 4, z + 6, w - 6, d - 8, 4, cream, paper, '#c4c6bf');
        box(x + 8, y + 7, z + 10, w - 16, 18, 5, paper, '#ccdeca', '#96a794');
        box(x + 2, y + 33, z + 10, w - 4, d - 34, 5, color, steel, dark);
        flat(cream, x + 3, y + 39, w - 6, 5, z + 15);
      }
      for (let j = 5; j < 70; j += 9) line(steel, 2, [x + 6, y + d, j], [x + 20, y + d, j]);
      for (const j of [6, 20]) line(steel, 2, [x + j, y + d, 0], [x + j, y + d, 72]);
    } else {
      table(x, y, w, d);
      pot(x + 9, y + 14, 23);
      box(x + 45, y + 12, 23, 18, 16, 6, '#da7956', paper, wood);
    }
  } else if (kind === 'lab') {
    table(x, y, w, d, '#8aaca8');
    for (let j = 15; j < 88; j += 24) {
      box(x + j, y + 10, 23, 9, 10, 12, cream, pick(['#97d8ab', '#90e3fd', '#ffa076']), steel);
      box(x + j + 2, y + 13, 35, 5, 4, 6, paper, cream);
    }
  } else
    for (let j = 0; j < 103; j += 28) {
      box(x + j, y, 0, 24, 20, 13, '#c95848', '#8e4244', dark);
      box(x + j, y + 16, 10, 24, 5, 19, '#f2ba78', '#bb4d48', dark);
    }
}
export function room(kind, theme, year, number) {
  const base = cv(640, 530);
  use(base);
  const ox = 216,
    oy = 149;
  ctx.translate(ox, oy);
  box(-5, -5, -15, 394, 281, 14, cream, wood, dark);
  tiles(0, 0, 384, 272, 32, ['#edc384', '#e5b674', '#f2ca8f', '#ebbb79']);
  box(-5, -5, 0, 9, 280, 100, cream, '#c39468', '#e2c999');
  box(0, -5, 0, 388, 10, 100, cream, '#fff1cd', wood);
  box(0, 1, 0, 384, 6, 24, '#548384', '#78aea0', dark);
  box(3, 0, 0, 4, 272, 24, '#82b8ac', dark, '#548384');
  for (let y = 28; y < 230; y += 71) {
    box(4, y, 31, 3, 59, 59, '#47737e', cream, '#7bd3dd');
    for (let j = 1; j < 60; j += 18) box(7, y + j, 32, 2, 2, 58, cream, paper, cream);
    box(7, y, 62, 2, 59, 2, paper, cream);
    box(6, y, 29, 6, 59, 4, cream, cream, wood);
    flat('#fff4c342', 10, y, 148, 58, 1);
  }
  const col = ['#65a3bb', '#78b781', '#d47b85', '#f0ae43'][theme];
  if (kind === 'class' || kind === 'lab') {
    box(53, 6, 29, 275, 6, 56, cream, wood, dark);
    box(56, 10, 32, 269, 3, 50, cream, '#245d59');
    words(kind === 'class' ? '明德博学    追求卓越' : '星 空 观 测 站', 190, 14, 58, 17, paper);
    if (kind === 'class') {
      table(138, 21, 105, 31);
      box(139, 47, 0, 102, 5, 20, wood, '#ae673c');
      flat(paper, 166, 29, 18, 11, 24);
    }
  } else if (kind === 'library') {
    books(19, 6, 135, 87);
    books(225, 6, 135, 87);
    words('借 阅', 190, 8, 68, 15, steel);
  } else if (kind === 'dorm') {
    flat(col, 108, 80, 165, 120, 1);
    flat('#fae9bb', 114, 86, 153, 108, 2);
    flat(col, 119, 91, 143, 98, 3);
    disc('#ffe8b2', 193, 136, 25, 4);
    box(115, 6, 40, 159, 5, 39, cream, steel, dark);
    words(`${year}  ·  ${number} 室`, 195, 12, 60, 17, cream);
    pot(212, 14, 0);
  } else if (kind === 'food') {
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 116;
      box(x, 5, 20, 101, 10, 63, cream, '#38616c', wood);
      box(x, 11, 72, 101, 5, 20, cream, '#ba4934');
      words(['热 干 面', '牛 肉 面', '烩 面'][i], x + 50, 17, 82, 13, cream);
      table(x, 11, 101, 18, cream);
    }
  } else {
    box(25, 5, 12, 334, 12, 85, cream, '#b0443a', dark);
    box(86, 15, 24, 215, 7, 66, paper, paper);
    words('一 高 音 乐 会', 194, 23, 60, 18, dark);
    box(140, 27, 0, 96, 21, 35, steel, '#283b4c', dark);
    flat(paper, 142, 42, 92, 12, 29);
    for (let i = 0; i < 89; i += 6) flat(dark, 144 + i, 42, 3, 8, 30);
  }
  if (kind !== 'dorm') {
    pot(20, 12, 0);
    pot(346, 14, 0);
  }
  flat('#e3874f', 157, 242, 74, 29, 2);
  words('出 口', 195, 269, 11, 13, paper);
  const sprites = roomBlocks[kind].map((b, i) => {
    const [u, v] = p(b[0] + b[2] / 2, b[1] + b[3]);
    const image = cv(320, 330);
    use(image);
    ctx.translate(160 - u, 165 - v);
    desk(kind, b, i, col);
    return { image, u, v, w: 160, h: 165, depth: v };
  });
  return { base, sprites, ox, oy };
}
