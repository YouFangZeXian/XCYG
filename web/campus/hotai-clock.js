// Authentic 「虹泰 HoTai LED 数码万年历」 + 高考倒计时 (synced live to in-game gameClock).
// Visual layout faithfully modeled after classroom front-wall HoTai LED calendar:
// - Top & bottom brushed silver-aluminum frames + glossy black acrylic face + "HoTai" navy logo
// - Top-left: 虹泰 LED 数码万年历
// - Row 1: 公/历 YYYY年 M月 | large D日 | 星期 W & 温度 TT℃
// - Row 2: framed white box 「时间 HH:MM:SS」 in glowing red 7-segment LEDs
// - Row 3: 距 [高考] 还剩 [DDD] 天

const SEG_MAP = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

function drawSevenSeg(ctx, ch, x, y, w, h, thick, skew = -0.09) {
  const segs = SEG_MAP[ch] || SEG_MAP[' '];
  const t = thick;
  const halfH = h * 0.5;
  const gap = Math.max(1.2, t * 0.24);

  ctx.save();
  ctx.transform(1, 0, skew, 1, x, y);

  const drawH = (sy, on) => {
    const x0 = t * 0.55 + gap, x1 = w - t * 0.55 - gap;
    const mid = sy;
    const r = t * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, mid);
    ctx.lineTo(x0 + r, mid - r);
    ctx.lineTo(x1 - r, mid - r);
    ctx.lineTo(x1, mid);
    ctx.lineTo(x1 - r, mid + r);
    ctx.lineTo(x0 + r, mid + r);
    ctx.closePath();
    fillSeg(ctx, on);
  };

  const drawV = (sx, y0, y1, on) => {
    const ya = y0 + gap, yb = y1 - gap;
    const r = t * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, ya);
    ctx.lineTo(sx + r, ya + r);
    ctx.lineTo(sx + r, yb - r);
    ctx.lineTo(sx, yb);
    ctx.lineTo(sx - r, yb - r);
    ctx.lineTo(sx - r, ya + r);
    ctx.closePath();
    fillSeg(ctx, on);
  };

  // A (top), B (top-right), C (bot-right), D (bot), E (bot-left), F (top-left), G (mid)
  drawH(t * 0.5, segs[0]);
  drawV(w - t * 0.5, t * 0.5, halfH, segs[1]);
  drawV(w - t * 0.5, halfH, h - t * 0.5, segs[2]);
  drawH(h - t * 0.5, segs[3]);
  drawV(t * 0.5, halfH, h - t * 0.5, segs[4]);
  drawV(t * 0.5, t * 0.5, halfH, segs[5]);
  drawH(halfH, segs[6]);

  ctx.restore();
}

function fillSeg(ctx, on) {
  if (!on) {
    ctx.fillStyle = 'rgba(92, 16, 14, 0.22)';
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.shadowColor = 'rgba(255, 36, 16, 0.92)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff2a16';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 224, 150, 0.72)';
  ctx.fill();
  ctx.restore();
}

function drawDigits(ctx, text, x, y, dw, dh, thick, step) {
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    drawSevenSeg(ctx, s[i], x + i * step, y, dw, dh, thick);
  }
}

function drawColon(ctx, x, y, h, r, on = true) {
  ctx.save();
  if (on) {
    ctx.shadowColor = 'rgba(255, 36, 16, 0.9)';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#ff381c';
  } else {
    ctx.fillStyle = 'rgba(92, 16, 14, 0.24)';
  }
  for (const cy of [y + h * 0.30, y + h * 0.70]) {
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (on) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 224, 150, 0.75)';
    for (const cy of [y + h * 0.30, y + h * 0.70]) {
      ctx.beginPath();
      ctx.arc(x, cy, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function tempForWeather(clockState) {
  const w = clockState?.weather || 'clear';
  const hr = clockState?.hour ?? 12;
  const diurnal = Math.round(Math.sin(((hr - 5) / 24) * Math.PI * 2) * 3);
  if (w === 'snow') return Math.max(0, 1 + Math.round(diurnal * 0.4));
  if (w === 'rain') return 19 + Math.round(diurnal * 0.5);
  if (w === 'overcast') return 22 + Math.round(diurnal * 0.6);
  return 26 + diurnal;
}

export function createHoTaiClock(T, opts = {}) {
  const width = opts.width ?? 0.84;
  const height = opts.height ?? 0.54;
  const depth = opts.depth ?? 0.036;
  const baseYear = opts.year ?? 2026;
  const baseMonth = opts.month ?? 6;
  const baseDay = opts.day ?? 8;
  const countdownDays = opts.countdownDays ?? 0;

  const cw = 768, ch = 496;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const group = new T.Group();
  group.name = 'prop:hotai-led-calendar';

  // Slim matte-black aluminum rear enclosure
  const bodyGeo = new T.BoxGeometry(width, height, depth);
  const bodyMat = new T.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.48,
    metalness: 0.45,
  });
  const body = new T.Mesh(bodyGeo, bodyMat);
  group.add(body);

  // Subtle brushed aluminum top & bottom trim bars proud of enclosure
  const trimMat = new T.MeshStandardMaterial({
    color: 0xc8cdd3,
    roughness: 0.34,
    metalness: 0.62,
  });
  const topTrimGeo = new T.BoxGeometry(width + 0.008, height * 0.095, depth + 0.006);
  const botTrimGeo = new T.BoxGeometry(width + 0.008, height * 0.125, depth + 0.006);
  const topTrim = new T.Mesh(topTrimGeo, trimMat);
  topTrim.position.set(0, height * 0.5 - height * 0.0475, 0.002);
  const botTrim = new T.Mesh(botTrimGeo, trimMat);
  botTrim.position.set(0, -height * 0.5 + height * 0.0625, 0.002);
  group.add(topTrim, botTrim);

  // Glossy black LED front acrylic face with self-illuminated emissive map
  const faceGeo = new T.PlaneGeometry(width, height);
  const faceMat = new T.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const face = new T.Mesh(faceGeo, faceMat);
  face.position.z = depth * 0.5 + 0.004;
  group.add(face);

  let lastKey = '';

  function paint(clockState, phase = 'day') {
    const dayOff = Math.max(0, clockState?.day || 0);
    const dNum = ((baseDay - 1 + dayOff) % 30) + 1;
    const weekday = ((6 - 1 + dayOff) % 7) + 1; // Saturday = 6 (like reference photo)
    const hr = clockState?.hour ?? 13;
    const min = clockState?.minute ?? 27;
    const sec = Number.isFinite(clockState?.minuteFloat)
      ? Math.floor((clockState.minuteFloat % 1) * 60) % 60
      : 0;
    const temp = tempForWeather(clockState);
    const remain = Math.max(0, countdownDays - dayOff);
    const key = `${dNum}:${hr}:${min}:${sec}:${temp}:${remain}:${phase}`;
    if (key === lastKey) return false;
    lastKey = key;

    // 1. Background black acrylic face
    ctx.fillStyle = '#121011';
    ctx.fillRect(0, 0, cw, ch);

    // 2. Top brushed aluminum bezel strip
    const topH = 46;
    const topG = ctx.createLinearGradient(0, 0, cw, topH);
    topG.addColorStop(0, '#c6cacf');
    topG.addColorStop(0.5, '#d6dade');
    topG.addColorStop(1, '#bcc1c7');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, cw, topH);

    // 3. Bottom brushed aluminum bezel strip + "HoTai" navy brand mark
    const botH = 62;
    const botY = ch - botH;
    const botG = ctx.createLinearGradient(0, botY, cw, ch);
    botG.addColorStop(0, '#c3c7cc');
    botG.addColorStop(0.5, '#d4d8dd');
    botG.addColorStop(1, '#b8bec4');
    ctx.fillStyle = botG;
    ctx.fillRect(0, botY, cw, botH);
    ctx.fillStyle = '#19458a';
    ctx.font = '800 28px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HoTai', cw * 0.5, botY + botH * 0.52);

    // Top-right corner subtle protective film peel tab (authentic HoTai detail)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cw - 56, topH);
    ctx.lineTo(cw, topH);
    ctx.lineTo(cw, topH + 54);
    ctx.quadraticCurveTo(cw - 44, topH + 46, cw - 56, topH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(130, 152, 174, 0.34)';
    ctx.fill();
    ctx.restore();

    // 4. Top-left brand text: 虹泰 LED 数码万年历
    ctx.fillStyle = 'rgba(218, 222, 228, 0.78)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('虹泰', 22, topH + 25);
    ctx.font = '600 21px Arial, sans-serif';
    ctx.fillText('LED', 78, topH + 25);
    ctx.font = '500 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(195, 200, 206, 0.68)';
    ctx.fillText('数码万年历', 124, topH + 24);

    // 5. Row 1: 公/历 YYYY年 M月 | large D日 | 星期 W & 温度 TT℃
    ctx.fillStyle = '#d6d4d0';
    ctx.font = '600 28px "STSong", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('公', 124, 134);
    ctx.fillText('历', 124, 178);

    // Year (4 digits) + 年
    drawDigits(ctx, String(baseYear).padStart(4, '0'), 156, 114, 19, 34, 4.2, 24);
    ctx.fillStyle = '#d6d4d0';
    ctx.font = '600 26px "STSong", "Songti SC", serif';
    ctx.fillText('年', 274, 134);

    // Month (2 digits) + 月
    const mStr = String(baseMonth).padStart(2, ' ');
    drawDigits(ctx, mStr, 174, 160, 19, 34, 4.2, 24);
    ctx.fillStyle = '#d6d4d0';
    ctx.fillText('月', 274, 178);

    // Large Day (2 digits) + 日
    const dStr = String(dNum).padStart(2, ' ');
    ctx.fillStyle = 'rgba(30, 14, 14, 0.55)';
    ctx.fillRect(322, 108, 124, 92);
    drawDigits(ctx, dStr, 336, 118, 42, 72, 8.2, 54);
    ctx.fillStyle = '#e0ddd8';
    ctx.font = '600 48px "STSong", "Songti SC", serif';
    ctx.fillText('日', 476, 158);

    // Weekday + Temperature on right
    ctx.fillStyle = '#d6d4d0';
    ctx.font = '600 24px "STSong", "Songti SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText('星期', 540, 134);
    drawDigits(ctx, String(weekday), 614, 115, 19, 33, 4.2, 23);

    ctx.fillStyle = '#d6d4d0';
    ctx.fillText('温度', 540, 178);
    drawDigits(ctx, String(temp).padStart(2, ' '), 600, 160, 19, 33, 4.2, 24);
    ctx.fillStyle = '#d6d4d0';
    ctx.font = '600 23px sans-serif';
    ctx.fillText('℃', 656, 178);

    // 6. Row 2: Framed box 「时间 HH:MM:SS」
    const boxX = 148, boxY = 216, boxW = 472, boxH = 88;
    ctx.strokeStyle = 'rgba(218, 214, 208, 0.58)';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.fillStyle = 'rgba(24, 12, 12, 0.55)';
    ctx.fillRect(boxX + 2, boxY + 2, boxW - 4, boxH - 4);

    ctx.fillStyle = '#dbd8d2';
    ctx.font = '700 38px "STSong", "Songti SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText('时间', boxX + 18, boxY + boxH * 0.52);

    const hhStr = String(hr).padStart(2, '0');
    const mmStr = String(min).padStart(2, '0');
    const ssStr = String(sec).padStart(2, '0');
    const ty = boxY + 12;
    drawDigits(ctx, hhStr, boxX + 124, ty, 38, 64, 7.6, 48);
    drawColon(ctx, boxX + 225, ty, 64, 4.4, true);
    drawDigits(ctx, mmStr, boxX + 240, ty, 38, 64, 7.6, 48);
    drawColon(ctx, boxX + 341, ty, 64, 4.4, true);
    drawDigits(ctx, ssStr, boxX + 356, ty, 38, 64, 7.6, 48);

    // 7. Row 3: 距 [高考] 还剩 [DDD] 天
    const r3Y = 368;
    ctx.fillStyle = '#e0ddd8';
    ctx.font = '700 44px "STSong", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('距', 112, r3Y);

    // White framed box with crimson 「高考」
    ctx.fillStyle = '#e8e4da';
    ctx.fillRect(154, 330, 152, 74);
    ctx.strokeStyle = '#9e9b94';
    ctx.lineWidth = 2;
    ctx.strokeRect(154, 330, 152, 74);
    ctx.fillStyle = '#c42228';
    ctx.font = '800 48px "STSong", "Songti SC", serif';
    ctx.fillText('高考', 230, r3Y + 1);

    ctx.fillStyle = '#e0ddd8';
    ctx.font = '700 44px "STSong", "Songti SC", serif';
    ctx.fillText('还剩', 376, r3Y);

    // Framed 3-digit countdown LED window
    ctx.fillStyle = 'rgba(26, 12, 12, 0.65)';
    ctx.fillRect(442, 326, 178, 82);
    ctx.strokeStyle = 'rgba(218, 214, 208, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(442, 326, 178, 82);
    drawDigits(ctx, String(remain).padStart(3, ' '), 462, 336, 36, 60, 7.2, 50);

    ctx.fillStyle = '#e0ddd8';
    ctx.font = '700 44px "STSong", "Songti SC", serif';
    ctx.fillText('天', 654, r3Y);

    // Subtle glass highlight diagonal sheen
    const sheen = ctx.createLinearGradient(0, topH, cw * 0.7, botY);
    sheen.addColorStop(0, 'rgba(255,255,255,0.05)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.015)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, topH, cw, botY - topH);

    tex.needsUpdate = true;
    faceMat.emissiveIntensity = phase === 'night' ? 0.96 : phase === 'dusk' ? 0.84 : 0.68;
    return true;
  }

  function dispose() {
    bodyGeo.dispose();
    bodyMat.dispose();
    topTrimGeo.dispose();
    botTrimGeo.dispose();
    trimMat.dispose();
    faceGeo.dispose();
    faceMat.dispose();
    tex.dispose();
  }

  paint(null, 'day');
  return { group, sync: paint, dispose };
}
