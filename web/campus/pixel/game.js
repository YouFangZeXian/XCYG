import { npcAllowed, watchNpcHours, watchTime, times, campusTime } from '../world-time.js?v=1224g';
import { account, ready, peers, share } from '../commons.js';
import { ctx, cv, use, oval, rect, p, inv, sprite } from './paint.js';
import {
  sites,
  byId,
  buildings,
  roomNames,
  roomActions,
  styles,
  walkable,
  phrases,
  W,
  H,
  spawn,
  gamePoint,
  point,
  unit,
} from './world.js';
import { landscape } from './landscape.js?v=1224e';
import { room } from './rooms.js';
import { bitmap, icon } from './icons.js';
const nick = () => (account ? '同学 ' + account.slice(0, 6) : '南风');
import { route } from './path.js?v=1224e';
const $ = (q) => document.querySelector(q),
  canvas = $('#world'),
  dialog = $('#pixel-dialog'),
  body = $('#body');
const el = (tag, text = '', className = '') =>
  Object.assign(document.createElement(tag), { textContent: text, className });
const button = (text, fn, cls = '') => Object.assign(el('button', text, cls), { onclick: fn });
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
await ready;
const saveKey = 'xc-after-class-v2' + (account ? ':' + account : '');
const save = {
  color: 0,
  year: '未填写',
  number: '306',
  theme: 1,
  marks: [],
  follow: false,
  fish: 0,
  block: 0,
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem(saveKey) || '{}'));
} catch {}
function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save));
  } catch {
    toast('浏览器未能保存进度');
  }
}
const starts = ['plaza', 'gate', 'track', 'class0', 'class1', 'class2'];
const landing = starts.includes(save.start) && byId(save.start);
const player = { x: landing ? landing.x : spawn[0], y: landing ? landing.y : spawn[1], color: save.color };
let scene = 'yard',
  view = landscape(),
  outdoor = view,
  inside,
  zoom = 0.83,
  map = false,
  mapZoom = 1,
  angle = 0,
  panX = 0,
  panY = 0;
let camX = 0,
  camY = 0,
  scale = 1,
  now = 0,
  keys = new Set(),
  path = [],
  intent = null,
  focus = null,
  stick = null,
  drag = null,
  rest = false,
  petTime = 0,
  lastSay = 0;
const bubbles = new Map(),
  avatars = styles.map((_, i) => bitmap('boy', 1, i)),
  kitten = bitmap('kitty'),
  heart = bitmap('heart');
const current = () => byId(scene),
  channel = () => (current()?.kind === 'dorm' ? 'private' : scene);
const localId = 1;
function portrait() {
  $('#portrait').replaceChildren(icon('boy', 46, player.color));
}
portrait();
$('#sound').append(icon('music', 26));
$('#gear').append(icon('gear', 25));
let phase, timeMode = new URLSearchParams(location.search).get('light');
if (!Object.hasOwn(times, timeMode)) timeMode = 'auto';
let livePhase = 'day';
function applyTimePhase() {
  phase = timeMode === 'auto' ? livePhase : timeMode;
  const info = campusTime();
  $('#time').title = (timeMode === 'auto' ? `游戏时间 · ${info.slot.label} · ` : '手动预览 · ') + times[phase];
  canvas.dataset.light = phase;
}
watchTime((value) => {
  livePhase = value;
  applyTimePhase();
});
const students = new Map();
share(
  () =>
    scene === 'yard'
      ? {
          kind: 'pixel',
          x: (player.x - W / 2) / unit,
          z: (player.y - H / 2) / unit,
          y: 0,
          yaw: player.left ? 270 : 90,
          color: player.color,
        }
      : null,
  (others) => {
    for (const key of students.keys()) if (!others.some((o) => o.tag === key)) students.delete(key);
    canvas.dataset.peers = others.length;
  },
);
function illuminate(width, height) {
  if (phase === 'day' || (inside && !map)) return;
  ctx.save();
  const night = phase === 'night';
  ctx.fillStyle = night ? '#11183ca3' : '#ae44202c';
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'screen';
  const glow = (x, y, r) => {
    if (x < -r || x > width + r || y < -r || y > height + r) return;
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, '#ffcc8085');
    light.addColorStop(0.38, '#ffaf4f35');
    light.addColorStop(1, '#ffaa4900');
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  for (const site of sites) {
    if (!site.pin || site.id === 'plaza') continue;
    const [x, y] = p(site.x, site.y);
    glow(x + camX, y + camY, night ? 70 : 38);
  }
  if (!map && night) {
    // Keep the moving figures legible without lighting the entire lake.
    const [x, y] = p(player.x, player.y);
    glow(x + camX + 31, y + camY + 17, 67);
  }
  ctx.restore();
}
let music,
  ac,
  motif = 0;
function note(n) {
  ac ??= new AudioContext();
  ac.resume();
  const osc = ac.createOscillator(),
    g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 261.63 * 2 ** (n / 12);
  osc.connect(g);
  g.connect(ac.destination);
  g.gain.setValueAtTime(0.05, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.25);
  osc.start();
  osc.stop(ac.currentTime + 1.3);
}
$('#sound').onclick = () => {
  if (music) {
    clearInterval(music);
    music = null;
  } else {
    const play = () => {
      const n = [
        4,
        7,
        9,
        14,
        12,
        7,
        4,
        null,
        2,
        4,
        7,
        9,
        7,
        2,
        0,
        null,
        -5,
        0,
        2,
        4,
        9,
        7,
        4,
        2,
        0,
        4,
        7,
        12,
        9,
        7,
        2,
        null,
      ][motif++ % 32];
      if (n !== null) note(n);
    };
    play();
    music = setInterval(play, 440);
  }
  $('#sound').classList.toggle('muted', !music);
};
let toastTimer;
function toast(text, key = 'star') {
  const t = $('#toast');
  clearTimeout(toastTimer);
  t.replaceChildren(icon(key, 20), text);
  t.hidden = false;
  toastTimer = setTimeout(() => (t.hidden = true), 2350);
}
const memories = {
  cat: ['湖边的小橘', '胡须贴着掌心，有点痒。', '猫爪印'],
  class: ['靠窗的课桌', '写给下一届的信，还在抽屉里。', '折角信纸'],
  lake: ['湖畔的鱼', '刚才那圈涟漪，是鱼尾画的。', '池边鱼鳞'],
  food: ['下课铃响', '再跑快点，面条还没坨。', '旧饭票'],
  dorm: ['熄灯以后', '最后一个睡着的人，记得关灯。', '宿舍钥匙'],
  library: ['泛黄的校刊', '书里夹着一枚银杏叶。', '银杏书签'],
  hall: ['多功能教室的回声', '第一排只有小橘在听。', '演出票根'],
  gate: ['百年一高', '从校门再走一遍。', '校门明信片'],
  track: ['最后一圈', '风从耳边跑了过去。', '运动会号码牌'],
};
function mark(id) {
  if (!memories[id] || save.marks.includes(id)) return false;
  save.marks.push(id);
  persist();
  toast('获得 ' + memories[id][2]);
  return true;
}
function resetMotion() {
  keys.clear();
  path = [];
  intent = stick = drag = null;
  $('#stick').hidden = true;
  player.walk = false;
}
function rebuild() {
  inside = room(current().kind, save.theme, save.year, save.number);
  view = inside;
}
function enter(id, x, y) {
  if (map) toggleMap();
  dialog.close();
  resetMotion();
  rest = false;
  bubbles.clear();
  scene = id;
  player.x = x;
  player.y = y;
  angle = id === 'yard' ? 0 : 30;
  zoom = id === 'yard' ? 0.83 : 1;
  if (id === 'yard') {
    view = outdoor;
    inside = null;
  } else rebuild();
  $('#leave').hidden = scene === 'yard';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#transition').animate([{ opacity: 0.94 }, { opacity: 0 }], { duration: 340 });
}
function exit() {
  if (current()) enter('yard', current().x, current().y);
}
const asleep = '小橘休息了，游戏时间 05:00 起床后再来找它吧。';
let awake;
watchNpcHours(allowed => {
  awake = allowed;
  if (!allowed) {
    if (intent?.kind === 'cat') resetMotion();
    if (focus?.kind === 'cat') { focus = null; $('#action').hidden = true; }
    bubbles.delete('cat');
  }
});
function visit(s) {
  if (s.kind === 'cat' && !npcAllowed()) return toast(asleep);
  if (roomNames[s.kind]) {
    if (s.kind === 'dorm') {
      save.block = Number(s.id.at(-1));
      persist();
    }
    enter(s.id, 193, 174);
  } else enter('yard', s.x, s.y);
}
$('#leave').onclick = exit;
const mapSites = [byId('gate'), ...sites.filter((s) => s.id !== 'gate')];

function toggleMap() {
  resetMotion();
  map = !map;
  angle = map || !inside ? 0 : 30;
  mapZoom = 1;
  panX = panY = 0;
  view = map ? outdoor : inside || outdoor;
  if (map) {
    $('#action').hidden = true;
    focus = null;
  }
  $('#leave').hidden = map || !inside;
  $('#mapbar').hidden = !map;
  document.body.classList.toggle('map', map);
}
$('#back').onclick = toggleMap;
$('#turn').onclick = () => {
  mapZoom = 1;
  panX = panY = 0;
};
function adjust(f) {
  if (map) mapZoom = clamp(mapZoom * f, 1, 4);
  else zoom = clamp(zoom * f, 0.52, 2.4);
}
$('#more').onclick = $('#plus').onclick = () => adjust(1.25);
$('#less').onclick = $('#minus').onclick = () => adjust(0.8);
canvas.onwheel = (e) => {
  e.preventDefault();
  adjust(e.deltaY > 0 ? 0.9 : 1 / 0.9);
};
function act(s) {
  if (!s) return;
  resetMotion();
  const k = s.kind;
  if (k === 'exit') return exit();
  if (roomNames[k] && scene === 'yard') return visit(s);
  switch (k) {
    case 'cat':
      if (!npcAllowed()) return;
      petTime = now;
      mark('cat');
      bubbles.set('cat', { text: '喵呜～', end: now + 1900 });
      break;
    case 'bench':
      rest = !rest;
      if (rest) {
        player.x = 795;
        player.y = 824;
        mark('bench');
      }
      break;
    case 'dorm':
      dormPanel();
      break;
    case 'board':
      journal();
      break;
    case 'lake':
      fish();
      break;
    case 'track':
      startRun();
      break;
    case 'hall':
      piano();
      break;
    case 'lab':
      stars();
      break;
    case 'class':
    case 'library':
    case 'food':
    case 'gate':
    case 'flag': {
      const texts = {
        class: '“晚自习停电那天，有人用手电筒在天花板上画了一片星空。下一届的你，要是也坐这里，记得抬头看。”',
        library: '旧校刊里夹着一片银杏叶，叶柄上系着蓝线。背面用铅笔写着“湖畔，放学后见”。',
        food: '窗口的阿姨往碗里多舀了一勺汤。你端着热气腾腾的面，在靠窗的位置坐下。',
        gate: '2020 年 9 月，一高整体迁入新校区。校名石后方的题字是“惟楚有材，于斯为盛”。',
        flag: '风把旗角扬起来。广播里刚放完课间操的音乐，跑道那边传来一声哨响。',
      };
      const meta = memories[k];
      show(meta ? meta[0] : '校园记忆', 'book');
      text(texts[k] || '');
      btn(!meta || save.marks.includes(k) ? '合上回忆' : '收进手帐', () => {
        dialog.close();
        if (meta) mark(k);
      });
      break;
    }
  }
}
$('#action').onclick = () => act(focus);
function show(title, key) {
  resetMotion();
  $('#title').replaceChildren(icon(key, 26), title);
  body.replaceChildren();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function text(str, tag = 'p') {
  const t = el(tag, str);
  body.append(t);
  return t;
}
function btn(name, fn, cls = 'primary') {
  const b = button(name, fn, cls);
  body.append(b);
  return b;
}
function row(options) {
  const r = el('div', '', 'row');
  for (const [name, fn, c] of options) r.append(button(name, fn, c));
  body.append(r);
  return r;
}
$('#close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
};
function journal() {
  show(`放学手帐　${save.marks.length} / ${Object.keys(memories).length}`, 'book');
  text('点一段回忆，去找找当年的地方。', 'small');
  for (const [k, [name, desc]] of Object.entries(memories)) {
    const ok = save.marks.includes(k),
      site = sites.find((s) => s.kind === k);
    const b = btn(name + '　·　' + site.name, () => visit(site), ok ? 'primary' : '');
    b.prepend(icon(ok ? 'star' : 'pin', 17));
    if (ok) text(desc, 'small');
  }
}
function bag() {
  show('书包里的纪念品', 'bag');
  const validMarks = save.marks.filter((k) => memories[k]);
  if (!validMarks.length) {
    if (!awake) return text('书包还是空的。' + asleep);
    text('书包还是空的。湖边上的小橘想和你打个招呼。');
    btn('去找小橘', () => visit(byId('cat')));
  }
  for (const k of validMarks) {
    const r = text(memories[k][2]);
    r.className = 'line';
    r.prepend(icon(k === 'cat' ? 'paw' : 'star', 20));
    r.append(el('b', k === 'lake' ? '× ' + save.fish : '× 1'));
  }
}
function pet() {
  show('校园伙伴', 'cat');
  if (!npcAllowed()) return text(asleep);
  text('小橘最喜欢在湖边晒太阳。').prepend(icon('kitty', 42));
  if (!save.marks.includes('cat')) {
    text('摸摸它，就可以带它一起散步。');
    btn('去湖边找小橘', () => visit(byId('cat')));
  } else
    btn(save.follow ? '让小橘回湖边' : '带小橘散步', () => {
      if (!npcAllowed()) return pet();
      save.follow = !save.follow;
      persist();
      dialog.close();
      toast(save.follow ? '小橘跟上来了' : '小橘回到湖边了', 'paw');
    });
}
function dormPanel() {
  show('我的宿舍', 'home');
  text('同一扇门，每个人打开的都是自己的房间。门牌和布置保存在这个浏览器里。');
  const number = el('input');
  number.inputMode = 'numeric';
  number.maxLength = 4;
  number.value = save.number;
  number.size = 7;
  number.setAttribute('aria-label', '房号');
  const year = el('select');
  for (const y of ['未填写', ...Array.from({ length: 27 }, (_, i) => 2026 - i + ' 级')])
    year.add(new Option(y, y));
  year.value = save.year;
  const block = el('select');
  for (let i = 0; i < 3; i++) block.add(new Option(byId('dorm' + i).name, i));
  block.value = save.block;
  for (const [t, v] of [
    ['入学年份（可选）', year],
    ['宿舍楼', block],
    ['房间号', number],
  ])
    text(t, 'label').append(v);
  text('床品配色', 'small');
  let chosen = save.theme;
  const choices = row(
    styles.map((name, i) => [
      name,
      () => {
        chosen = i;
        [...choices.children].forEach((b, j) => b.classList.toggle('primary', j === i));
      },
      chosen === i ? 'primary' : '',
    ]),
  );
  const msg = text('只需游戏门牌，不用填写真实住址。', 'small');
  btn(channel() === 'private' ? '保存布置' : '回宿舍', () => {
    if (!/^\d{1,4}$/.test(number.value)) {
      msg.textContent = '房间号需要 1 到 4 位数字';
      return;
    }
    Object.assign(save, { number: number.value, year: year.value, theme: chosen, block: +block.value });
    persist();
    visit(byId('dorm' + save.block));
    mark('dorm');
  });
}
function chat() {
  show('同学气泡', 'chat');
  text(channel() === 'private' ? '在私人宿舍里，只有自己能看到。' : '气泡只在当前场景短暂出现。', 'small');
  row(
    phrases.map((s, i) => [
      s,
      () => {
        if (lastSay && now - lastSay < 1300) return;
        lastSay = now;
        dialog.close();
        bubbles.set(localId, { text: s, end: now + 3400 });
      },
    ]),
  );
}
function profile() {
  show('我的角色', 'boy');
  text(nick(localId || 1) + (account ? '　·　已登录' : '　·　访客')).prepend(icon('boy', 32, player.color));
  text('挑一件喜欢的校服。');
  row(
    styles.map((s, i) => [
      s,
      () => {
        player.color = save.color = i;
        persist();
        portrait();
        dialog.close();
      },
      player.color === i ? 'primary' : '',
    ]),
  );
  text('手帐和个人布置只记在这个浏览器里。', 'small');
}
function info() {
  show('放学以后 · 新校区', 'gear');
  text('点地面行走，按住拖动用摇杆。点楼名可以走到楼前进门，点地图上的地名可以直接前往。');
  text('键盘用 WASD 或方向键走动，E 互动，M 看地图，Esc 退出。');
  text('室内与事件为游戏创作。室外地图由校园三维模型绘制，触发点仅作游戏入口。', 'small');
  text(`游戏时间 ${$('#clock').textContent} · ${campusTime().slot.label} · ${times[phase]}（3 秒 = 1 分钟）`, 'small');
  const timeChoices = row(
    Object.entries(times).map(([modeKey, labelText]) => [
      modeKey === 'auto' ? '跟随时间' : labelText.slice(-2),
      () => {
        timeMode = modeKey;
        const next = new URL(location.href);
        if (modeKey === 'auto') next.searchParams.delete('light');
        else next.searchParams.set('light', modeKey);
        history.replaceState(null, '', next);
        applyTimePhase();
        [...timeChoices.children].forEach((b, j) =>
          b.classList.toggle('primary', Object.keys(times)[j] === timeMode),
        );
      },
      timeMode === modeKey ? 'primary' : '',
    ]),
  );
  btn('县高账号', () => {}, '').setAttribute('data-account', '');
  btn('出发地点 · ' + (starts.includes(save.start) ? byId(save.start).name : '湖畔步道'), () => {
    show('选择出发地点', 'pin');
    text('现在前往，下次也从这里出发。教学楼的出发点设在楼外。');
    for (const id of starts) btn(byId(id).name, () => {
      save.start = id;
      persist();
      const site = byId(id);
      enter('yard', site.x, site.y);
    }, id === (save.start || 'plaza') ? 'primary' : '');
  });
  btn('回到湖畔步道', () => visit(byId('plaza')));
  btn('如何使用', () => {}, '').setAttribute('data-guide', '');
  btn('编辑角色', profile, '');
  btn('切换到 3D 漫游', () => location.assign('../'), '');
  btn('返回游方首页', () => location.assign('/'), '');
}
$('#gear').onclick = info;
$('#user').onclick = profile;

for (const [name, key, fn] of [
  ['地图', 'map', toggleMap],
  ['手帐', 'book', journal],
  ['书包', 'bag', bag],
  ['伙伴', 'cat', pet],
  ['宿舍', 'home', dormPanel],
  ['气泡', 'chat', chat],
]) {
  const b = button(name, fn);
  b.prepend(icon(key, 34));
  $('nav').append(b);
}
function fish() {
  show('湖畔 · 垂钓', 'cat');
  text('等白色浮标游进绿色区域，再提竿。');
  const meter = el('div', '', 'bar'),
    area = el('i'),
    float = el('b');
  let value = 0;
  const start = 18 + Math.random() * 48;
  area.style.left = start + '%';
  meter.append(area, float);
  body.append(meter);
  function tick() {
    value = 48 + 47 * Math.sin(performance.now() / 480);
    float.style.left = value + '%';
    if (dialog.open && meter.isConnected) requestAnimationFrame(tick);
  }
  tick();
  btn('提竿', () => {
    dialog.close();
    if (value >= start && value <= start + 30) {
      save.fish++;
      persist();
      if (!mark('lake')) toast(`钓到了！累计 ${save.fish} 条`);
    } else toast('鱼跑了，再试一次', 'cat');
  });
}
function piano() {
  show('多功能教室 · 试试钢琴', 'music');
  text('弹出 1　3　5　3　1，找回下课铃的旋律。');
  const r = text('♪');
  let input = '';
  row(
    [0, 2, 4, 5, 7].map((n, i) => [
      String(i + 1),
      () => {
        note(n);
        input += i + 1;
        if (!'13531'.startsWith(input)) input = '';
        r.textContent = '♪ ' + [...input].join('　');
        if (input === '13531') {
          dialog.close();
          if (!mark('hall')) toast('一曲终了', 'music');
        }
      },
    ]),
  );
}
function stars() {
  show('科技楼 · 连星', 'star');
  text('按数字从小到大点亮七颗星。');
  let i = 1;
  const r = row(
    [5, 1, 4, 7, 2, 3, 6].map((n) => [
      String(n),
      (e) => {
        if (n !== i) return;
        e.target.className = 'primary';
        if (++i === 8) {
          dialog.close();
          if (!mark('lab')) toast('星光亮起来了');
        }
      },
    ]),
  );
  r.style.background = '#25405e';
  r.style.padding = '13px';
}
function startRun() {
  show('田径场 · 跑一圈', 'star');
  text('从起点出发，沿跑道自动慢跑一圈。移动可以随时中止。');
  btn('出发', () => {
    dialog.close();
    const loop = [];
    for (const [center, offset] of [
      [503, Math.PI],
      [587, 0],
    ])
      for (let i = 0; i <= 28; i++) {
        const a = offset + (i * Math.PI) / 28,
          [x, y] = gamePoint(681 + 50 * Math.cos(a), center + 39 * Math.sin(a));
        loop.push({ x, y });
      }
    const first = loop.reduce((best, s, i) => (dist(s, player) < dist(loop[best], player) ? i : best), 0);
    path = [...route(scene, player, loop[first]), ...loop.slice(first + 1), ...loop.slice(0, first + 1)];
    intent = { kind: 'finish' };
  });
}
function targets() {
  if (scene === 'yard')
    return sites.filter(
      (s) => !['plaza', 'east', 'west', 'small', 'gate0'].includes(s.id) && !(s.id === 'cat' && (!awake || save.follow)),
    );
  return [
    { x: 193, y: 258, kind: 'exit', title: '走出' + current().name },
    { x: 193, y: 139, kind: current().kind, title: roomActions[current().kind] },
  ];
}
function go(s) {
  if (map || ['east', 'west', 'small', 'gate0'].includes(s.id)) {
    visit(s);
    return;
  }
  if (dist(player, s) < 61) {
    act(s);
    return;
  }
  path = route(scene, player, s);
  intent = s;
}
function update(dt) {
  if (map || $('dialog[open]')) return;
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  const dx = stick?.x ?? held('d', 'arrowright') - held('a', 'arrowleft'),
    dy = stick?.y ?? held('s', 'arrowdown') - held('w', 'arrowup');
  let vx = 0,
    vy = 0;
  const speed = dt * (scene === 'yard' ? 169 : 115);
  if (dx || dy) {
    path = [];
    intent = null;
    [vx, vy] = inv(dx, dy);
  } else if (path.length) {
    const target = path[0];
    vx = target.x - player.x;
    vy = target.y - player.y;
    if (dist(player, target) <= speed) {
      player.x = target.x;
      player.y = target.y;
      path.shift();
      vx = vy = 0;
      if (!path.length && intent) {
        const dest = intent;
        intent = null;
        if (dest.kind === 'finish') {
          if (!mark('track')) toast('跑完一圈！');
        } else if (dist(dest, player) < 65) {
          act(dest);
          return;
        }
      }
    }
  }
  player.walk = !!(vx || vy);
  if (player.walk) {
    rest = false;
    const n = Math.hypot(vx, vy);
    vx *= speed / n;
    vy *= speed / n;
    if (walkable(scene, player.x + vx, player.y)) player.x += vx;
    if (walkable(scene, player.x, player.y + vy)) player.y += vy;
    if (Math.abs(p(vx, vy)[0]) > 0.05) player.left = p(vx, vy)[0] < 0;
  }
}
const markEls = new Map(),
  active = new Set();
function label(key, x, y, name, cls = 'label', fn = null) {
  const left = Math.round((x + camX) * scale),
    top = Math.round((y + camY) * scale);
  const gutter = cls === 'label' ? Math.min(74, 12 + name.length * 9) : 0;
  if (left < gutter || left > innerWidth - gutter || top < 0 || top > innerHeight) return;
  active.add(key);
  let b = markEls.get(key);
  if (!b) {
    b = el(fn ? 'button' : 'span');
    markEls.set(key, b);
    $('#marks').append(b);
  }
  if (fn) b.onclick = fn;
  if (b.textContent !== name) b.textContent = name;
  if (b.className !== cls) b.className = cls;
  if (b._x !== left) {
    b._x = left;
    b.style.left = left + 'px';
  }
  if (b._y !== top) {
    b._y = top;
    b.style.top = top + 'px';
  }
  return b;
}
function person(a, id, shift = 0) {
  const [x, v] = p(a.x, a.y),
    u = x + shift,
    tagX = x + Math.sign(shift) * Math.max(Math.abs(shift), 64 / scale),
    me = a === player;
  const step = a.walk ? Math.round(Math.abs(Math.sin(now / 102)) * 3) : 0;
  const height = me && rest ? 21 : 27;
  oval('#27384460', u + 2, v, 12, 4);
  ctx.save();
  ctx.translate(Math.round(u), Math.round(v - step));
  if (a.left) ctx.scale(-1, 1);
  ctx.drawImage(avatars[a.color], -10, -height, 19, height);
  ctx.restore();
  const speech = bubbles.get(id);
  const y = v - 33;
  // Give the local player priority. Stack nearby names only if there is a free line.
  let posY = y;
  for (let line = 0; line < 3; line++) {
    if (!nameSlots.some(([a, b]) => Math.abs(tagX - a) * scale < 61 && Math.abs(posY - b) * scale < 26)) {
      label(
        'user' + id,
        tagX,
        posY,
        me ? (account ? '我' : nick()) : '同学 ' + id.slice(0, 6),
        me ? 'name self' : 'name',
      );
      nameSlots.push([tagX, posY]);
      break;
    }
    posY -= 27 / scale;
  }
  if (speech?.end > now) label('bubble' + id, u, y - 35 / scale, speech.text, 'speech');
}
function cat(a) {
  const [u, v] = p(a.x, a.y);
  oval('#573d3044', u + 3, v, 10, 3);
  sprite(kitten, u - 8, v - 14 + Math.round(Math.sin(now / 380) * 0.66));
  if (petTime && now - petTime < 1500) sprite(heart, u + 4, v - 18 - (now - petTime) / 48);
  if (bubbles.get('cat')?.end > now) label('purr', u + 8, v - 40, '喵呜～', 'speech');
}
const nameSlots = [];
const follower = { x: spawn[0] - 24, y: spawn[1] };
function draw(dt) {
  const mobile = innerWidth < 670,
    baseScale = mobile
      ? Math.max(1.06, Math.min(1.45, innerWidth / 295))
      : clamp(innerHeight / 469, 1.35, 2.3);
  scale = map
    ? mapZoom * Math.min((innerWidth - 28) / view.span[0], (innerHeight - 145) / view.span[1])
    : baseScale * zoom;
  const width = Math.round(innerWidth / scale),
    height = Math.round(innerHeight / scale);
  const raster = map ? Math.min(1, scale * 1.5) : 1,
    cols = Math.round(width * raster),
    rows = Math.round(height * raster);
  if (cols !== canvas.width || rows !== canvas.height) {
    canvas.width = cols;
    canvas.height = rows;
  }
  use(canvas, angle);
  ctx.setTransform(cols / width, 0, 0, rows / height, 0, 0);
  ctx.imageSmoothingEnabled = map;
  const [px, py] = p(player.x, player.y);
  let [cx, cy] = map ? view.center : [px, py];
  if (map) {
    cx -= panX / scale;
    cy -= panY / scale;
  }
  camX = Math.round(width / 2 - cx);
  camY = Math.round(height * (map ? 0.5 : inside ? 0.53 : 0.6) - cy);
  ctx.fillStyle = inside && !map ? '#1a4445' : '#183e3c';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(camX, camY);
  sprite(view.base, -view.ox, -view.oy);
  // Subtle living water glints on the lake & drifting golden ginkgo petals along the central avenue.
  if (scene === 'yard' && !map) {
    const tSec = now * 0.001;
    const glintCol = phase === 'night' ? '#8ab8ff48' : phase === 'dusk' ? '#ffe09978' : '#ffffff72';
    for (let i = 0; i < 18; i++) {
      const ang = i * 0.36 + Math.sin(tSec * 0.35 + i) * 0.08;
      const rad = 32 + (i % 4) * 9.5;
      const [wx, wy] = p(...point(127.6 + Math.cos(ang) * rad, 48.7 + Math.sin(ang) * rad));
      if (wx + camX < -10 || wx + camX > width + 10 || wy + camY < -10 || wy + camY > height + 10) continue;
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.4 + i * 1.9);
      if (pulse > 0.45) rect(glintCol, wx, wy, 3 + pulse * 4, 1);
    }
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const gx = 135.9 + side * (8.5 + (i % 3) * 4.2) + Math.sin(tSec * 1.1 + i * 2.3) * 2.4;
      const gz = 102 + ((i * 19 + tSec * 2.6) % 165);
      const [lx, ly] = p(...point(gx, gz));
      if (lx + camX < -6 || lx + camX > width + 6 || ly + camY < -6 || ly + camY > height + 6) continue;
      rect(i % 3 ? '#f7cf48cc' : '#ffe888cc', lx, ly - Math.abs(Math.sin(tSec * 1.8 + i)) * 6, 2, 2);
    }
  }
  active.clear();
  nameSlots.length = 0;
  const items = view.sprites.filter(
    (s) =>
      s.u + camX + s.w > 0 && s.u + camX - s.w < width && s.v + camY + s.h > 0 && s.v + camY - s.h < height,
  );
  let closeBy = 0, spread = 0;
  if (!map) {
    items.push({ depth: py, fn: () => person(player, localId) });
    if (scene === 'yard')
      for (const other of peers) {
        const [x, y] = point(other.x, other.z),
          id = other.tag;
        const o = students.get(id) ?? { x, y };
        students.set(id, o);
        o.color = other.color;
        const d = Math.hypot(o.x - x, o.y - y),
          f = d > 140 ? 1 : 1 - Math.exp(-dt * 4);
        o.walk = d > 0.8;
        o.left = o.walk ? x < o.x : other.yaw === 270;
        o.x += (x - o.x) * f;
        o.y += (y - o.y) * f;
        if (dist(player, o) < 23) {
          // Fan out coincident avatars for display only; their actual coordinates never change.
          const i = closeBy++,
            offset = (i % 2 === 0 ? 1 : -1) * (21 + Math.floor(i / 2) * 20);
          spread = Math.abs(offset);
          items.push({ depth: py, fn: () => person({ ...o, x: player.x, y: player.y }, id, offset) });
        } else items.push({ depth: p(o.x, o.y)[1], fn: () => person(o, id) });
      }
    if (awake && (save.follow || scene === 'yard')) {
      if (save.follow) {
        const d = dist(player, follower);
        if (d > 28) {
          const k = d > 210 ? 1 : Math.min(0.95, dt * 5);
          follower.x += (player.x - follower.x) * k;
          follower.y += (player.y - follower.y) * k;
        }
        if (d < 10) follower.x += 22;
      }
      const a = save.follow ? follower : byId('cat');
      items.push({ depth: p(a.x, a.y)[1], fn: () => cat(a) });
    }
    items.sort((a, b) => a.depth - b.depth);
    if (path.length) {
      const pos = path.at(-1),
        [u, v] = p(pos.x, pos.y);
      oval('#fff4a6', u, v, 8, 5);
      oval('#d98737', u, v, 5, 3);
    }
  }
  for (const s of items) {
    if (s.image) {
      const h = s.v - py,
        cover =
          !map &&
          h > 0 &&
          h < (s.b ? s.b.h + 45 : s.h) &&
          Math.abs(s.u - px) < (s.b ? s.b.w * 0.52 : s.w) + spread;
      if (cover) ctx.globalAlpha = 0.37;
      sprite(s.image, s.u - s.w, s.v - s.h);
      ctx.globalAlpha = 1;
    } else s.fn();
  }
  if (scene === 'yard' || map) {
    const used = nameSlots.slice();
    for (const s of map ? [byId('library'), ...mapSites.filter((v) => v.id !== 'library')] : sites) {
      if (!s.pin) continue;
      if ((map && !s.pin) || (!map && s.id === 'plaza')) continue;
      if (map && mobile && mapZoom < 1.6 && !['class', 'library', 'track', 'gate'].includes(s.kind)) continue;
      const [x, y] = p(s.x, s.y);
      const b = buildings.find((a) => a.id === s.id);
      let dy = map ? (b ? b.h * 0.58 : 0) : b ? 17 : s.kind === 'board' ? 52 : s.kind === 'bench' ? 34 : 44;
      if (!map && Math.abs(x - px) * scale < 98 && Math.abs(y - dy - py) * scale < 61) continue;
      if (!map && ((y - dy + camY) * scale < 112 || (y - dy + camY) * scale > innerHeight - 115)) continue;
      if (used.some(([u, v]) => Math.abs(x - u) * scale < 87 && Math.abs(y - dy - v) * scale < 34)) continue;
      used.push([x, y - dy]);
      label(s.id, x, y - dy, s.name, s.pin ? 'label' : 'label minor', () => go(s));
    }
    if (map) {
      const anchor = current() || player;
      const [x, y] = p(anchor.x, anchor.y);
      oval('#ffffff', x, y, 8 / scale, 8 / scale);
      oval('#ed593a', x, y, 5 / scale, 5 / scale);
    }
  }
  if (!map) {
    let nearest = targets().sort((a, b) => dist(a, player) - dist(b, player))[0];
    const d = dist(nearest, player);
    const area =
      scene !== 'yard'
        ? current().name + ' · ' + roomNames[current().kind]
        : sites.filter((s) => s.pin).sort((a, b) => dist(a, player) - dist(b, player))[0].name;
    const loc = (scene === 'yard' ? '新校区 · ' : '') + area;
    if ($('#where').textContent !== loc) $('#where').textContent = loc;
    focus = d < (scene === 'yard' ? 65 : nearest.kind === 'exit' ? 44 : 114) ? nearest : null;
    const action = $('#action');
    action.hidden = !focus || !!path.length;
    if (focus && !action.hidden) {
      const title = rest ? '站起来' : focus.title;
      if (action.dataset.title !== title) {
        action.dataset.title = title;
        action.replaceChildren(el('kbd', 'E'));
        if (focus.kind === 'cat') action.append(icon('paw', 18));
        action.append(title);
      }
      const ax = Math.round((px + camX) * scale);
      const ay = Math.round(Math.min(innerHeight - 144, (py + camY) * scale + 18));
      if (action._x !== ax) {
        action._x = ax;
        action.style.left = ax + 'px';
      }
      if (action._y !== ay) {
        action._y = ay;
        action.style.top = ay + 'px';
      }
    }
  }
  for (const [k, b] of markEls)
    if (!active.has(k)) {
      b.remove();
      markEls.delete(k);
    }
  ctx.restore();
  illuminate(width, height);
}
function frame(t) {
  const dt = Math.min(0.045, (t - now) / 1000);
  now = t;
  update(dt);
  draw(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.onpointerdown = (e) => {
  if (drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: panX, py: panY };
};
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(x, y) < 6) return;
  drag.moved = true;
  if (map) {
    panX = clamp(drag.px + x, -1100 * scale, 1100 * scale);
    panY = clamp(drag.py + y, -680 * scale, 680 * scale);
    return;
  }
  stick = { x, y };
  const el = $('#stick');
  el.hidden = false;
  el.style.left = drag.x + 'px';
  el.style.top = drag.y + 'px';
  const n = Math.max(1, Math.hypot(x, y) / 32);
  el.firstChild.style.translate = `${x / n}px ${y / n}px`;
};
canvas.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.moved && !map) {
    const u = e.clientX / scale - camX,
      v = e.clientY / scale - camY,
      [x, y] = inv(u, v);
    const site = targets().find((s) => {
      const [a, b] = p(s.x, s.y);
      return Math.hypot(u - a, v - b + 8) < 22;
    });
    if (site) go(site);
    else {
      let door;
      if (scene === 'yard')
        door = buildings.find((b) => {
          const [a, c] = p(b.x, b.y);
          return Math.abs(a - u) < b.w * 0.39 && c - v > 0 && c - v < b.h * 0.92;
        });
      if (door) go(byId(door.id));
      else {
        path = route(scene, player, { x, y });
        intent = null;
      }
    }
  }
  stick = drag = null;
  $('#stick').hidden = true;
};
canvas.onpointercancel = resetMotion;
window.onkeydown = (e) => {
  if ($('dialog[open]')) return;
  const key = e.key.toLowerCase();
  keys.add(key);
  if (e.repeat) return;
  if (key === 'm') toggleMap();
  if (key === 'escape') {
    if (map) toggleMap();
    else if (inside) exit();
    else resetMotion();
  }
  if (!map && key === 'e') act(focus);
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
document.addEventListener('yf:pause', resetMotion);
window.onblur = resetMotion;
