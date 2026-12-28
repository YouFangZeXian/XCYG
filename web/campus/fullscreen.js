// Cross-platform mobile fullscreen, Android landscape orientation lock & PWA helper.
// - Android browsers (Chrome / Edge / Quark / Mi / Huawei / Firefox):
//   Supports native DOM Fullscreen API + `screen.orientation.lock('landscape')`, which lets users
//   play in true hardware landscape EVEN WHEN Android's system "Auto-Rotate" is OFF (portrait-locked)!
// - WeChat / QQ in-app WebView (which hard-locks native Android Activity to portrait):
//   Detects rejection and gives clear guidance to open in default browser for one-tap landscape.
// - iOS Safari: enters playable immersive mode and guides "Add to Home Screen" for zero-chrome app feel.

const DISMISS_KEY = 'xc:appguide:seen:v1';

export function setupFullscreen({ onToggleImmersive, onResize, toast }) {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isWeChat = /MicroMessenger|QQ\//i.test(ua);
  const isCoarse = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
  const isStandalone = () =>
    matchMedia('(display-mode: fullscreen)').matches ||
    matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone()) document.body.dataset.appMode = 'standalone';

  let deferredInstall = null;
  let landscapeLocked = false;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    syncInstallUi();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    document.body.dataset.appMode = 'standalone';
    syncInstallUi();
    toast?.('已添加到桌面，从桌面图标打开即可全屏像 App 一样运行');
  });

  // Keep canvas sized cleanly on visualViewport AND modern Android ScreenOrientation changes.
  const triggerResize = () => {
    onResize?.();
    setTimeout(() => onResize?.(), 100);
    setTimeout(() => onResize?.(), 320);
  };
  const vv = window.visualViewport;
  if (vv) {
    let raf = 0;
    vv.addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => onResize?.());
    });
  }
  if (screen.orientation?.addEventListener) {
    screen.orientation.addEventListener('change', () => {
      syncLandscapeUi();
      triggerResize();
    });
  }

  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const canNativeFs = () =>
    !isIOS &&
    Boolean(
      document.fullscreenEnabled ||
        document.webkitFullscreenEnabled ||
        document.documentElement.requestFullscreen ||
        document.documentElement.webkitRequestFullscreen,
    );

  async function enterNativeFullscreen() {
    if (!canNativeFs()) return false;
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await el.requestFullscreen();
        }
        return true;
      }
      if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  async function exitNativeFullscreen() {
    if (!fsEl()) return;
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch {}
  }

  function unlockOrientation() {
    landscapeLocked = false;
    try {
      screen.orientation?.unlock?.();
    } catch {}
    syncLandscapeUi();
  }

  function isLandscapeNow() {
    const type = screen.orientation?.type || '';
    if (type.startsWith('landscape')) return true;
    return window.innerWidth > window.innerHeight;
  }

  function syncLandscapeUi() {
    const land = isLandscapeNow();
    const label = land && landscapeLocked ? '退出横屏锁定' : '横屏全屏游玩';
    for (const id of ['menuLandscape', 'landscapeBtn', 'lobbyLandscape']) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (id === 'menuLandscape') {
        const sp = el.querySelector('span');
        if (sp) sp.textContent = label;
      } else {
        el.textContent = label;
      }
      el.ariaPressed = String(landscapeLocked && land);
    }
    const flip = document.getElementById('resumeLandscape');
    if (flip) {
      flip.hidden = !isCoarse || isIOS;
      flip.textContent = land ? '切回竖屏' : '横屏';
    }
  }

  // One-tap Android Landscape Fullscreen:
  // Enters DOM Fullscreen first (required by Chromium Screen Orientation API), then locks landscape
  // so Android phones with system Portrait Lock ON still rotate smoothly into hardware landscape!
  async function enterLandscape() {
    if (isWeChat) {
      toast?.('微信 / QQ 内置浏览器锁定了竖屏，点右上角 ··· →「在默认浏览器中打开」即可一键横屏全屏！');
      return false;
    }
    if (isIOS) {
      toast?.('请关闭苹果控制中心的「竖屏方向锁定」，横持手机即可自动横屏漫游');
      return false;
    }
    const gotFs = fsEl() ? true : await enterNativeFullscreen();
    if (screen.orientation?.lock) {
      try {
        await screen.orientation.lock('landscape');
        landscapeLocked = true;
        syncLandscapeUi();
        triggerResize();
        toast?.('已切换至横屏全屏模式');
        return true;
      } catch {
        // Fallback: try landscape-primary on some Android OEM browsers (MIUI / EMUI / ColorOS)
        try {
          await screen.orientation.lock('landscape-primary');
          landscapeLocked = true;
          syncLandscapeUi();
          triggerResize();
          toast?.('已切换至横屏全屏模式');
          return true;
        } catch {}
      }
    }
    syncLandscapeUi();
    triggerResize();
    if (isAndroid) {
      toast?.(
        gotFs
          ? '已进入全屏；如未自动横屏，请下拉手机通知栏开启「自动旋转」后横持手机'
          : '请下拉手机通知栏开启「自动旋转」并横持手机，或用 Chrome / 系统浏览器打开以支持一键横屏',
      );
    } else {
      toast?.('当前设备已支持自由调整窗口尺寸');
    }
    return false;
  }

  async function toggleLandscape() {
    if (landscapeLocked && isLandscapeNow()) {
      unlockOrientation();
      await exitNativeFullscreen();
      triggerResize();
      toast?.('已解除横屏锁定');
      return;
    }
    await enterLandscape();
  }

  // Sync if user exits native fullscreen via Android back gesture / Esc
  function onFsChange() {
    const active = Boolean(fsEl());
    document.body.classList.toggle('native-fs', active);
    if (!active) {
      if (landscapeLocked) unlockOrientation();
      if (document.body.classList.contains('clean') && isCoarse) {
        onToggleImmersive?.(false);
      }
    }
    syncLandscapeUi();
    triggerResize();
  }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  const installBtn = document.getElementById('installAppBtn');
  const guideDialog = document.getElementById('appGuide');
  const guideBody = document.getElementById('appGuideBody');

  function renderGuideContent() {
    if (!guideBody) return;
    if (isStandalone()) {
      guideBody.innerHTML =
        '<p>你当前已经以<strong>全屏桌面应用模式</strong>运行，无需再添加。</p><p>安卓可在设置或右上角菜单点「横屏全屏游玩」一键锁定横屏，不受系统竖屏锁限制。</p>';
      return;
    }
    if (isWeChat) {
      guideBody.innerHTML =
        '<p>微信 / QQ 内置浏览器会强制锁定竖屏并固定顶部标题栏。</p>' +
        '<ol><li>点击右上角 <strong>···</strong> 菜单</li><li>选择 <strong>在默认浏览器中打开</strong></li><li>安卓浏览器点「横屏全屏游玩」即可无视系统竖屏锁一键横屏全屏；苹果 Safari 点底部「分享 → 添加到主屏幕」即可无地址栏全屏运行。</li></ol>';
      return;
    }
    if (isIOS) {
      guideBody.innerHTML =
        '<p>苹果系统限制 Safari 网页直接隐藏地址栏，但<strong>添加到主屏幕</strong>后，从桌面图标打开即可彻底去掉地址栏，体验与原生 App 完全一致：</p>' +
        '<ol><li>点击 Safari 底部工具栏的 <strong>分享图标</strong>（方框向上箭头）</li><li>向下滑动并点击 <strong>添加到主屏幕</strong> → 右上角「添加」</li><li>返回手机桌面，点击 <strong>「放学以后」</strong> 图标启动，即可满屏无地址栏漫游！</li></ol>';
      return;
    }
    guideBody.innerHTML =
      '<p>安卓浏览器支持<strong>一键横屏全屏</strong>，也支持像 App 一样安装到手机桌面：</p>' +
      '<ol><li>点击菜单中的 <strong>「横屏全屏游玩」</strong>，即使手机开着竖屏锁定也能直接横屏满屏</li><li>或点浏览器右上角菜单 → <strong>添加到主屏幕 / 安装应用</strong>，之后从桌面图标一键全屏启动（后续更新自动生效，无需重新添加）。</li></ol>';
  }

  function showAppGuide() {
    if (!guideDialog) return;
    renderGuideContent();
    if (!guideDialog.open) guideDialog.showModal();
  }

  function syncInstallUi() {
    if (!installBtn) return;
    if (isStandalone()) {
      installBtn.hidden = true;
      return;
    }
    installBtn.hidden = false;
    installBtn.textContent = deferredInstall
      ? '安装到手机桌面（全屏 App 体验）'
      : isIOS
        ? '苹果手机全屏攻略（添加到主屏幕）'
        : isWeChat
          ? '去除顶部栏与竖屏锁定攻略'
          : '添加到手机桌面（全屏 App 体验）';
  }

  if (installBtn) {
    installBtn.onclick = async () => {
      document.getElementById('lightPanel')?.close();
      if (deferredInstall) {
        deferredInstall.prompt();
        const choice = await deferredInstall.userChoice.catch(() => null);
        if (choice?.outcome === 'accepted') deferredInstall = null;
        syncInstallUi();
        return;
      }
      showAppGuide();
    };
  }
  syncInstallUi();
  syncLandscapeUi();

  async function enter(wantNative = true) {
    onToggleImmersive?.(true);
    let gotNative = false;
    if (wantNative && canNativeFs()) {
      gotNative = await enterNativeFullscreen();
    }
    if (!gotNative && isCoarse && !isStandalone()) {
      let seen = false;
      try {
        seen = sessionStorage.getItem(DISMISS_KEY) === '1';
      } catch {}
      if (!seen) {
        try {
          sessionStorage.setItem(DISMISS_KEY, '1');
        } catch {}
        if (isWeChat) {
          toast?.('已收起顶部菜单；点右上角 ··· 在默认浏览器打开可解锁横屏与真全屏');
        } else if (isIOS) {
          toast?.('已收起顶栏；点 Safari 分享→添加到主屏幕，可像 App 一样彻底无地址栏');
        }
      }
    }
    syncLandscapeUi();
    triggerResize();
  }

  async function exit() {
    onToggleImmersive?.(false);
    if (landscapeLocked) unlockOrientation();
    await exitNativeFullscreen();
    syncLandscapeUi();
    triggerResize();
  }

  return { enter, exit, enterLandscape, toggleLandscape, showAppGuide, isStandalone, isCoarse };
}
