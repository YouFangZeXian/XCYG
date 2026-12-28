// Unified Xichuan High School game clock & Summer Daily Schedule (夏季作息时间表).
// Game-time rate: 1 game minute = 3 real seconds (40-min class = 120 real seconds).
// Both lighting/weather and NPC schedules follow this game clock instead of real-world time.

export const MS_PER_GAME_MINUTE = 3000;
export const GAME_MINUTES_PER_DAY = 1440;
export const DEFAULT_START_MINUTE = 7 * 60 + 50; // 07:50 上午第一节
const SESSION_KEY = 'xc:game-clock:v1';

export const times = {
  auto: '跟随游戏时间',
  day: '晴朗白天',
  dusk: '金色黄昏',
  night: '校园夜晚',
};

export const weatherLabels = {
  auto: '跟随游戏天气',
  clear: '晴朗',
  overcast: '微阴',
  rain: '细雨',
  snow: '初雪',
};

// Exact Summer Daily Schedule (夏季作息时间表) from campus timetable photo.
// zone: 'sleep' | 'commute' | 'class' | 'canteen' | 'break' | 'exercise' | 'nap' | 'dismissal' | 'dorm_quiet'
export const SCHEDULE = [
  { start: 0,    end: 300,  id: 'sleep-am',     label: '熄灯休息',         short: '熄灯',     zone: 'sleep',      board: 'standby' },
  { start: 300,  end: 315,  id: 'wakeup',       label: '起床 · 进班',      short: '起床',     zone: 'commute',    board: 'morning-prep' },
  { start: 315,  end: 365,  id: 'read-1',       label: '早读1（读励志信）', short: '早读1',    zone: 'class',      board: 'chinese-read' },
  { start: 365,  end: 410,  id: 'study-am',     label: '早自习',           short: '早自习',   zone: 'class',      board: 'english-vocab' },
  { start: 410,  end: 425,  id: 'breakfast',    label: '早饭时间',         short: '早饭',     zone: 'canteen',    board: 'meal-breakfast' },
  { start: 425,  end: 465,  id: 'self-am',      label: '上午自习',         short: '上午自习', zone: 'class',      board: 'math-func' },
  { start: 465,  end: 470,  id: 'break-am0',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'math-func' },
  { start: 470,  end: 510,  id: 'am-1',         label: '上午第一节',       short: '上午一节', zone: 'class',      board: 'math-conic' },
  { start: 510,  end: 520,  id: 'break-am1',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'math-conic' },
  { start: 520,  end: 560,  id: 'am-2',         label: '上午第二节',       short: '上午二节', zone: 'class',      board: 'physics-em' },
  { start: 560,  end: 585,  id: 'exercise',     label: '课间操',           short: '课间操',   zone: 'exercise',   board: 'break-exercise' },
  { start: 585,  end: 625,  id: 'am-3',         label: '上午第三节',       short: '上午三节', zone: 'class',      board: 'english-read' },
  { start: 625,  end: 635,  id: 'break-am3',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'english-read' },
  { start: 635,  end: 675,  id: 'am-4',         label: '上午第四节',       short: '上午四节', zone: 'class',      board: 'chem-organic' },
  { start: 675,  end: 680,  id: 'break-am4',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'chem-organic' },
  { start: 680,  end: 720,  id: 'am-5',         label: '上午第五节',       short: '上午五节', zone: 'class',      board: 'bio-genetics' },
  { start: 720,  end: 740,  id: 'lunch',        label: '午饭时间',         short: '午饭',     zone: 'canteen',    board: 'meal-lunch' },
  { start: 740,  end: 790,  id: 'math-study',   label: '数学自习',         short: '数学自习', zone: 'class',      board: 'math-solid' },
  { start: 790,  end: 840,  id: 'nap',          label: '午休时间',         short: '午休',     zone: 'nap',        board: 'noon-rest' },
  { start: 840,  end: 865,  id: 'pm-commute',   label: '午休结束 · 进班',  short: '进班',     zone: 'commute',    board: 'pm-prep' },
  { start: 865,  end: 870,  id: 'pm-pledge',    label: '读励志信',         short: '读励志信', zone: 'class',      board: 'chinese-pledge' },
  { start: 870,  end: 910,  id: 'pm-1',         label: '下午第一节',       short: '下午一节', zone: 'class',      board: 'chinese-essay' },
  { start: 910,  end: 920,  id: 'break-pm1',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'chinese-essay' },
  { start: 920,  end: 960,  id: 'pm-2',         label: '下午第二节',       short: '下午二节', zone: 'class',      board: 'math-prob' },
  { start: 960,  end: 970,  id: 'break-pm2',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'math-prob' },
  { start: 970,  end: 1010, id: 'pm-3',         label: '下午第三节',       short: '下午三节', zone: 'class',      board: 'physics-mech' },
  { start: 1010, end: 1020, id: 'break-pm3',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'physics-mech' },
  { start: 1020, end: 1060, id: 'pm-4',         label: '下午第四节',       short: '下午四节', zone: 'class',      board: 'chem-elec' },
  { start: 1060, end: 1070, id: 'break-pm4',    label: '课间休息',         short: '课间',     zone: 'break',      board: 'chem-elec' },
  { start: 1070, end: 1110, id: 'pm-5',         label: '下午第五节',       short: '下午五节', zone: 'class',      board: 'english-write' },
  { start: 1110, end: 1140, id: 'dinner',       label: '晚饭时间',         short: '晚饭',     zone: 'canteen',    board: 'meal-dinner' },
  { start: 1140, end: 1180, id: 'eve-1',        label: '晚自习第一节',     short: '晚自习一', zone: 'class',      board: 'math-conic' },
  { start: 1180, end: 1190, id: 'break-eve1',   label: '课间休息',         short: '课间',     zone: 'break',      board: 'math-conic' },
  { start: 1190, end: 1230, id: 'eve-2',        label: '晚自习第二节',     short: '晚自习二', zone: 'class',      board: 'physics-em' },
  { start: 1230, end: 1240, id: 'break-eve2',   label: '课间休息',         short: '课间',     zone: 'break',      board: 'physics-em' },
  { start: 1240, end: 1330, id: 'eve-3',        label: '晚自习第三节',     short: '晚自习三', zone: 'class',      board: 'math-solid' },
  { start: 1330, end: 1345, id: 'dismissal',    label: '放学跑步回寝 · 洗漱', short: '跑步回寝', zone: 'dismissal', board: 'evening-end' },
  { start: 1345, end: 1350, id: 'dorm-read',    label: '寝室看书',         short: '寝室看书', zone: 'dorm_quiet', board: 'standby' },
  { start: 1350, end: 1440, id: 'sleep-pm',     label: '熄灯休息',         short: '熄灯',     zone: 'sleep',      board: 'standby' },
];

export const SCHEDULE_PRESETS = [
  { label: '05:15 早读',   minute: 5 * 60 + 15 },
  { label: '06:50 早饭',   minute: 6 * 60 + 50 },
  { label: '07:50 上午一节', minute: 7 * 60 + 50 },
  { label: '09:20 课间操', minute: 9 * 60 + 20 },
  { label: '12:00 午饭',   minute: 12 * 60 },
  { label: '12:20 数学自习', minute: 12 * 60 + 20 },
  { label: '13:10 午休',   minute: 13 * 60 + 10 },
  { label: '14:30 下午一节', minute: 14 * 60 + 30 },
  { label: '17:50 黄昏课堂', minute: 17 * 60 + 50 },
  { label: '18:30 晚饭',   minute: 18 * 60 + 30 },
  { label: '19:00 晚自习', minute: 19 * 60 },
  { label: '22:10 跑步回寝', minute: 22 * 60 + 10 },
  { label: '22:30 熄灯',   minute: 22 * 60 + 30 },
];

// Deterministic game-time weather cycle (changes smoothly every 3 game hours = 9 real minutes).
// Weighted toward clear sunny campus skies with periodic overcast, rain, and occasional light snow.
const WEATHER_BLOCKS = [
  'clear',    // 00:00-03:00
  'clear',    // 03:00-06:00
  'clear',    // 06:00-09:00 (bright sunny morning default)
  'clear',    // 09:00-12:00
  'overcast', // 12:00-15:00
  'clear',    // 15:00-18:00
  'clear',    // 18:00-21:00
  'clear',    // 21:00-24:00
  // Day 2
  'clear', 'overcast', 'clear', 'rain', 'rain', 'overcast', 'clear', 'clear',
  // Day 3
  'clear', 'clear', 'clear', 'overcast', 'clear', 'clear', 'overcast', 'snow',
];

function parseTimeParam(str) {
  if (!str) return null;
  const m = String(str).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

// Anchor state: { realMs, gameTotalMinutes }
let anchor = null;
const listeners = new Set();

function loadAnchor() {
  if (anchor) return anchor;
  const urlTime = typeof location !== 'undefined'
    ? parseTimeParam(new URLSearchParams(location.search).get('time'))
    : null;
  if (urlTime !== null) {
    anchor = { realMs: Date.now(), gameTotalMinutes: urlTime };
    return anchor;
  }
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Number.isFinite(parsed?.realMs) && Number.isFinite(parsed?.gameTotalMinutes)) {
        anchor = parsed;
        return anchor;
      }
    }
  } catch {}
  anchor = { realMs: Date.now(), gameTotalMinutes: DEFAULT_START_MINUTE };
  saveAnchor();
  return anchor;
}

function saveAnchor() {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(anchor));
  } catch {}
}

export function setGameMinute(minuteOfDay, dayIndex = null) {
  const cur = gameClock();
  const day = dayIndex !== null ? dayIndex : cur.day;
  const clamped = ((minuteOfDay % GAME_MINUTES_PER_DAY) + GAME_MINUTES_PER_DAY) % GAME_MINUTES_PER_DAY;
  anchor = { realMs: Date.now(), gameTotalMinutes: day * GAME_MINUTES_PER_DAY + clamped };
  saveAnchor();
  emit();
  return gameClock();
}

export function gameTotalMinutes(nowMs = Date.now()) {
  const a = loadAnchor();
  const elapsedMinutes = Math.max(0, (nowMs - a.realMs) / MS_PER_GAME_MINUTE);
  return a.gameTotalMinutes + elapsedMinutes;
}

export function scheduleAt(minuteOfDay) {
  const m = ((Math.floor(minuteOfDay) % GAME_MINUTES_PER_DAY) + GAME_MINUTES_PER_DAY) % GAME_MINUTES_PER_DAY;
  for (const slot of SCHEDULE) {
    if (m >= slot.start && m < slot.end) return slot;
  }
  return SCHEDULE[0];
}

export function phaseAt(minuteOfDay) {
  const m = ((minuteOfDay % GAME_MINUTES_PER_DAY) + GAME_MINUTES_PER_DAY) % GAME_MINUTES_PER_DAY;
  // Dawn 05:25-06:35, Day 06:35-17:25, Dusk 17:25-19:00, Night 19:00-05:25
  if (m < 325 || m >= 1140) return 'night';
  if (m < 395 || m >= 1045) return 'dusk';
  return 'day';
}

export function weatherAt(totalMinutes) {
  const blockIdx = Math.floor(Math.max(0, totalMinutes) / 180) % WEATHER_BLOCKS.length;
  return WEATHER_BLOCKS[blockIdx];
}

export function gameClock(nowMs = Date.now()) {
  const total = gameTotalMinutes(nowMs);
  const day = Math.floor(total / GAME_MINUTES_PER_DAY);
  const minuteFloat = total - day * GAME_MINUTES_PER_DAY;
  const minuteOfDay = Math.floor(minuteFloat) % GAME_MINUTES_PER_DAY;
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const label = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const slot = scheduleAt(minuteOfDay);
  const phase = phaseAt(minuteFloat);
  const weather = weatherAt(total);
  return {
    day,
    total,
    minuteFloat,
    minuteOfDay,
    hour,
    minute,
    label,
    phase,
    weather,
    slot,
    npcActive: slot.zone !== 'sleep',
  };
}

// Backward-compatible exports used by pixel/game.js and classroom-cast.js
export function npcAllowed(nowMs = Date.now()) {
  const ms = nowMs instanceof Date ? nowMs.getTime() : nowMs;
  return gameClock(ms).npcActive;
}

export function campusTime(nowMs = Date.now()) {
  const ms = nowMs instanceof Date ? nowMs.getTime() : nowMs;
  const c = gameClock(ms);
  return { label: c.label, phase: c.phase, weather: c.weather, slot: c.slot };
}

let ticker = null;
function emit() {
  const state = gameClock();
  for (const el of document.querySelectorAll('[data-clock]')) el.textContent = state.label;
  for (const el of document.querySelectorAll('[data-period]')) el.textContent = state.slot.short;
  for (const el of document.querySelectorAll('[data-period-full]')) el.textContent = state.slot.label;
  for (const fn of listeners) {
    try { fn(state); } catch (e) { console.error(e); }
  }
}

function ensureTicker() {
  if (ticker) return;
  // Tick every 1000ms (3 ticks per game minute) so clock & schedule transitions feel snappy.
  ticker = setInterval(emit, 1000);
  document.addEventListener('visibilitychange', emit);
  window.addEventListener('pageshow', emit);
}

export function watchGameClock(fn) {
  listeners.add(fn);
  ensureTicker();
  fn(gameClock());
  return () => listeners.delete(fn);
}

export function watchNpcHours(apply) {
  let previous = null;
  return watchGameClock((state) => {
    if (state.npcActive !== previous) {
      previous = state.npcActive;
      apply(state.npcActive, state);
    }
  });
}

export function watchTime(apply) {
  const url = new URL(location.href);
  const requested = url.searchParams.get('light');
  let mode = Object.hasOwn(times, requested) ? requested : 'auto';
  let last;
  function refresh(state = gameClock()) {
    const current = mode === 'auto' ? state.phase : mode;
    if (last !== current) {
      last = current;
      document.body.dataset.phase = current;
      apply(current, state);
    }
  }
  const control = document.querySelector('#timeMode');
  if (control && !control.dataset.bound) {
    control.dataset.bound = '1';
    control.replaceChildren();
    for (const [value, label] of Object.entries(times)) control.add(new Option(label, value));
    control.value = mode;
    control.onchange = () => {
      const next = new URL(location.href);
      if (control.value === 'auto') next.searchParams.delete('light');
      else next.searchParams.set('light', control.value);
      history.replaceState(null, '', next);
      mode = control.value;
      last = undefined;
      refresh();
    };
  }
  return watchGameClock(refresh);
}
