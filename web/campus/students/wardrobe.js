import { mapOption } from '../locator.js?v=atlas1';
import * as T from '../three.module.min.js';
import { choices, cast, outfit, seasons, seasonOfCoat, toneSupportsSeason, normalizeTone, student, loadStudent } from './rig.js?v=1225sky';
import { account } from '../commons.js?v=client1';

const $ = id => document.getElementById(id);
const menu = $('wardrobe');
let selectedMode = 'solo';
let dialogKind = 'entry'; // 'entry' | 'backpack'

const key = () => `xc:3d:classmate:v1:${selectedMode === 'online' ? account : 'guest'}`;
const npcKey = () => `xc:3d:npcTone:v1:${selectedMode === 'online' ? account : 'guest'}`;
const CLASSROOM_MODE_KEY = 'xc:classroomMode:v1';

export function readClassroomMode() {
  try {
    const v = localStorage.getItem(CLASSROOM_MODE_KEY);
    return v === 'open' ? 'open' : 'portal';
  } catch {
    return 'portal';
  }
}
export function saveClassroomMode(mode) {
  try {
    localStorage.setItem(CLASSROOM_MODE_KEY, mode === 'open' ? 'open' : 'portal');
  } catch {}
}

function readLook() {
  try { return outfit(JSON.parse(localStorage.getItem(key()))); } catch { return outfit(); }
}
function saveLook(fit) {
  try { localStorage.setItem(key(), JSON.stringify(fit)); } catch {}
}
function readNpcTone(fallback) {
  try { return normalizeTone(localStorage.getItem(npcKey()), fallback); } catch { return fallback; }
}
function saveNpcTone(tone) {
  try { localStorage.setItem(npcKey(), tone); } catch {}
}

const glyphs = {
  Parcel: 'M3 6 12 3l9 3v13l-9 3-9-3zM3 6l9 3 9-3M12 9v13M6 12v2m3-1v2',
  Mail: 'M3 5h18v15H3zM3 10h18M11 5v5m3-5v5M6 14h5m5 1h2',
  Ocean: 'M4 5h16l-2 16H6zM2 5h20M5 8c-5 15 19 15 14 0',
  Zinc: 'M4 5h16l-2 16H6zM2 5h20M5 10h14M6 17h12M9 11v5m6-5v5',
  Paint: 'M4 5h16v16H4zM2 5h20M5 9h3v4a2 2 0 0 0 4 0V9h4v2h4',
};
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const coatShortLabels = {
  Polo: '短袖 Polo',
  Open: '敞开夹克',
  Closed: '拉链夹克',
  Winter: '冬装冲锋衣',
};
const toneSwatches = {
  Lime: '#8fd132',
  Gold: '#d8a626',
  Sky: '#88bcdf',
};

const stage = $('modelView'), label = $('fitLabel'), go = $('enter3d');
let scene, renderer, observer, camera, display, drag, spin = -0.29;
let draft, draftNpcTone = 'Lime', activeNpcTone = 'Lime', npcPinned = false;
let draftClassroomMode = readClassroomMode();
let applyEntry, applyBackpack, applyNpcTone, revision = 0, launched = false, reloadingNpc = false;
const previews = new Map();

function setup() {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(25, 1, 0.05, 16);
  renderer = new T.WebGLRenderer({ canvas: stage, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio));
  scene.add(new T.HemisphereLight(0xfffbfa, 0xc6d3e6, 1.85));
  for (const [color, power, x, y, z] of [[0xffe7c6, 1.94, -3, 4, 4], [0xe7f8ff, 1, 3, 2, 2], [0xffecd9, 2.4, 1, 2, -2]]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  observer = new ResizeObserver(draw);
  observer.observe(stage);
}

function teardownStudio() {
  revision++;
  display?.root.removeFromParent();
  display = null;
  if (observer) { observer.disconnect(); observer = null; }
  for (const actor of previews.values()) actor.dispose();
  previews.clear();
  if (renderer) { renderer.dispose(); renderer = null; }
  scene = null;
  camera = null;
}

function draw() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!display || !menu.open || !w || !h || !renderer) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const d = Math.max(2.03, 1.12 / camera.aspect) * 0.5 / Math.tan(camera.fov * Math.PI / 360);
  camera.position.set(0, 0.855 + 0.068 * d, d);
  camera.lookAt(0, 0.855, 0);
  camera.updateProjectionMatrix();
  display.root.rotation.y = spin;
  renderer.render(scene, camera);
}

function rotate(angle) { spin += angle; draw(); }
stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); drag = e.clientX; };
stage.onpointermove = e => { if (drag !== undefined) { rotate((e.clientX - drag) * 0.014); drag = e.clientX; } };
stage.onlostpointercapture = () => { drag = undefined; };
stage.onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); rotate(e.key === 'ArrowLeft' ? -0.25 : 0.25); } };
$('rotateLeft').onclick = () => rotate(-Math.PI / 4);
$('rotateRight').onclick = () => rotate(Math.PI / 4);

// Build right-side controls once:
// 季节 (夏装/秋装/冬装) · 校服配色 (青绿/黑黄红/天蓝) · 上衣 · 裤子 · 主角 · 头套 · 校园 NPC 校服
const clothes = $('clothes');
clothes.innerHTML = '';

function mkFieldset(id, legendHtml) {
  const fs = document.createElement('fieldset');
  fs.id = id;
  fs.innerHTML = `<legend>${legendHtml}</legend><div></div>`;
  clothes.append(fs);
  return fs;
}

// 1. Season tabs (夏装 / 秋装 / 冬装 — strictly no 春装)
const seasonFs = mkFieldset('fit-season', '服装季节<span id="seasonNote"></span>');
for (const [sk, sObj] of Object.entries(seasons)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = sk;
  b.dataset.season = sk;
  b.textContent = sObj.label;
  b.onclick = () => {
    if (!toneSupportsSeason(draft.tone, sk)) return;
    const allowed = seasons[sk].coats;
    if (!allowed.includes(draft.coat)) draft.coat = allowed[0];
    update();
  };
  seasonFs.lastChild.append(b);
}

// 2. Uniform color (青绿 / 黑黄红 / 天蓝)
const toneFs = mkFieldset('fit-tone', '校服配色');
for (const [v, text] of Object.entries(choices.tone)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.slot = 'tone';
  b.innerHTML = `<i class="swatch" style="--sw:${toneSwatches[v]}"></i>${text}`;
  b.onclick = () => {
    draft.tone = v;
    if (dialogKind === 'entry' && !npcPinned) draftNpcTone = v;
    update();
  };
  toneFs.lastChild.append(b);
}

// 3. Top / Jacket (上衣 — filtered to current season)
const coatFs = mkFieldset('fit-coat', '上衣');
for (const [v, text] of Object.entries(coatShortLabels)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.slot = 'coat';
  b.textContent = text;
  b.onclick = () => {
    draft.coat = v;
    update();
  };
  coatFs.lastChild.append(b);
}

// 4. Pants (下衣 / 裤子)
const pantsFs = mkFieldset('fit-pants', '下衣 · 裤子');
for (const [v, text] of Object.entries(choices.pants)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.slot = 'pants';
  b.textContent = text;
  b.onclick = () => { draft.pants = v; update(); };
  pantsFs.lastChild.append(b);
}

// 5. Character & Head
const whoFs = mkFieldset('fit-who', '主角');
for (const [v, text] of Object.entries(choices.who)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.slot = 'who';
  b.textContent = text;
  b.onclick = () => { draft.who = v; update(); };
  whoFs.lastChild.append(b);
}

const headFs = mkFieldset('fit-head', '头套<span id="hatName"></span>');
for (const [v, text] of Object.entries(choices.head)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.slot = 'head';
  b.innerHTML = icon(glyphs[v]);
  b.title = text;
  b.setAttribute('aria-label', text);
  b.onclick = () => { draft.head = v; update(); };
  headFs.lastChild.append(b);
}

// 6. Campus NPC Uniform selector (separate from player outfit)
const npcFs = mkFieldset('fit-npcTone', '校园 NPC 校服<span id="npcToneHint"></span>');
for (const [v, text] of Object.entries(choices.tone)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = v;
  b.dataset.npc = v;
  b.innerHTML = `<i class="swatch" style="--sw:${toneSwatches[v]}"></i>${text}`;
  b.onclick = () => {
    draftNpcTone = v;
    npcPinned = true;
    syncControls();
  };
  npcFs.lastChild.append(b);
}
const npcActionRow = document.createElement('div');
npcActionRow.className = 'npc-reload-row';
npcActionRow.innerHTML = `<button type="button" id="reloadNpcBtn" hidden>更换 NPC 校服（需重新加载）</button><p id="npcRuleNote" class="npc-note"></p>`;
npcFs.append(npcActionRow);

// 7. Classroom entry mode selector (entry dialog only): default = 光圈交互 (portal), opt-in = 全教室直进 (open)
const roomModeFs = mkFieldset('fit-roomMode', '教室开放方式<span id="roomModeBadge">默认流畅</span>');
for (const [val, title] of [
  ['portal', '光圈交互（默认）'],
  ['open', '全教室直进（高开销）'],
]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.value = val;
  b.dataset.roomMode = val;
  b.textContent = title;
  b.onclick = () => {
    draftClassroomMode = val;
    saveClassroomMode(val);
    syncControls();
  };
  roomModeFs.lastChild.append(b);
}
const roomModeNote = document.createElement('p');
roomModeNote.id = 'classroomModeNote';
roomModeNote.className = 'room-mode-note';
roomModeFs.append(roomModeNote);

const reloadNpcBtn = $('reloadNpcBtn');
const npcRuleNote = $('npcRuleNote');

reloadNpcBtn.onclick = async () => {
  if (dialogKind !== 'backpack' || reloadingNpc || !applyNpcTone || draftNpcTone === activeNpcTone) return;
  reloadingNpc = true;
  reloadNpcBtn.disabled = true;
  reloadNpcBtn.textContent = '正在重新加载校园 NPC 校服…';
  try {
    activeNpcTone = await applyNpcTone(draftNpcTone);
    saveNpcTone(activeNpcTone);
    syncControls();
  } catch (e) {
    console.error(e);
    reloadNpcBtn.textContent = '加载失败，点此重试';
    reloadNpcBtn.disabled = false;
  } finally {
    reloadingNpc = false;
  }
};

function syncControls() {
  draft = outfit(draft);
  const curSeason = seasonOfCoat(draft.coat);

  // Sync season buttons
  for (const b of seasonFs.querySelectorAll('[data-season]')) {
    const sk = b.dataset.season;
    const ok = toneSupportsSeason(draft.tone, sk);
    b.disabled = launched || !ok;
    b.setAttribute('aria-pressed', String(curSeason === sk));
    b.title = seasons[sk].label;
  }
  $('seasonNote').textContent = '可选夏装 / 秋装 / 冬装';

  // Sync top/jacket options for current season
  const allowedCoats = seasons[curSeason].coats;
  for (const b of coatFs.querySelectorAll('[data-slot="coat"]')) {
    b.hidden = !allowedCoats.includes(b.value);
    b.disabled = launched;
    b.setAttribute('aria-pressed', String(draft.coat === b.value));
  }
  coatFs.lastChild.style.gridTemplateColumns = allowedCoats.length === 1 ? '1fr' : 'repeat(2,1fr)';

  // Sync other slot buttons
  for (const b of menu.querySelectorAll('[data-slot]')) {
    if (b.dataset.slot === 'coat') continue;
    b.disabled = launched;
    b.setAttribute('aria-pressed', String(draft[b.dataset.slot] === b.value));
  }

  // Sync NPC tone buttons
  for (const b of npcFs.querySelectorAll('[data-npc]')) {
    b.disabled = launched || reloadingNpc;
    b.setAttribute('aria-pressed', String(draftNpcTone === b.value));
  }

  // Sync Classroom entry mode (visible on entry dialog before loading 3D campus)
  roomModeFs.hidden = dialogKind !== 'entry';
  for (const b of roomModeFs.querySelectorAll('[data-room-mode]')) {
    b.disabled = launched;
    b.setAttribute('aria-pressed', String(draftClassroomMode === b.value));
  }
  const badge = $('roomModeBadge');
  if (badge) badge.textContent = draftClassroomMode === 'open' ? '需加载更多资源' : '默认推荐 · 流畅';
  roomModeNote.classList.toggle('warn', draftClassroomMode === 'open');
  roomModeNote.textContent =
    draftClassroomMode === 'open'
      ? '⚠️ 提示：全教室直进开放会额外加载更多教室与课桌模型资源，内存占用更高，手机或中低配设备可能会造成卡顿。'
      : '光圈交互说明：全校教室均已开放，但无法直接穿门进入——走到教室门口光圈处按 E 或点击即可切换场景进入（随机呈现 5 套差异化教室实景），运行更流畅。';

  $('hatName').textContent = choices.head[draft.head];
  $('stature').textContent = `${cast[draft.who].label}　${Math.round(cast[draft.who].height * 100)} cm`;

  if (dialogKind === 'entry') {
    $('npcToneHint').textContent = '进场前选定';
    reloadNpcBtn.hidden = true;
    npcRuleNote.textContent = '进场后校园 NPC 默认穿此色校服；你自己的校服随时可在游戏内背包自由更换，互不影响。';
  } else {
    $('npcToneHint').textContent = `当前：${choices.tone[activeNpcTone]}`;
    reloadNpcBtn.hidden = false;
    const same = draftNpcTone === activeNpcTone;
    if (!reloadingNpc) {
      reloadNpcBtn.disabled = same;
      reloadNpcBtn.textContent = same
        ? `校园 NPC 当前已是${choices.tone[activeNpcTone]}校服`
        : `加载并更换 NPC 为${choices.tone[draftNpcTone]}校服`;
    }
    npcRuleNote.textContent = '上方换装仅立即更换你自己的校服；更换校园 NPC 校服需短暂重新加载。';
  }
}

async function update() {
  const token = ++revision;
  syncControls();
  go.disabled = true;
  $('retryFit').hidden = true;
  label.textContent = '正在准备校服…';
  try {
    if (!renderer) setup();
    const gl = await loadStudent(draft.who);
    if (token !== revision || !menu.open) return;
    if (!previews.has(draft.who)) previews.set(draft.who, student(draft.who, gl));
    display?.root.removeFromParent();
    display = previews.get(draft.who);
    scene.add(display.root);
    display.dress(draft);
    display.pose('Idle', 0.12, 0, true);
    draw();
    label.textContent = '拖动旋转';
    go.disabled = false;
  } catch (e) {
    console.error(e);
    label.textContent = '角色未载入';
    $('retryFit').hidden = false;
  }
}

$('retryFit').onclick = update;
$('cancelFit').onclick = () => (dialogKind === 'entry' && launched) ? location.reload() : menu.close();
menu.oncancel = e => { if (dialogKind === 'entry' && launched) e.preventDefault(); };
menu.onclose = () => { teardownStudio(); };

go.onclick = async () => {
  if (launched || go.disabled) return;
  if (dialogKind === 'backpack') {
    go.disabled = launched = true;
    const frozen = Object.freeze(outfit(draft));
    try {
      await applyBackpack?.(frozen);
      saveLook(frozen);
      menu.close();
    } catch (e) {
      console.error(e);
      label.textContent = '换装失败，请重试';
    } finally {
      go.disabled = launched = false;
    }
    return;
  }

  $('startAt').disabled = go.disabled = launched = true;
  $('cancelFit').textContent = '取消载入';
  $('cancelFit').ariaLabel = '取消载入';
  syncControls();
  try {
    const frozen = Object.freeze(outfit(draft));
    const chosenNpcTone = normalizeTone(draftNpcTone, frozen.tone);
    saveClassroomMode(draftClassroomMode);
    await applyEntry(selectedMode, frozen, undefined, chosenNpcTone, draftClassroomMode);
    saveLook(frozen);
    saveNpcTone(chosenNpcTone);
    menu.close();
  } catch (e) {
    console.error(e);
    label.textContent = '进入失败，请重试';
    $('enterLabel').textContent = '重新载入校园';
  } finally {
    $('startAt').disabled = go.disabled = launched = false;
    $('cancelFit').textContent = '返回';
    $('cancelFit').ariaLabel = '返回模式选择';
    syncControls();
  }
};

export function wardrobe(onDress) {
  applyEntry = onDress;
  const route = $('startAt');
  route.onchange = () => { if (route.value) history.replaceState(history.state, '', '#' + route.value); };
  return mode => {
    dialogKind = 'entry';
    menu.dataset.kind = 'entry';
    menu.dataset.choice = selectedMode = mode;
    draft = readLook();
    draftNpcTone = readNpcTone(draft.tone);
    draftClassroomMode = readClassroomMode();
    activeNpcTone = draftNpcTone;
    npcPinned = false;
    spin = -0.29;
    const online = mode === 'online';
    $('fitTitle').textContent = '选择形象';
    $('cancelFit').textContent = '返回';
    $('cancelFit').ariaLabel = '返回模式选择';
    $('modeTitle').textContent = online ? '联机 · 大世界' : '自由探索';
    $('fitMode').textContent = online ? '同场共享形象和位置' : '单机 · 不共享位置';
    $('enterLabel').textContent = online ? '确认并加入大世界' : '确认并开始探索';
    $('fitRoute').hidden = false;
    $('fitLinks').hidden = false;
    const hash = location.hash.slice(1);
    route.querySelector('[value=""]')?.remove();
    route.value = hash || 'hall-north';
    if (route.selectedIndex < 0) {
      const link = new Option('链接指定视角', '', true, true);
      link.disabled = true;
      route.add(link);
    }
    mapOption(selectedMode === 'online' ? account : null);
    menu.showModal();
    $('fitTitle').focus({ preventScroll: true });
    menu.scrollTop = 0;
    update();
  };
}

export function openBackpack({ look, npcTone, mode, onDress, onNpcTone }) {
  dialogKind = 'backpack';
  menu.dataset.kind = 'backpack';
  selectedMode = mode || 'solo';
  applyBackpack = onDress;
  applyNpcTone = onNpcTone;
  draft = outfit(look);
  activeNpcTone = normalizeTone(npcTone, draft.tone);
  draftNpcTone = activeNpcTone;
  npcPinned = true;
  spin = -0.29;
  $('fitTitle').textContent = '校园背包 · 换装';
  $('cancelFit').textContent = '关闭';
  $('cancelFit').ariaLabel = '关闭背包';
  $('modeTitle').textContent = '校园背包';
  $('enterLabel').textContent = '换上这套校服';
  $('fitRoute').hidden = true;
  $('fitLinks').hidden = true;
  mapOption(selectedMode === 'online' ? account : null);
  menu.showModal();
  $('fitTitle').focus({ preventScroll: true });
  menu.scrollTop = 0;
  update();
}
