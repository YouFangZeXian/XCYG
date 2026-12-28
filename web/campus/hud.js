// Cross-platform adaptive HUD controller for 淅川一高 3D campus exploration.
// Handles:
// 1. Multi-signal input capability detection (Pointer Events, pointer/any-pointer/hover/any-hover,
//    maxTouchPoints, viewport size & live input events with anti-flicker hysteresis).
// 2. Three dedicated layouts: desktop | mobile-portrait | mobile-landscape.
// 3. Three HUD display levels: full (完整) | compact (精简) | immersive (沉浸).
// 4. Dynamic idle fade (dims non-essential chrome while keeping core touch controls operable).
// 5. Collapsible speed badge, secondary overflow menu, mode-aware desktop keycap guide, and pointer lock.

const INPUT_PREF_KEY = 'xc:hud:inputMode:v1'; // 'auto' | 'mouse' | 'touch'
const LEVEL_PREF_KEY = 'xc:hud:level:v1';     // 'full' | 'compact' | 'immersive'
const FADE_PREF_KEY  = 'xc:hud:autoFade:v1';  // '1' | '0'

const $ = (id) => document.getElementById(id);

function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function writePref(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {}
}

export function createHudController(hooks) {
  let inputPref = readPref(INPUT_PREF_KEY, 'auto');
  if (!['auto', 'mouse', 'touch'].includes(inputPref)) inputPref = 'auto';

  let hudLevel = readPref(LEVEL_PREF_KEY, 'full');
  if (!['full', 'compact', 'immersive'].includes(hudLevel)) hudLevel = 'full';
  // Never start trapped in immersive on reload; restore full or compact cleanly
  if (hudLevel === 'immersive') hudLevel = 'full';

  let autoFade = readPref(FADE_PREF_KEY, '1') !== '0';
  let liveHint = null; // null | 'mouse' | 'touch'
  let lastHintSwitch = 0;
  let lastTouchSignal = 0;
  let pointerLocked = false;
  let guideCollapsed = false;
  let speedExpanded = false;
  let moreOpen = false;
  let idleTimer = null;

  const mqCoarse = matchMedia('(pointer: coarse)');
  const mqAnyCoarse = matchMedia('(any-pointer: coarse)');
  const mqFine = matchMedia('(pointer: fine)');
  const mqHover = matchMedia('(hover: hover)');
  const mqAnyHover = matchMedia('(any-hover: hover)');

  function detectAutoInput() {
    if (liveHint) return liveHint;
    const coarse = mqCoarse.matches;
    const fine = mqFine.matches;
    const hover = mqHover.matches;
    const anyHover = mqAnyHover.matches;
    const anyCoarse = mqAnyCoarse.matches;
    const touchPoints = navigator.maxTouchPoints || 0;
    const minDim = Math.min(window.innerWidth, window.innerHeight);

    // Pure mouse/trackpad desktop
    if (fine && hover && !coarse && touchPoints === 0) return 'mouse';
    // Pure touch phone / tablet without mouse
    if (coarse && !anyHover) return 'touch';
    // Small phone-sized viewport with touch capability
    if (anyCoarse && touchPoints > 0 && minDim <= 540) return 'touch';
    // Hybrid device (iPad + mouse/keyboard or touchscreen laptop): prefer mouse when fine+hover is primary
    if (fine && hover) return 'mouse';
    return coarse || touchPoints > 0 ? 'touch' : 'mouse';
  }

  function resolveInputMode() {
    if (inputPref === 'mouse') return 'mouse';
    if (inputPref === 'touch') return 'touch';
    return detectAutoInput();
  }

  function resolveLayout() {
    const input = resolveInputMode();
    if (input === 'mouse') return 'desktop';
    const w = window.innerWidth || document.documentElement.clientWidth || 390;
    const h = window.innerHeight || document.documentElement.clientHeight || 844;
    return w > h ? 'mobile-landscape' : 'mobile-portrait';
  }

  function syncLayout() {
    const input = resolveInputMode();
    const layout = resolveLayout();
    const prevLayout = document.body.dataset.hudLayout;
    document.body.dataset.inputMode = input;
    document.body.dataset.hudLayout = layout;
    document.body.dataset.hudLevel = hudLevel;
    document.body.classList.toggle('hud-touch', input === 'touch');
    document.body.classList.toggle('hud-desktop', input === 'mouse');

    // Update Settings UI active pills
    const inputWrap = $('hudInputMode');
    if (inputWrap) {
      for (const b of inputWrap.querySelectorAll('button[data-val]')) {
        b.ariaPressed = String(b.dataset.val === inputPref);
      }
    }
    const levelWrap = $('hudDisplayLevel');
    if (levelWrap) {
      for (const b of levelWrap.querySelectorAll('button[data-val]')) {
        b.ariaPressed = String(b.dataset.val === hudLevel);
      }
    }
    const fadeToggle = $('hudAutoFade');
    if (fadeToggle) fadeToggle.checked = autoFade;

    const statusBadge = $('hudInputStatus');
    if (statusBadge) {
      const modeName = input === 'touch' ? '触屏操作' : '键鼠操作';
      const layoutName =
        layout === 'desktop' ? '电脑布局' : layout === 'mobile-landscape' ? '手机横屏' : '手机竖屏';
      statusBadge.textContent = `当前：${modeName} · ${layoutName}`;
    }

    // Sync desktop keycap guide collapse with compact/full
    syncKeyGuide();

    if (prevLayout !== layout) {
      hooks.onLayoutChange?.(layout, input);
    }
  }

  function setInputPref(next) {
    if (!['auto', 'mouse', 'touch'].includes(next)) return;
    inputPref = next;
    liveHint = null;
    writePref(INPUT_PREF_KEY, next);
    syncLayout();
    const names = { auto: '自动识别', mouse: '键鼠模式', touch: '触屏模式' };
    hooks.toast?.(`输入模式已切换为：${names[next]}`);
  }

  function setHudLevel(next, opts = {}) {
    if (!['full', 'compact', 'immersive'].includes(next)) return;
    const prev = hudLevel;
    hudLevel = next;
    if (next !== 'immersive') writePref(LEVEL_PREF_KEY, next);
    guideCollapsed = next === 'compact';
    closeMoreMenu();
    collapseSpeed();

    if (next === 'immersive') {
      if (!opts.skipFs) hooks.enterImmersive?.();
    } else if (prev === 'immersive') {
      if (!opts.skipFs) hooks.exitImmersive?.();
    }
    syncLayout();
    bumpActivity();
    if (!opts.silent) {
      const labels = { full: '完整 HUD', compact: '精简 HUD', immersive: '沉浸模式' };
      hooks.toast?.(`已切换至${labels[next]}`);
    }
  }

  function cycleHudLevel() {
    if (hudLevel === 'full') setHudLevel('compact');
    else if (hudLevel === 'compact') setHudLevel('immersive');
    else setHudLevel('full');
  }

  // Dynamic idle fade (non-essential HUD fades gently; core touch controls remain fully active)
  function bumpActivity() {
    document.body.classList.remove('hud-idle');
    clearTimeout(idleTimer);
    if (!autoFade) return;
    idleTimer = setTimeout(() => {
      if (
        document.body.dataset.play !== 'lobby' &&
        !document.body.classList.contains('mapping') &&
        !document.body.classList.contains('ccd-on') &&
        !document.querySelector('dialog[open]') &&
        !moreOpen &&
        !speedExpanded
      ) {
        document.body.classList.add('hud-idle');
      }
    }, 6200);
  }

  // Anti-flicker hybrid live input switching (iPad + keyboard/mouse, touch laptops)
  window.addEventListener(
    'pointerdown',
    (e) => {
      bumpActivity();
      if (inputPref !== 'auto') return;
      const now = performance.now();
      if (e.pointerType === 'touch') {
        lastTouchSignal = now;
        if (liveHint !== 'touch' && now - lastHintSwitch > 1400) {
          liveHint = 'touch';
          lastHintSwitch = now;
          syncLayout();
        }
      } else if (
        e.pointerType === 'mouse' &&
        (mqAnyHover.matches || mqFine.matches) &&
        Math.min(window.innerWidth, window.innerHeight) >= 560 &&
        now - lastTouchSignal > 1200
      ) {
        if (liveHint !== 'mouse' && now - lastHintSwitch > 1600) {
          liveHint = 'mouse';
          lastHintSwitch = now;
          syncLayout();
        }
      }
    },
    { passive: true },
  );

  window.addEventListener(
    'keydown',
    (e) => {
      bumpActivity();
      if (inputPref !== 'auto') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (
        /^(Key[WASDFVXRBEPGMHQ]|Space|Arrow)/.test(e.code) &&
        Math.min(window.innerWidth, window.innerHeight) >= 560
      ) {
        const now = performance.now();
        if (liveHint !== 'mouse' && now - lastTouchSignal > 1200 && now - lastHintSwitch > 1600) {
          liveHint = 'mouse';
          lastHintSwitch = now;
          syncLayout();
        }
      }
    },
    { passive: true },
  );

  // Collapsible 1x Speed Badge
  const speedEl = $('speed');
  const speedToggle = $('speedToggle');
  function collapseSpeed() {
    speedExpanded = false;
    if (speedEl) speedEl.classList.remove('expanded');
    if (speedToggle) speedToggle.setAttribute('aria-expanded', 'false');
  }
  function toggleSpeed(e) {
    e?.stopPropagation();
    speedExpanded = !speedExpanded;
    if (speedEl) speedEl.classList.toggle('expanded', speedExpanded);
    if (speedToggle) speedToggle.setAttribute('aria-expanded', String(speedExpanded));
    bumpActivity();
  }
  if (speedToggle) speedToggle.addEventListener('click', toggleSpeed);

  // Secondary Overflow Menu (更多)
  const moreBtn = $('moreBtn');
  const moreMenu = $('moreMenu');
  function closeMoreMenu() {
    moreOpen = false;
    if (moreMenu) moreMenu.hidden = true;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
  }
  function toggleMoreMenu(e) {
    e?.stopPropagation();
    moreOpen = !moreOpen;
    if (moreMenu) moreMenu.hidden = !moreOpen;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', String(moreOpen));
    bumpActivity();
  }
  if (moreBtn) moreBtn.addEventListener('click', toggleMoreMenu);

  document.addEventListener('pointerdown', (e) => {
    if (moreOpen && moreMenu && !moreMenu.contains(e.target) && !moreBtn?.contains(e.target)) {
      closeMoreMenu();
    }
    if (speedExpanded && speedEl && !speedEl.contains(e.target)) {
      collapseSpeed();
    }
  });

  // Desktop Collapsible Keycap Operation Guide (reflecting ACTUAL campus.js bindings)
  const keyGuide = $('keyGuide');
  const keyGuideBody = $('keyGuideBody');
  const keyGuideTitle = $('keyGuideTitle');
  const keyGuideToggle = $('keyGuideToggle');
  const pointerLockBtn = $('pointerLockBtn');

  const KEY_MAPS = {
    walk: [
      { keys: ['W', 'A', 'S', 'D'], label: '移动' },
      { keys: ['鼠标'], label: '转动视角' },
      { keys: ['Space'], label: '跳跃' },
      { keys: ['X'], label: '蹲下 / 起身' },
      { keys: ['Shift'], label: '奔跑加速' },
      { keys: ['E'], label: '进出建筑' },
      { keys: ['V'], label: '切换人称' },
      { keys: ['R'], label: '正面视角' },
      { keys: ['F'], label: '自由飞行' },
      { keys: ['H'], label: '沉浸模式' },
    ],
    fly: [
      { keys: ['W', 'A', 'S', 'D'], label: '水平飞行' },
      { keys: ['E', 'Space'], label: '上升' },
      { keys: ['Q'], label: '下降' },
      { keys: ['Shift'], label: '高速飞行' },
      { keys: ['滚轮'], label: '镜头变焦' },
      { keys: ['F'], label: '落地漫游' },
      { keys: ['M'], label: '校园地图' },
    ],
    map: [
      { keys: ['点击'], label: '标记落点' },
      { keys: ['拖动'], label: '平移地图' },
      { keys: ['滚轮'], label: '缩放视野' },
      { keys: ['0'], label: '复位视角' },
      { keys: ['M', 'Esc'], label: '收起地图' },
    ],
  };

  let currentModeKey = 'walk';
  function renderKeyGuide(modeKey = currentModeKey) {
    currentModeKey = modeKey;
    if (!keyGuideBody) return;
    const rows = KEY_MAPS[modeKey] || KEY_MAPS.walk;
    const modeTitle = modeKey === 'fly' ? '自由飞行 · 键位' : modeKey === 'map' ? '校园地图 · 键位' : '角色漫游 · 键位';
    if (keyGuideTitle) keyGuideTitle.textContent = modeTitle;
    keyGuideBody.innerHTML = rows
      .map(
        (r) =>
          `<div class="kg-row"><span class="kg-keys">${r.keys.map((k) => `<kbd>${k}</kbd>`).join('')}</span><span class="kg-label">${r.label}</span></div>`,
      )
      .join('');
  }

  function syncKeyGuide() {
    if (!keyGuide) return;
    keyGuide.classList.toggle('collapsed', guideCollapsed);
    if (keyGuideToggle) keyGuideToggle.setAttribute('aria-expanded', String(!guideCollapsed));
  }

  if (keyGuideToggle) {
    keyGuideToggle.addEventListener('click', () => {
      guideCollapsed = !guideCollapsed;
      syncKeyGuide();
      bumpActivity();
    });
  }

  // Pointer Lock support for desktop mouse-look (Esc releases cleanly; dialogs/blur/inputs release safely)
  const canvas = $('view');
  function syncPointerLock() {
    pointerLocked = document.pointerLockElement === canvas;
    document.body.classList.toggle('pointer-locked', pointerLocked);
    if (pointerLockBtn) {
      pointerLockBtn.ariaPressed = String(pointerLocked);
      const span = pointerLockBtn.querySelector('span');
      if (span) span.textContent = pointerLocked ? '退出鼠标锁定 (Esc)' : '锁定鼠标视角 (L)';
    }
  }
  document.addEventListener('pointerlockchange', syncPointerLock);
  document.addEventListener('pointerlockerror', syncPointerLock);

  function requestLock() {
    if (resolveInputMode() !== 'mouse') return;
    if (!canvas?.requestPointerLock) {
      hooks.toast?.('当前浏览器不支持鼠标锁定');
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    try {
      const p = canvas.requestPointerLock();
      if (p?.catch) p.catch(() => {});
    } catch {}
  }

  function releaseLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {}
    }
  }

  function togglePointerLock() {
    if (pointerLocked) releaseLock();
    else requestLock();
  }

  if (pointerLockBtn) {
    pointerLockBtn.addEventListener('click', () => {
      closeMoreMenu();
      togglePointerLock();
    });
  }

  // Release pointer lock automatically when window blurs or any dialog opens
  window.addEventListener('blur', releaseLock);
  document.addEventListener('yf:pause', releaseLock);

  // Bind Settings controls
  const inputWrap = $('hudInputMode');
  if (inputWrap) {
    inputWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (btn) setInputPref(btn.dataset.val);
    });
  }
  const levelWrap = $('hudDisplayLevel');
  if (levelWrap) {
    levelWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (btn) {
        if (btn.dataset.val === 'immersive') $('lightPanel')?.close();
        setHudLevel(btn.dataset.val);
      }
    });
  }
  const fadeToggle = $('hudAutoFade');
  if (fadeToggle) {
    fadeToggle.addEventListener('change', () => {
      autoFade = fadeToggle.checked;
      writePref(FADE_PREF_KEY, autoFade ? '1' : '0');
      if (!autoFade) document.body.classList.remove('hud-idle');
      else bumpActivity();
    });
  }

  // Watch media query & viewport changes
  for (const mq of [mqCoarse, mqAnyCoarse, mqFine, mqHover, mqAnyHover]) {
    mq.addEventListener?.('change', syncLayout);
  }
  window.addEventListener('resize', syncLayout);
  window.addEventListener('orientationchange', () => {
    syncLayout();
    setTimeout(syncLayout, 100);
    setTimeout(syncLayout, 320);
  });
  if (screen.orientation?.addEventListener) {
    screen.orientation.addEventListener('change', () => {
      syncLayout();
      setTimeout(syncLayout, 100);
      setTimeout(syncLayout, 320);
    });
  }

  renderKeyGuide('walk');
  syncLayout();
  bumpActivity();

  return {
    get inputMode() {
      return resolveInputMode();
    },
    get layout() {
      return resolveLayout();
    },
    get level() {
      return hudLevel;
    },
    get pointerLocked() {
      return pointerLocked;
    },
    syncLayout,
    setHudLevel,
    cycleHudLevel,
    renderKeyGuide,
    closeMoreMenu,
    collapseSpeed,
    bumpActivity,
    togglePointerLock,
    releaseLock,
    onExternalImmersiveChange(isClean) {
      if (isClean && hudLevel !== 'immersive') {
        hudLevel = 'immersive';
        syncLayout();
      } else if (!isClean && hudLevel === 'immersive') {
        hudLevel = readPref(LEVEL_PREF_KEY, 'full');
        if (!['full', 'compact'].includes(hudLevel)) hudLevel = 'full';
        syncLayout();
      }
    },
  };
}
