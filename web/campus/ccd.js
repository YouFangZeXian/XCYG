// Retro CCD camera mode: works in solo/online/walk/fly, supports selfie poses,
// explicit browser local-storage permission prompt, and IndexedDB photo album.

const PERM_KEY = 'xc-ccd-save-perm'; // 'granted' | 'denied'
const DB_NAME = 'xc-ccd-album';
const STORE = 'photos';

const FILTERS = [
  { id: 'ccd', label: '怀旧CCD', css: 'contrast(1.08) saturate(1.14) sepia(0.08)', tint: 'rgba(255,212,150,0.06)', vig: 0.34, grain: 10 },
  { id: 'fresh', label: '清透日系', css: 'brightness(1.06) contrast(1.03) saturate(1.08) hue-rotate(-3deg)', tint: 'rgba(180,235,255,0.07)', vig: 0.16, grain: 5 },
  { id: 'sunset', label: '落日胶片', css: 'contrast(1.09) saturate(1.22) sepia(0.22) brightness(1.02)', tint: 'rgba(255,148,54,0.12)', vig: 0.36, grain: 11 },
  { id: 'raw', label: '原图', css: 'none', tint: '', vig: 0, grain: 0 },
];

const POSES = [
  { id: 'tilt', label: '自然微笑' },
  { id: 'wave', label: '挥手打招呼' },
  { id: 'peace', label: '举手比耶' },
  { id: 'cheers', label: '放学举手' },
  { id: 'cool', label: '叉腰酷站' },
];

const ZOOMS = [1, 1.5, 2.2];

function beijingParts(d = new Date()) {
  const b = new Date(d.getTime() + 8 * 3600000);
  const pad = n => String(n).padStart(2, '0');
  return {
    yy: String(b.getUTCFullYear()).slice(-2),
    yyyy: b.getUTCFullYear(),
    mm: pad(b.getUTCMonth() + 1),
    dd: pad(b.getUTCDate()),
    hh: pad(b.getUTCHours()),
    mi: pad(b.getUTCMinutes()),
    ss: pad(b.getUTCSeconds()),
  };
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbAll() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.takenAt - a.takenAt));
      req.onerror = () => reject(req.error);
    });
  } catch { return []; }
}

async function dbPut(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDel(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClear() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function playShutter() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.012));
      ch[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1850; bp.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    noise.connect(bp); bp.connect(gain); gain.connect(ctx.destination);
    noise.start(t);
    setTimeout(() => ctx.close().catch(() => {}), 180);
  } catch {}
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function createCCD(hooks) {
  const state = {
    active: false,
    selfie: false,
    pose: 'tilt',
    filterIndex: 0,
    zoomIndex: 0,
    stamp: true,
    pure: false,
    selfieOrbit: 0,
    selfieTilt: 0.04,
  };

  let stampTimer = null, toastTimer = null, permResolver = null, lbCurrent = null;
  let lastThumbUrl = null;
  const albumUrls = [];

  // Build DOM once
  const stage = document.createElement('div');
  stage.id = 'ccdStage';
  stage.hidden = true;
  stage.dataset.filter = FILTERS[0].id;
  stage.innerHTML = `
    <div class="ccd-grade"></div>
    <div class="ccd-frame"><i></i><i></i><i></i><i></i></div>
    <div class="ccd-reticle"></div>
    <div class="ccd-top">
      <div class="ccd-meta">
        <span class="ccd-tag">CCD-2006</span>
        <span class="ccd-spec" id="ccdSpec">ISO 200 · F2.8 · 1.0×</span>
        <span id="ccdPlace">淅川一高</span>
        <span class="ccd-batt" aria-hidden="true"><b></b></span>
      </div>
      <div class="ccd-top-acts">
        <button type="button" class="ccd-pure-btn" id="ccdPureBtn" title="纯净拍摄模式 (H) · 仅保留快门与退出" aria-pressed="false">纯净取景</button>
        <button type="button" class="ccd-exit" id="ccdExit" aria-label="退出相机">退出</button>
      </div>
    </div>
    <div id="ccdStamp"></div>
    <div class="ccd-poses" id="ccdPoses" hidden></div>
    <div class="ccd-dock">
      <div class="ccd-group">
        <button type="button" id="ccdThumbBtn" title="本地相册" aria-label="打开本地相册">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-6 6-3-3-4 4"/></svg>
          <span class="ccd-count" id="ccdCount" hidden>0</span>
        </button>
        <button type="button" class="ccd-btn" id="ccdModeBtn" title="切换自拍/拍风景 (Tab)">拍风景</button>
      </div>
      <button type="button" id="ccdShutter" title="拍照 (空格)" aria-label="拍照快门"></button>
      <div class="ccd-group">
        <button type="button" class="ccd-btn" id="ccdFilterBtn" title="切换 CCD 滤镜">怀旧CCD</button>
        <button type="button" class="ccd-btn" id="ccdZoomBtn" title="切换变焦">1.0×</button>
        <button type="button" class="ccd-btn on" id="ccdStampBtn" title="开关日期水印">日期印</button>
      </div>
    </div>
    <div id="ccdShotToast" hidden>
      <img id="ccdShotPreview" alt="刚刚拍摄的照片" />
      <span id="ccdShotMsg">已保存到浏览器相册</span>
      <button type="button" id="ccdShotDl">下载</button>
      <button type="button" class="primary" id="ccdShotAlbum">相册</button>
    </div>
  `;

  const flash = document.createElement('div');
  flash.id = 'ccdFlash';

  const permDialog = document.createElement('dialog');
  permDialog.id = 'ccdPerm';
  permDialog.innerHTML = `
    <div class="ccd-modal-body">
      <h2>允许将 CCD 照片保存在本机浏览器吗？</h2>
      <p>授权后，你在校园里用 CCD 相机拍下的照片会自动保存在当前设备的浏览器本地相册（IndexedDB）中，<strong>不会上传到服务器</strong>。</p>
      <p>你可以随时在相册里浏览、下载原图，或一键清空本地照片。</p>
      <div class="ccd-perm-actions">
        <button type="button" id="ccdPermDeny">暂不授权（仅下载原图）</button>
        <button type="button" class="primary" id="ccdPermAllow">允许并自动保存</button>
      </div>
    </div>
  `;

  const albumDialog = document.createElement('dialog');
  albumDialog.id = 'ccdAlbum';
  albumDialog.innerHTML = `
    <div class="ccd-album-head">
      <h2>CCD 本地相册 <small id="ccdAlbumCount" style="font-size:13px;color:#9eb0c4;font-weight:400"></small></h2>
      <div class="ccd-album-tools">
        <button type="button" id="ccdPermToggle"></button>
        <button type="button" id="ccdAlbumClear">清空相册</button>
        <button type="button" id="ccdAlbumClose">关闭</button>
      </div>
    </div>
    <div class="ccd-album-grid" id="ccdAlbumGrid"></div>
  `;

  const lightbox = document.createElement('div');
  lightbox.id = 'ccdLightbox';
  lightbox.hidden = true;
  lightbox.innerHTML = `
    <img id="ccdLbImg" alt="照片预览" />
    <div class="ccd-lb-bar">
      <span id="ccdLbInfo"></span>
      <button type="button" class="primary" id="ccdLbDl">下载原图</button>
      <button type="button" id="ccdLbDel">删除</button>
      <button type="button" id="ccdLbClose">返回相册</button>
    </div>
  `;

  document.body.append(stage, flash, permDialog, albumDialog, lightbox);

  const el = id => document.getElementById(id);

  // Build selfie pose buttons
  const poseBar = el('ccdPoses');
  for (const p of POSES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.label;
    b.dataset.pose = p.id;
    b.classList.toggle('active', p.id === state.pose);
    b.onclick = () => {
      state.pose = p.id;
      poseBar.querySelectorAll('button').forEach(btn => btn.classList.toggle('active', btn.dataset.pose === p.id));
      hooks.onChange();
    };
    poseBar.append(b);
  }

  function updateStamp() {
    const t = beijingParts();
    el('ccdStamp').textContent = `'${t.yy} ${t.mm} ${t.dd}  ${t.hh}:${t.mi}`;
    el('ccdStamp').hidden = !state.stamp;
    el('ccdPlace').textContent = hooks.getPlace() || '淅川一高';
  }

  function syncUI() {
    const f = FILTERS[state.filterIndex];
    const z = ZOOMS[state.zoomIndex];
    stage.dataset.filter = f.id;
    document.body.dataset.ccdFilter = f.id;
    el('ccdFilterBtn').textContent = f.label;
    el('ccdZoomBtn').textContent = z.toFixed(1) + '×';
    el('ccdSpec').textContent = `${state.selfie ? 'SELFIE' : 'ISO 200'} · F2.8 · ${z.toFixed(1)}×`;
    el('ccdModeBtn').textContent = state.selfie ? '自拍中' : '拍风景';
    el('ccdModeBtn').classList.toggle('on', state.selfie);
    el('ccdStampBtn').classList.toggle('on', state.stamp);
    stage.classList.toggle('ccd-pure', state.pure);
    const pureBtn = el('ccdPureBtn');
    if (pureBtn) {
      pureBtn.ariaPressed = String(state.pure);
      pureBtn.textContent = state.pure ? '显示参数' : '纯净取景';
      pureBtn.classList.toggle('on', state.pure);
    }
    poseBar.hidden = !state.selfie || state.pure;
    updateStamp();
    hooks.setZoom(z);
    hooks.onChange();
  }

  function getPerm() {
    try { return localStorage.getItem(PERM_KEY); } catch { return null; }
  }
  function setPerm(val) {
    try { localStorage.setItem(PERM_KEY, val); } catch {}
    syncPermToggle();
  }
  function syncPermToggle() {
    const p = getPerm();
    const btn = el('ccdPermToggle');
    const granted = p === 'granted';
    btn.textContent = granted ? '本地自动保存：已授权' : '本地自动保存：未授权';
    btn.classList.toggle('on', granted);
  }

  function askPermission() {
    return new Promise(resolve => {
      permResolver = resolve;
      permDialog.showModal();
    });
  }
  el('ccdPermAllow').onclick = () => { setPerm('granted'); permDialog.close(); permResolver?.('granted'); permResolver = null; };
  el('ccdPermDeny').onclick = () => { setPerm('denied'); permDialog.close(); permResolver?.('denied'); permResolver = null; };
  permDialog.oncancel = () => { permResolver?.('cancel'); permResolver = null; };

  async function refreshThumb() {
    const items = await dbAll();
    const countEl = el('ccdCount');
    const thumbBtn = el('ccdThumbBtn');
    const oldImg = thumbBtn.querySelector('img');
    if (oldImg) oldImg.remove();
    if (lastThumbUrl) { URL.revokeObjectURL(lastThumbUrl); lastThumbUrl = null; }
    if (items.length) {
      lastThumbUrl = URL.createObjectURL(items[0].blob);
      const img = document.createElement('img');
      img.src = lastThumbUrl;
      img.alt = '最新照片';
      thumbBtn.prepend(img);
      countEl.textContent = items.length > 99 ? '99+' : String(items.length);
      countEl.hidden = false;
    } else {
      countEl.hidden = true;
    }
  }

  function revokeAlbumUrls() {
    while (albumUrls.length) URL.revokeObjectURL(albumUrls.pop());
  }

  async function openAlbum() {
    syncPermToggle();
    revokeAlbumUrls();
    const items = await dbAll();
    el('ccdAlbumCount').textContent = `共 ${items.length} 张 · 仅存于本机浏览器`;
    const grid = el('ccdAlbumGrid');
    grid.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'ccd-empty';
      empty.textContent = '本地相册还是空的，按下快门拍下你在淅川一高的第一张 CCD 照片吧。';
      grid.append(empty);
    } else {
      for (const item of items) {
        const url = URL.createObjectURL(item.blob);
        albumUrls.push(url);
        const card = document.createElement('div');
        card.className = 'ccd-item';
        const t = beijingParts(new Date(item.takenAt));
        const name = `XCYG-CCD-${t.yyyy}${t.mm}${t.dd}-${t.hh}${t.mi}${t.ss}.jpg`;
        card.innerHTML = `
          <img src="${url}" alt="${item.place || '校园照片'}" />
          <div class="ccd-item-meta">
            <div>${item.place || '淅川一高'} · ${t.mm}/${t.dd} ${t.hh}:${t.mi}</div>
            <div class="ccd-item-acts">
              <button type="button" class="dl">下载</button>
              <button type="button" class="del">删</button>
            </div>
          </div>
        `;
        card.querySelector('img').onclick = () => {
          lbCurrent = { item, url, name };
          el('ccdLbImg').src = url;
          el('ccdLbInfo').textContent = `${item.place || '淅川一高'} · ${item.selfie ? '自拍' : '风景'} · ${item.filterLabel || ''} · ${t.yyyy}.${t.mm}.${t.dd} ${t.hh}:${t.mi}`;
          lightbox.hidden = false;
        };
        card.querySelector('.dl').onclick = () => downloadBlob(item.blob, name);
        card.querySelector('.del').onclick = async () => {
          await dbDel(item.id);
          await openAlbum();
          await refreshThumb();
        };
        grid.append(card);
      }
    }
    if (!albumDialog.open) albumDialog.showModal();
  }

  el('ccdLbDl').onclick = () => lbCurrent && downloadBlob(lbCurrent.item.blob, lbCurrent.name);
  el('ccdLbDel').onclick = async () => {
    if (!lbCurrent) return;
    await dbDel(lbCurrent.item.id);
    lightbox.hidden = true;
    lbCurrent = null;
    await openAlbum();
    await refreshThumb();
  };
  el('ccdLbClose').onclick = () => { lightbox.hidden = true; };
  lightbox.onclick = e => { if (e.target === lightbox) lightbox.hidden = true; };
  el('ccdAlbumClose').onclick = () => { albumDialog.close(); revokeAlbumUrls(); };
  albumDialog.onclose = () => { lightbox.hidden = true; revokeAlbumUrls(); };
  el('ccdPermToggle').onclick = () => {
    const next = getPerm() === 'granted' ? 'denied' : 'granted';
    setPerm(next);
  };
  el('ccdAlbumClear').onclick = async () => {
    await dbClear();
    await openAlbum();
    await refreshThumb();
  };

  function composePhoto(sourceCanvas) {
    const w = sourceCanvas.width, h = sourceCanvas.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    const f = FILTERS[state.filterIndex];
    ctx.save();
    if (f.css && f.css !== 'none') ctx.filter = f.css;
    ctx.drawImage(sourceCanvas, 0, 0, w, h);
    ctx.restore();

    if (f.tint) {
      ctx.fillStyle = f.tint;
      ctx.fillRect(0, 0, w, h);
    }
    if (f.vig > 0) {
      const g = ctx.createRadialGradient(w * .5, h * .5, Math.min(w, h) * .28, w * .5, h * .5, Math.hypot(w, h) * .56);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(8,12,20,${f.vig})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (f.grain > 0) {
      // Lightweight subtle CCD grain pattern
      const gCanvas = document.createElement('canvas');
      gCanvas.width = gCanvas.height = 128;
      const gx = gCanvas.getContext('2d');
      const img = gx.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = (Math.random() - .5) * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0 ? 255 : 0;
        img.data[i + 3] = Math.abs(v) * (f.grain / 255);
      }
      gx.putImageData(img, 0, 0);
      ctx.fillStyle = ctx.createPattern(gCanvas, 'repeat');
      ctx.fillRect(0, 0, w, h);
    }
    if (state.stamp) {
      const t = beijingParts();
      const size = Math.max(18, Math.round(Math.min(w, h) * 0.034));
      ctx.save();
      ctx.font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(255,98,16,0.85)';
      ctx.shadowBlur = Math.round(size * 0.45);
      ctx.fillStyle = '#ff942e';
      ctx.fillText(`'${t.yy} ${t.mm} ${t.dd}  ${t.hh}:${t.mi}`, w - Math.round(size * 1.15), h - Math.round(size * 0.95));
      ctx.textAlign = 'left';
      ctx.shadowBlur = 4;
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.font = `500 ${Math.max(13, Math.round(size * 0.56))}px "PingFang SC","Microsoft YaHei",sans-serif`;
      ctx.fillStyle = 'rgba(255,250,238,0.84)';
      ctx.fillText(`淅川一高 · ${hooks.getPlace() || '放学以后'}`, Math.round(size * 1.15), h - Math.round(size * 0.95));
      ctx.restore();
    }
    return new Promise(resolve => out.toBlob(b => resolve(b), 'image/jpeg', 0.93));
  }

  let latestBlob = null, latestName = '';
  let previewUrl = null;
  function showShotToast(blob, name, msg) {
    latestBlob = blob; latestName = name;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(blob);
    el('ccdShotPreview').src = previewUrl;
    el('ccdShotMsg').textContent = msg;
    el('ccdShotToast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el('ccdShotToast').hidden = true; }, 4200);
  }
  el('ccdShotDl').onclick = () => latestBlob && downloadBlob(latestBlob, latestName);
  el('ccdShotAlbum').onclick = () => { el('ccdShotToast').hidden = true; openAlbum(); };

  let shooting = false;
  async function shoot() {
    if (!state.active || shooting) return;
    shooting = true;
    try {
      let perm = getPerm();
      if (!perm) {
        perm = await askPermission();
        if (perm === 'cancel') return;
      }
      playShutter();
      flash.classList.add('pop');
      requestAnimationFrame(() => requestAnimationFrame(() => flash.classList.remove('pop')));
      const canvas = hooks.capture();
      const blob = await composePhoto(canvas);
      if (!blob) return;
      const now = Date.now();
      const t = beijingParts(new Date(now));
      const name = `XCYG-CCD-${t.yyyy}${t.mm}${t.dd}-${t.hh}${t.mi}${t.ss}.jpg`;
      if (perm === 'granted') {
        await dbPut({
          id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
          blob,
          width: canvas.width,
          height: canvas.height,
          place: hooks.getPlace() || '淅川一高',
          filter: FILTERS[state.filterIndex].id,
          filterLabel: FILTERS[state.filterIndex].label,
          selfie: state.selfie,
          pose: state.selfie ? state.pose : '',
          stamp: state.stamp,
          takenAt: now,
        });
        await refreshThumb();
        showShotToast(blob, name, '已自动保存到浏览器本地相册');
      } else {
        downloadBlob(blob, name);
        showShotToast(blob, name, '已下载原图（未开启本地相册保存）');
      }
    } finally {
      shooting = false;
    }
  }

  function setSelfie(next) {
    if (next && !hooks.canSelfie()) {
      hooks.switchToWalkForSelfie();
    }
    state.selfie = next;
    state.selfieOrbit = 0;
    state.selfieTilt = 0.04;
    syncUI();
  }

  function open() {
    if (state.active) return;
    state.active = true;
    state.selfie = false;
    state.pure = false;
    state.zoomIndex = 0;
    document.body.classList.add('ccd-on');
    stage.hidden = false;
    syncUI();
    refreshThumb();
    clearInterval(stampTimer);
    stampTimer = setInterval(updateStamp, 10000);
    hooks.onOpen?.();
  }

  function close() {
    if (!state.active) return;
    state.active = false;
    state.selfie = false;
    document.body.classList.remove('ccd-on');
    delete document.body.dataset.ccdFilter;
    stage.hidden = true;
    el('ccdShotToast').hidden = true;
    clearInterval(stampTimer);
    hooks.setZoom(1);
    hooks.onClose?.();
    hooks.onChange();
  }

  function toggle() { state.active ? close() : open(); }

  el('ccdExit').onclick = close;
  el('ccdPureBtn').onclick = () => {
    state.pure = !state.pure;
    syncUI();
  };
  el('ccdShutter').onclick = shoot;
  el('ccdThumbBtn').onclick = openAlbum;
  el('ccdModeBtn').onclick = () => setSelfie(!state.selfie);
  el('ccdFilterBtn').onclick = () => {
    state.filterIndex = (state.filterIndex + 1) % FILTERS.length;
    syncUI();
  };
  el('ccdZoomBtn').onclick = () => {
    state.zoomIndex = (state.zoomIndex + 1) % ZOOMS.length;
    syncUI();
  };
  el('ccdStampBtn').onclick = () => {
    state.stamp = !state.stamp;
    syncUI();
  };

  function onKey(e) {
    if (!state.active) return false;
    if (permDialog.open || albumDialog.open || !lightbox.hidden) return false;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); close(); return true; }
    if (e.code === 'KeyH') { e.preventDefault(); state.pure = !state.pure; syncUI(); return true; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); shoot(); return true; }
    if (e.code === 'Tab') { e.preventDefault(); setSelfie(!state.selfie); return true; }
    if (state.selfie && /^Digit[1-5]$/.test(e.code)) {
      const idx = Number(e.code.slice(5)) - 1;
      if (POSES[idx]) {
        state.pose = POSES[idx].id;
        poseBar.querySelectorAll('button').forEach(btn => btn.classList.toggle('active', btn.dataset.pose === state.pose));
        hooks.onChange();
        return true;
      }
    }
    return false;
  }

  function dragSelfie(dx, dy) {
    state.selfieOrbit = Math.max(-1.05, Math.min(1.05, state.selfieOrbit - dx * 0.0055));
    state.selfieTilt = Math.max(-0.32, Math.min(0.45, state.selfieTilt + dy * 0.004));
  }

  return {
    get active() { return state.active; },
    get selfie() { return state.selfie; },
    get pose() { return state.selfie ? state.pose : ''; },
    get selfieOrbit() { return state.selfieOrbit; },
    get selfieTilt() { return state.selfieTilt; },
    open, close, toggle, shoot, openAlbum, onKey, dragSelfie,
  };
}
