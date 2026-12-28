import * as T from './three.module.min.js';
import { buildCampusPhotoDetails, detailsBlocked } from './campus-details.js?v=1228photo';

// Campus custom landmarks:
// 1. Library southwest crescent lawn double-sided granite stele
//    - Front (SW): 為中華之崛起而讀書
//    - Back  (NE): 曾国藩《谈读书》全文
// 2. High-1 left office building (meeting-room courtyard, solid[21]) red lattice grille + 「志 · 淅川一高」 golden sign
// 3. Main Gate to Comprehensive Building walkway right-side (+X) red Gaokao honor boards facing left (-X)

const STELE_POS = { x: 100.2, y: 8.16, z: 95.4, rotY: -Math.atan2(10, 20) };
const STELE_BLOCK = { halfL: 4.82, halfW: 0.56 };

const HONOR_BOARDS = [
  {
    z: 327.0,
    banner: '热烈祝贺 · 淅川一高高考再创辉煌',
    sub: '2026 届高考成绩喜报 · 清华北大录取光荣榜',
    kicker: '喜 报',
    cards: [
      { head: '清华大学', big: '强基 / 统招', desc: '理科实验班尖子生勇夺佳绩 · 梦想启航清华园' },
      { head: '北京大学', big: '博雅 / 统招', desc: '文理兼修再续荣光 · 未名湖畔续写新篇' },
      { head: '清北合计', big: '屡创新高', desc: '连续多年清北录取不断线 · 县中振兴标杆' },
    ],
    footer: '淅川一高全体师生共贺 · 薪火相传 惟楚有材',
  },
  {
    z: 319.6,
    banner: '清北荣光 · 清华大学 / 北京大学录取专榜',
    sub: '勤学笃行 · 厚积薄发 · 致敬每一个拼搏的清晨与晚自习',
    kicker: '光 荣 榜',
    cards: [
      { head: '物理类高分榜', big: '690+ 领跑', desc: '多位学子位列全省高分段 · 获清北招生组重点关注' },
      { head: '历史类高分榜', big: '660+ 拔萃', desc: '文科拔尖人才脱颖而出 · 彰显深厚人文底蕴' },
      { head: '奥赛强基专项', big: '多科获奖', desc: '数理化生信五大学科竞赛捷报频传' },
    ],
    footer: '海阔凭鱼跃 天高任鸟飞 · 淅川一高宣',
  },
  {
    z: 305.7,
    banner: '捷报频传 · 本科一本上线率再破新高',
    sub: '低进高出 · 高进优出 · 淅川一高教学质量持续跃升',
    kicker: '一 本 喜 报',
    cards: [
      { head: '一本上线率', big: '86.8%', desc: '特殊类型招生控制线上线率稳居全市县级高中前列' },
      { head: '一本上线人数', big: '1420+ 人', desc: '较往年实现大幅净增 · 尖子群体持续壮大' },
      { head: '本科总上线率', big: '98.5%', desc: '全员成才 全面育人 · 托举万千学子大学梦' },
    ],
    footer: '感谢县委县政府及社会各界长期关心与厚爱',
  },
  {
    z: 298.25,
    banner: '桃李芬芳 · C9 联盟及双一流名校录取榜',
    sub: '淅川一高优秀毕业生奔赴祖国大江南北重点高等学府',
    kicker: '名 校 录 取',
    cards: [
      { head: 'C9 顶尖名校', big: '96 人', desc: '清北复交浙南中科西交哈工大全面开花' },
      { head: '985 / 双一流', big: '380+ 人', desc: '武大、华科、人大、北航、同济、山大等名校云集' },
      { head: '211 重点高校', big: '890+ 人', desc: '星光不问赶路人 · 时光不负淅高追梦少年' },
    ],
    footer: '笃学 · 励志 · 求真 · 创新 — 淅川一高',
  },
];
const HONOR_X = 140.55;
const HONOR_Y = 6.71;

function trapezoidSteleGeometry(bLen, tLen, bThick, tThick, h, bury) {
  const hbL = bLen * 0.5, htL = tLen * 0.5;
  const hbT = bThick * 0.5, htT = tThick * 0.5;
  const y0 = -bury, y1 = h;
  // 8 corners
  const blf = [-hbL, y0, hbT], brf = [hbL, y0, hbT], trf = [htL, y1, htT], tlf = [-htL, y1, htT];
  const blb = [-hbL, y0, -hbT], brb = [hbL, y0, -hbT], trb = [htL, y1, -htT], tlb = [-htL, y1, -htT];

  const pos = [], uv = [], groups = [];
  let cursor = 0;
  function pushQuad(a, b, c, d, matIdx, uvQuad) {
    // Two triangles: a-b-c, a-c-d
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [ua, ub, uc, ud] = uvQuad;
    uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
    groups.push({ start: cursor, count: 6, materialIndex: matIdx });
    cursor += 6;
  }

  // Material 0: Front (+Z, facing SW, 為中華之崛起而讀書)
  // Map visible height [0..h] to v [0..1], slightly stretching below ground into v=0
  const v0 = -bury / (h + bury);
  pushQuad(blf, brf, trf, tlf, 0, [[0, v0], [1, v0], [1, 1], [0, 1]]);
  // Material 1: Back (-Z, facing NE, 谈读书)
  pushQuad(brb, blb, tlb, trb, 1, [[0, v0], [1, v0], [1, 1], [0, 1]]);
  // Material 2: Granite top & sides
  pushQuad(tlf, trf, trb, tlb, 2, [[0, 0], [4, 0], [4, 0.35], [0, 0.35]]); // top
  pushQuad(blb, blf, tlf, tlb, 2, [[0, 0], [0.5, 0], [0.5, 1], [0, 1]]); // left end (-X)
  pushQuad(brf, brb, trb, trf, 2, [[0, 0], [0.5, 0], [0.5, 1], [0, 1]]); // right end (+X)

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  for (const grp of groups) g.addGroup(grp.start, grp.count, grp.materialIndex);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function buildStele(scene, tier, queue) {
  const aniso = Math.min(tier?.aniso || 4, 8);
  const mats = ['front','back','stone'].map(side => {
    const mat = new T.MeshStandardMaterial({name:'stele-'+side,color:0x898783,roughness:.78,metalness:.04});
    queue.push(() => new T.TextureLoader().load('./stele-'+side+'.jpg?v=1224g', tex => {
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=aniso;
      if(side==='stone') tex.wrapS=tex.wrapT=T.RepeatWrapping;
      mat.color.set(0xffffff);mat.map=tex;mat.needsUpdate=true;
      queue.ready();
    }));
    return mat;
  });

  const group = new T.Group();
  group.name = 'landmark:library-stele';
  group.position.set(STELE_POS.x, STELE_POS.y, STELE_POS.z);
  group.rotation.y = STELE_POS.rotY;

  // Main tapered granite monolith: 9.2m bottom -> 8.2m top, height 1.48m above lawn, thickness 0.64m -> 0.40m
  const bodyGeo = trapezoidSteleGeometry(9.2, 8.2, 0.64, 0.40, 1.48, 0.18);
  const body = new T.Mesh(bodyGeo, mats);
  body.name = 'landmark:library-stele-body';
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle recessed dark-granite footing plinth flush at lawn edge
  const plinthMat = new T.MeshStandardMaterial({
    name: 'stele-plinth',
    color: 0x5c6066,
    roughness: 0.86,
    metalness: 0.05,
  });
  const plinth = new T.Mesh(new T.BoxGeometry(9.42, 0.24, 0.76), plinthMat);
  plinth.position.y = -0.02;
  plinth.receiveShadow = true;
  plinth.castShadow = false;
  group.add(plinth);

  // Soft ambient contact shadow on lawn
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128; aoCanvas.height = 64;
  const actx = aoCanvas.getContext('2d');
  const g = actx.createRadialGradient(64, 32, 8, 64, 32, 62);
  g.addColorStop(0, 'rgba(18,22,16,0.42)');
  g.addColorStop(0.65, 'rgba(18,22,16,0.18)');
  g.addColorStop(1, 'rgba(18,22,16,0)');
  actx.fillStyle = g;
  actx.fillRect(0, 0, 128, 64);
  const aoTex = new T.CanvasTexture(aoCanvas);
  const ao = new T.Mesh(
    new T.PlaneGeometry(10.8, 2.3),
    new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.025;
  ao.userData.noProbe = true;
  group.add(ao);

  scene.add(group);
  return body;
}

function buildHigh1ZhiSign(scene, tier, queue) {
  // High-1 left office building (solid[21], meeting-room courtyard):
  // North courtyard-facing facade midpoint (-203.37, y, -90.39), outward normal (-0.0502, 0, -0.9987)
  const nx = -0.0502, nz = -0.9987;
  const baseOffset = 0.10;
  const cx = -203.37 + nx * baseOffset;
  const cz = -90.39 + nz * baseOffset;
  const rotY = Math.PI + 0.05022;

  const group = new T.Group();
  group.name = 'landmark:high1-zhi-sign';
  group.position.set(cx, 0, cz);
  group.rotation.y = rotY;

  const redMat = new T.MeshStandardMaterial({
    name: 'high1-zhi-grille',
    color: 0x8f3632,
    roughness: 0.46,
    metalness: 0.28,
  });
  const backMat = new T.MeshStandardMaterial({
    name: 'high1-zhi-backing',
    color: 0x20252b,
    roughness: 0.88,
    metalness: 0.08,
  });

  // Upper stairwell bay red lattice grille (Y = 11.72 .. 25.56, width 3.16m)
  const W = 3.16, yBot = 11.72, yTop = 25.56, H = yTop - yBot, yMid = (yBot + yTop) * 0.5;
  const backing = new T.Mesh(new T.BoxGeometry(W - 0.14, H - 0.12, 0.05), backMat);
  backing.position.set(0, yMid, 0.0);
  backing.receiveShadow = true;
  group.add(backing);

  const barDepth = 0.14;
  // Outer vertical frame posts + 6 inner vertical lattice slats (total 8 vertical bars)
  const vCount = 8;
  for (let i = 0; i < vCount; i++) {
    const x = -W * 0.5 + (W * i) / (vCount - 1);
    const thick = (i === 0 || i === vCount - 1) ? 0.11 : 0.065;
    const bar = new T.Mesh(new T.BoxGeometry(thick, H, barDepth), redMat);
    bar.position.set(x, yMid, 0.06);
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);
  }
  // Horizontal floor-level rails & decorative short rungs
  const hLevels = [11.78, 12.6, 15.15, 16.05, 18.6, 19.5, 22.05, 22.95, 25.48];
  for (const y of hLevels) {
    const bar = new T.Mesh(new T.BoxGeometry(W, 0.085, barDepth), redMat);
    bar.position.set(0, y, 0.06);
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);
  }

  // Ground-floor matching red grille entrance frame (Y = 8.66 .. 11.44, width 3.16m)
  const gBot = 8.66, gTop = 11.44, gH = gTop - gBot, gMid = (gBot + gTop) * 0.5;
  const gBack = new T.Mesh(new T.BoxGeometry(W - 0.12, gH - 0.1, 0.05), backMat);
  gBack.position.set(0, gMid, 0.0);
  group.add(gBack);
  for (let i = 0; i < 6; i++) {
    const x = -W * 0.5 + (W * i) / 5;
    const bar = new T.Mesh(new T.BoxGeometry(i === 0 || i === 5 ? 0.11 : 0.065, gH, barDepth), redMat);
    bar.position.set(x, gMid, 0.06);
    bar.receiveShadow = true;
    group.add(bar);
  }
  for (const y of [gBot + 0.06, gMid, gTop - 0.06]) {
    const bar = new T.Mesh(new T.BoxGeometry(W, 0.085, barDepth), redMat);
    bar.position.set(0, y, 0.06);
    group.add(bar);
  }

  // Golden calligraphy sign 「志 / 淅 / 川 / 一 / 高」 mounted proud of red lattice
  const signMat = new T.MeshStandardMaterial({
    name: 'high1-zhi-gilt',
    visible: false,
    transparent: true,
    depthWrite: false,
    roughness: 0.34,
    metalness: 0.58,
    emissive: 0x3b2c0a,
    emissiveIntensity: 0.32,
  });
  const signPlane = new T.Mesh(new T.PlaneGeometry(2.96, 13.4), signMat);
  signPlane.name = 'landmark:high1-zhi-letters';
  signPlane.position.set(0, yMid + 0.04, 0.16);
  signPlane.castShadow = false;
  signPlane.receiveShadow = false;
  queue.push(() => new T.TextureLoader().load('./zhi-sign.png?v=1225xi', tex => {
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=Math.min(tier.aniso || 4,8);
    signMat.map=tex;signMat.visible=true;signMat.needsUpdate=true;
    queue.ready();
  }));
  group.add(signPlane);

  scene.add(group);
  return signPlane;
}

function makeHonorTexture(spec, aniso) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 552;
  const ctx = c.getContext('2d');

  // Festive deep crimson radial/vertical gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, c.height);
  bg.addColorStop(0, '#a81414');
  bg.addColorStop(0.5, '#c41c1b');
  bg.addColorStop(1, '#8c0f10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle radial glow behind headline
  const glow = ctx.createRadialGradient(c.width * 0.5, 110, 20, c.width * 0.5, 110, 460);
  glow.addColorStop(0, 'rgba(255, 224, 130, 0.24)');
  glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, c.width, c.height);

  // Outer & inner traditional gold double borders
  ctx.strokeStyle = '#f2cc6c';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.strokeStyle = 'rgba(255, 232, 160, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(30, 30, c.width - 60, c.height - 60);

  // Corner gold accents
  for (const [cx, cy] of [[30, 30], [c.width - 30, 30], [30, c.height - 30], [c.width - 30, c.height - 30]]) {
    ctx.fillStyle = '#f5d276';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kicker badge pill
  ctx.fillStyle = '#f5cf6b';
  ctx.beginPath();
  ctx.roundRect(c.width * 0.5 - 92, 42, 184, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#8b0c0c';
  ctx.font = '800 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.kicker, c.width * 0.5, 59);

  // Main golden headline
  ctx.fillStyle = '#ffea9e';
  ctx.shadowColor = 'rgba(65, 5, 5, 0.65)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.font = '800 44px "PingFang SC", "STSong", "Microsoft YaHei", serif';
  ctx.fillText(spec.banner, c.width * 0.5, 118);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtitle
  ctx.fillStyle = '#fff5d8';
  ctx.font = '600 21px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(spec.sub, c.width * 0.5, 162);

  // Thin gold divider line
  ctx.strokeStyle = 'rgba(245, 208, 112, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 188);
  ctx.lineTo(c.width - 76, 188);
  ctx.stroke();

  // Three crisp honor highlight cards
  const cardW = 286, cardH = 266, gap = 22;
  const startX = (c.width - (cardW * 3 + gap * 2)) * 0.5;
  const cardY = 208;
  spec.cards.forEach((card, i) => {
    const x = startX + i * (cardW + gap);
    ctx.fillStyle = 'rgba(110, 10, 12, 0.48)';
    ctx.strokeStyle = 'rgba(247, 211, 116, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    // Card header bar
    ctx.fillStyle = 'rgba(245, 207, 107, 0.18)';
    ctx.beginPath();
    ctx.roundRect(x + 10, cardY + 12, cardW - 20, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe596';
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.head, x + cardW * 0.5, cardY + 35);

    // Big stat / honor callout
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.big, x + cardW * 0.5, cardY + 114);

    // Wrapped description lines
    ctx.fillStyle = '#ffeed0';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    const text = card.desc;
    const maxChars = 13;
    const lines = [];
    for (let k = 0; k < text.length; k += maxChars) lines.push(text.slice(k, k + maxChars));
    lines.slice(0, 3).forEach((ln, li) => {
      ctx.fillText(ln, x + cardW * 0.5, cardY + 174 + li * 28);
    });
  });

  // Footer ribbon text
  ctx.fillStyle = '#f8d87e';
  ctx.font = '600 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(spec.footer, c.width * 0.5, c.height - 46);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(aniso || 4, 8);
  return tex;
}

function buildHonorBoards(scene, tier, queue) {
  const root = new T.Group();
  root.name = 'landmark:gate-honor-boards';

  const frameMat = new T.MeshStandardMaterial({
    name: 'honor-board-frame',
    color: 0x8e1918,
    roughness: 0.42,
    metalness: 0.34,
  });
  const goldMat = new T.MeshStandardMaterial({
    name: 'honor-board-gold',
    color: 0xd9b25a,
    roughness: 0.32,
    metalness: 0.62,
  });
  const postMat = new T.MeshStandardMaterial({
    name: 'honor-board-post',
    color: 0x45494e,
    roughness: 0.45,
    metalness: 0.55,
  });
  const backMat = new T.MeshStandardMaterial({
    name: 'honor-board-back',
    color: 0x6f1616,
    roughness: 0.58,
    metalness: 0.22,
  });

  const W = 3.8, H = 2.04, baseH = 0.62, D = 0.12;
  const frontMeshes = [];

  for (let i = 0; i < HONOR_BOARDS.length; i++) {
    const spec = HONOR_BOARDS[i];
    const stand = new T.Group();
    stand.name = `landmark:honor-board-${i + 1}`;
    // Right side of gate-to-glass-bridge walkway (+X, beside right planters), facing LEFT (-X)
    stand.position.set(HONOR_X, HONOR_Y, spec.z);
    stand.rotation.y = -Math.PI / 2;

    // Twin steel legs & ground plinth plates
    for (const sx of [-W * 0.46, W * 0.46]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.11, baseH + H + 0.14, 0.11), postMat);
      leg.position.set(sx, (baseH + H + 0.14) * 0.5, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      stand.add(leg);

      const foot = new T.Mesh(new T.BoxGeometry(0.24, 0.05, 0.24), postMat);
      foot.position.set(sx, 0.025, 0);
      foot.receiveShadow = true;
      stand.add(foot);
    }

    // Main crimson board cabinet
    const cabinet = new T.Mesh(new T.BoxGeometry(W + 0.12, H + 0.12, D), [
      frameMat, frameMat, frameMat, frameMat, frameMat, backMat,
    ]);
    cabinet.position.set(0, baseH + H * 0.5, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    stand.add(cabinet);

    // Gold inner perimeter strips
    const topTrim = new T.Mesh(new T.BoxGeometry(W + 0.16, 0.045, D + 0.03), goldMat);
    topTrim.position.set(0, baseH + H + 0.06, 0.01);
    const botTrim = new T.Mesh(new T.BoxGeometry(W + 0.16, 0.045, D + 0.03), goldMat);
    botTrim.position.set(0, baseH - 0.06, 0.01);
    stand.add(topTrim, botTrim);

    // Traditional sloped protective red canopy eave on top
    const eave = new T.Mesh(new T.BoxGeometry(W + 0.32, 0.09, 0.46), frameMat);
    eave.position.set(0, baseH + H + 0.18, 0.05);
    eave.rotation.x = 0.09;
    eave.castShadow = true;
    stand.add(eave);

    const eaveGold = new T.Mesh(new T.BoxGeometry(W + 0.34, 0.032, 0.03), goldMat);
    eaveGold.position.set(0, baseH + H + 0.16, 0.28);
    stand.add(eaveGold);

    // High-res printed Gaokao honor poster face (local +Z -> faces -X toward the central walkway)
    const posterMat = new T.MeshStandardMaterial({
      name: `honor-poster-${i + 1}`,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.04,
      emissive: 0x220404,
      emissiveIntensity: 0.14,
    });
    const poster = new T.Mesh(new T.PlaneGeometry(W, H), posterMat);
    poster.name = `landmark:honor-poster-${i + 1}`;
    poster.position.set(0, baseH + H * 0.5, D * 0.5 + 0.008);
    stand.add(poster);
    frontMeshes.push(poster);

    queue.push(() => {
      posterMat.map = makeHonorTexture(spec, tier?.aniso);
      posterMat.needsUpdate = true;
      queue.ready();
    });

    root.add(stand);
  }

  scene.add(root);
  return frontMeshes[0];
}

export function steleBlocked(x, z) {
  if (detailsBlocked(x, z)) return true;
  const dx = x - STELE_POS.x;
  const dz = z - STELE_POS.z;
  const c = Math.cos(-STELE_POS.rotY), s = Math.sin(-STELE_POS.rotY);
  const lx = dx * c + dz * s;
  const lz = -dx * s + dz * c;
  if (Math.abs(lx) < STELE_BLOCK.halfL && Math.abs(lz) < STELE_BLOCK.halfW) return true;
  if (Math.abs(x - HONOR_X) < 0.46) {
    for (const b of HONOR_BOARDS) {
      if (Math.abs(z - b.z) < 2.15) return true;
    }
  }
  return false;
}

export function buildLandmarks(scene, tier, onReady) {
  const jobs = [], meshes = [];
  for (const dm of buildCampusPhotoDetails(scene)) meshes.push(dm);
  for (const build of [buildStele, buildHigh1ZhiSign, buildHonorBoards]) {
    const queue = [];
    queue.ready = onReady;
    const mesh = build(scene, tier, queue);
    meshes.push(mesh);
    mesh.updateWorldMatrix(true, false);
    const sphere = new T.Box3().setFromObject(mesh).getBoundingSphere(new T.Sphere());
    sphere.radius += 48;
    jobs.push({ sphere, queue });
  }
  const frustum = new T.Frustum(), pv = new T.Matrix4();
  function update(cam) {
    if (!jobs.length || cam.isOrthographicCamera) return;
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for (let i=jobs.length-1;i>=0;i--) {
      const {sphere,queue} = jobs[i];
      const distance = cam.position.distanceTo(sphere.center);
      if (distance > 55 && (distance > 180*cam.zoom || !frustum.intersectsSphere(sphere))) continue;
      jobs.splice(i,1);
      for (const load of queue) load();
    }
  }
  return {meshes,blocked:steleBlocked,update};
}
