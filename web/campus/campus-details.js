import * as T from './three.module.min.js';

// Reference-photo driven architectural campus enhancements:
// 1) High-1 W-shape office facades (Left U solid[21] & Right U solid[20]):
//    rusticated granite ashlar 1F base, cream cornice belt, dark-grey gridded cladding,
//    3-pane blue-tinted windows, center terracotta vertical lattice grille, red-brown courtyard ramp & Y-lamp.
// 2) Gate-to-Multi-Function-Building & High-3 retaining-wall road (z=264.5..276.7, x=12..117):
//    9.2m asphalt roadway with white parking bays, storm grates, parked scale vehicles,
//    ~1.9m warm-buff stacked-stone retaining wall + white PVC drainage pipes + 0.66m glass guardrail + trailing vines,
//    and Multi-function building 1F stone base / brick-red accent bands / glass balconies / streetlamps.
//    (Intentionally omits off-campus residential building beyond x < 0.)
// 3) East Lake concrete-pier boardwalk + High-2 Canteen rear & High-2 5F building rear (Photo 4):
//    elevated lakeside concrete deck on short square water piers, stone-pillar & steel-wire balustrade,
//    wooden shrub planters, golden winter reeds, Y-shaped lamps, extra shallow-water koi accents,
//    High-2 Canteen rear grey grid + tall vertical stairwell window bays + dark hip eave roof,
//    and High-2 5F building rear facade with recessed stacked AC outdoor units & right cantilevered canopy.

function makeCanvasTex(w, h, paint, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function makeAshlarTex(baseHex, darkHex, lightHex, repeat) {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, w, h);
    let s = 419;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const rows = 8;
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = -(row % 2) * 34;
      while (x < w) {
        const bw = 54 + Math.floor(r() * 44);
        const shade = r();
        ctx.fillStyle = shade < 0.34 ? darkHex : shade < 0.72 ? baseHex : lightHex;
        ctx.fillRect(x + 2, row * rh + 2, bw - 4, rh - 4);
        // Chiseled rough highlight on top-left & shadow on bottom-right
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x + 3, row * rh + 3, bw - 8, 3);
        ctx.fillStyle = 'rgba(20,18,16,0.22)';
        ctx.fillRect(x + 3, (row + 1) * rh - 5, bw - 6, 3);
        // Subtle mineral speckles
        for (let k = 0; k < 12; k++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
          ctx.fillRect(x + 4 + r() * (bw - 10), row * rh + 4 + r() * (rh - 10), 4, 3);
        }
        x += bw;
      }
    }
  }, repeat);
}

function makeGridCladdingTex(bgHex, seamHex, repeat) {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    let s = 881;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const cols = 4, rows = 8;
    const cw = w / cols, rh = h / rows;
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const d = (r() - 0.5) * 14;
        ctx.fillStyle = d > 0 ? `rgba(255,255,255,${(d / 255).toFixed(3)})` : `rgba(0,0,0,${(-d / 255).toFixed(3)})`;
        ctx.fillRect(cx * cw + 2, ry * rh + 2, cw - 4, rh - 4);
      }
    }
    ctx.strokeStyle = seamHex;
    ctx.lineWidth = 3;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, h); ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      ctx.beginPath(); ctx.moveTo(0, j * rh); ctx.lineTo(w, j * rh); ctx.stroke();
    }
  }, repeat);
}

function makeWindowTex(panes = 3, skyTop = '#8fc0df', skyBot = '#cfe4f2') {
  return makeCanvasTex(256, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, skyTop);
    g.addColorStop(0.55, skyBot);
    g.addColorStop(1, '#586d7d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Subtle diagonal glass reflection
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(w * 0.14, 0); ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(w * 0.10, h); ctx.lineTo(0, h);
    ctx.closePath(); ctx.fill();
    // Dark aluminum outer frame + inner mullions
    ctx.strokeStyle = '#232930';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.lineWidth = 6;
    for (let i = 1; i < panes; i++) {
      const x = (w * i) / panes;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    // Upper transom horizontal bar
    ctx.beginPath(); ctx.moveTo(0, h * 0.28); ctx.lineTo(w, h * 0.28); ctx.stroke();
  });
}

function addYLamp(parent, x, y, z, rotY = 0) {
  const poleMat = new T.MeshStandardMaterial({ color: 0x73322e, roughness: 0.45, metalness: 0.45 });
  const lampHeadMat = new T.MeshStandardMaterial({ color: 0xf7f0d8, emissive: 0xffe8b0, emissiveIntensity: 0.35, roughness: 0.3 });
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const mast = new T.Mesh(new T.BoxGeometry(0.11, 3.8, 0.11), poleMat);
  mast.position.y = 1.9;
  mast.castShadow = true;
  g.add(mast);
  const arm = new T.Mesh(new T.BoxGeometry(0.09, 0.95, 0.09), poleMat);
  arm.position.set(0.24, 3.95, 0);
  arm.rotation.z = -0.45;
  g.add(arm);
  const arm2 = new T.Mesh(new T.BoxGeometry(0.08, 0.65, 0.08), poleMat);
  arm2.position.set(-0.18, 3.65, 0);
  arm2.rotation.z = 0.48;
  g.add(arm2);
  const head = new T.Mesh(new T.BoxGeometry(0.36, 0.08, 0.16), lampHeadMat);
  head.position.set(0.45, 4.35, 0);
  g.add(head);
  parent.add(g);
}

// ============================================================================
// 1. PHOTO 1: HIGH-1 W-SHAPE OFFICE FACADES (LEFT U solid[21] & RIGHT U solid[20])
// ============================================================================
function buildHigh1OfficeFacades(scene) {
  const root = new T.Group();
  root.name = 'landmark:high1-office-facades';

  const stoneBaseTex = makeAshlarTex('#8b8e8c', '#636664', '#b0b3af', [9, 2.2]);
  const upperGridTex = makeGridCladdingTex('#6c7175', '#42474c', [10, 5.5]);
  const winTex = makeWindowTex(3);

  const stoneBaseMat = new T.MeshStandardMaterial({ map: stoneBaseTex, roughness: 0.86, metalness: 0.04 });
  const creamBeltMat = new T.MeshStandardMaterial({ color: 0xe2d6c0, roughness: 0.66, metalness: 0.04 });
  const upperWallMat = new T.MeshStandardMaterial({ map: upperGridTex, roughness: 0.72, metalness: 0.08 });
  const winMat = new T.MeshStandardMaterial({ map: winTex, roughness: 0.18, metalness: 0.35 });
  const redGrilleMat = new T.MeshStandardMaterial({ color: 0x8f3632, roughness: 0.46, metalness: 0.28 });
  const darkBackMat = new T.MeshStandardMaterial({ color: 0x20252b, roughness: 0.88, metalness: 0.08 });

  // Both W-shape U-bottom office facades facing the High-1 courtyards (-Z)
  const offices = [
    {
      name: 'left-u-zhi',
      midX: -203.37,
      midZ: -90.39,
      nx: -0.0502,
      nz: -0.9987,
      rotY: Math.PI + 0.05022,
      width: 26.2,
      hasOwnGrille: false, // Left U already has the golden 「志 淅 川 一 高」 lattice built in stele.js
    },
    {
      name: 'right-u-office',
      midX: -148.00,
      midZ: -86.40,
      nx: -0.0674,
      nz: -0.9977,
      rotY: Math.PI + 0.06745,
      width: 27.1,
      hasOwnGrille: true, // Mirror the same architectural grille style onto Right U office
    },
  ];

  const yBase = 8.16;
  const h1F = 3.28; // 8.16 .. 11.44
  const hBelt = 0.42; // 11.44 .. 11.86
  const yUpperBot = yBase + h1F + hBelt; // 11.86
  const yTop = 25.66;
  const hUpper = yTop - yUpperBot; // 13.80
  const grilleW = 3.24;

  for (const off of offices) {
    const g = new T.Group();
    g.name = `landmark:high1-facade-${off.name}`;
    // Mount flush just outside building north wall
    g.position.set(off.midX + off.nx * 0.08, 0, off.midZ + off.nz * 0.08);
    g.rotation.y = off.rotY;

    const sideW = (off.width - grilleW) * 0.5;
    for (const sx of [-1, 1]) {
      const cx = sx * (grilleW * 0.5 + sideW * 0.5);

      // 1F Rough-cut grey rusticated granite ashlar block base
      const baseSlab = new T.Mesh(new T.BoxGeometry(sideW, h1F, 0.14), stoneBaseMat);
      baseSlab.position.set(cx, yBase + h1F * 0.5, 0.01);
      baseSlab.castShadow = true;
      baseSlab.receiveShadow = true;
      g.add(baseSlab);

      // 2F-5F Dark-grey gridded stone cladding wall
      const upperSlab = new T.Mesh(new T.BoxGeometry(sideW, hUpper, 0.10), upperWallMat);
      upperSlab.position.set(cx, yUpperBot + hUpper * 0.5, -0.01);
      upperSlab.castShadow = true;
      upperSlab.receiveShadow = true;
      g.add(upperSlab);

      // Crisp 3-pane blue-tinted windows: 2 columns per wing × 4 upper floors + 2 windows on 1F
      const winCols = [
        sx * (grilleW * 0.5 + sideW * 0.30),
        sx * (grilleW * 0.5 + sideW * 0.72),
      ];
      for (const wx of winCols) {
        // 1F ground window
        const w1 = new T.Mesh(new T.PlaneGeometry(2.35, 1.75), winMat);
        w1.position.set(wx, yBase + 1.88, 0.09);
        g.add(w1);
        // 2F - 5F upper windows
        for (let fl = 0; fl < 4; fl++) {
          const wy = yUpperBot + 1.78 + fl * 3.45;
          const wu = new T.Mesh(new T.PlaneGeometry(2.55, 1.88), winMat);
          wu.position.set(wx, wy, 0.055);
          g.add(wu);
        }
      }
    }

    // Continuous protruding warm-cream horizontal stone cornice belt between 1F and 2F
    const belt = new T.Mesh(new T.BoxGeometry(off.width + 0.14, hBelt, 0.24), creamBeltMat);
    belt.position.set(0, yBase + h1F + hBelt * 0.5, 0.04);
    belt.castShadow = true;
    belt.receiveShadow = true;
    g.add(belt);

    // Subtle roof parapet cap
    const cap = new T.Mesh(new T.BoxGeometry(off.width + 0.16, 0.28, 0.26), creamBeltMat);
    cap.position.set(0, yTop + 0.08, 0.04);
    g.add(cap);

    // Right U office gets matching full-height terracotta red vertical lattice grille
    if (off.hasOwnGrille) {
      const W = 3.16, yBot = 11.72, yGTop = 25.56, H = yGTop - yBot, yMid = (yBot + yGTop) * 0.5;
      const backing = new T.Mesh(new T.BoxGeometry(W - 0.14, H - 0.12, 0.05), darkBackMat);
      backing.position.set(0, yMid, 0.01);
      g.add(backing);
      for (let i = 0; i < 8; i++) {
        const bx = -W * 0.5 + (W * i) / 7;
        const bar = new T.Mesh(new T.BoxGeometry(i === 0 || i === 7 ? 0.11 : 0.065, H, 0.14), redGrilleMat);
        bar.position.set(bx, yMid, 0.07);
        bar.castShadow = true;
        g.add(bar);
      }
      for (const hy of [11.78, 12.6, 15.15, 16.05, 18.6, 19.5, 22.05, 22.95, 25.48]) {
        const hbar = new T.Mesh(new T.BoxGeometry(W, 0.085, 0.14), redGrilleMat);
        hbar.position.set(0, hy, 0.07);
        g.add(hbar);
      }
      // 1F red lattice entrance frame
      const gBot = 8.66, gTop = 11.44, gH = gTop - gBot, gMid = (gBot + gTop) * 0.5;
      const gBack = new T.Mesh(new T.BoxGeometry(W - 0.12, gH - 0.1, 0.05), darkBackMat);
      gBack.position.set(0, gMid, 0.01);
      g.add(gBack);
      for (let i = 0; i < 6; i++) {
        const bx = -W * 0.5 + (W * i) / 5;
        const bar = new T.Mesh(new T.BoxGeometry(i === 0 || i === 5 ? 0.11 : 0.065, gH, 0.14), redGrilleMat);
        bar.position.set(bx, gMid, 0.07);
        g.add(bar);
      }
      for (const hy of [gBot + 0.06, gMid, gTop - 0.06]) {
        const hbar = new T.Mesh(new T.BoxGeometry(W, 0.085, 0.14), redGrilleMat);
        hbar.position.set(0, hy, 0.07);
        g.add(hbar);
      }
    }

    // Photo 1 foreground courtyard accents in front of Left U office:
    // terracotta red-brown apron, warm yellow tiled crosswalk strip, stainless ramp railing + hedge, Y-lamp
    if (off.name === 'left-u-zhi') {
      const redPaveMat = new T.MeshStandardMaterial({ color: 0xa4524c, roughness: 0.88, metalness: 0.02 });
      const yellowTileMat = new T.MeshStandardMaterial({ color: 0xd9c28a, roughness: 0.82, metalness: 0.03 });
      const steelMat = new T.MeshStandardMaterial({ color: 0xc2c7cc, roughness: 0.30, metalness: 0.72 });
      const hedgeMat = new T.MeshStandardMaterial({ color: 0x3b632d, roughness: 0.90 });

      const apron = new T.Mesh(new T.PlaneGeometry(24.0, 9.2), redPaveMat);
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(0, yBase + 0.022, 5.2);
      apron.receiveShadow = true;
      g.add(apron);

      const walkStrip = new T.Mesh(new T.PlaneGeometry(9.6, 2.2), yellowTileMat);
      walkStrip.rotation.x = -Math.PI / 2;
      walkStrip.position.set(4.5, yBase + 0.028, 3.6);
      walkStrip.receiveShadow = true;
      g.add(walkStrip);

      // Stainless steel ramp balustrade + low clipped hedge on the left side (Photo 1 foreground)
      const railTop = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 6.2), steelMat);
      railTop.position.set(8.6, yBase + 0.94, 5.8);
      g.add(railTop);
      const railMid = new T.Mesh(new T.BoxGeometry(0.04, 0.04, 6.2), steelMat);
      railMid.position.set(8.6, yBase + 0.48, 5.8);
      g.add(railMid);
      for (let p = 0; p <= 8; p++) {
        const post = new T.Mesh(new T.BoxGeometry(0.045, 0.94, 0.045), steelMat);
        post.position.set(8.6, yBase + 0.47, 2.7 + p * (6.2 / 8));
        g.add(post);
      }
      const hedge = new T.Mesh(new T.BoxGeometry(0.82, 0.56, 5.8), hedgeMat);
      hedge.position.set(8.1, yBase + 0.28, 5.8);
      hedge.castShadow = true;
      g.add(hedge);

      // Signature dark-red Y-shaped campus light pole
      addYLamp(g, 5.2, yBase, 1.9, 0.15);
    }

    root.add(g);
  }

  scene.add(root);
  return root;
}

// ============================================================================
// 2. PHOTO 2: GATE-TO-MULTI-FUNCTION-BUILDING & HIGH-3 RETAINING WALL ROAD
//    Exact gap between High-3 plateau (z <= 264.5, y = 8.30) and Multi-function
//    building west wing solid[38]/solid[68] (z = 276.88, y = 6.71).
//    x spans 10 .. 118 (leaves off-campus west end x < 0 untouched).
// ============================================================================
const ROAD_BOXES = [];

function addLowPolyCar(parent, x, y, z, rotY, bodyColor) {
  const car = new T.Group();
  car.position.set(x, y, z);
  car.rotation.y = rotY;
  const bodyMat = new T.MeshStandardMaterial({ color: bodyColor, roughness: 0.34, metalness: 0.42 });
  const glassMat = new T.MeshStandardMaterial({ color: 0x24313d, roughness: 0.16, metalness: 0.65 });
  const tireMat = new T.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.88 });
  const tailMat = new T.MeshStandardMaterial({ color: 0xc92a22, emissive: 0x550806, emissiveIntensity: 0.35, roughness: 0.3 });

  // Lower chassis (~4.5m long x 1.84m wide — matches CR-V / sedan scale in Photo 2)
  const lower = new T.Mesh(new T.BoxGeometry(4.45, 0.72, 1.84), bodyMat);
  lower.position.y = 0.62;
  lower.castShadow = true;
  lower.receiveShadow = true;
  car.add(lower);

  // Upper greenhouse cabin
  const cabin = new T.Mesh(new T.BoxGeometry(2.45, 0.56, 1.62), bodyMat);
  cabin.position.set(-0.15, 1.24, 0);
  cabin.castShadow = true;
  car.add(cabin);

  // Windshield & side windows
  const sideWin = new T.Mesh(new T.BoxGeometry(2.18, 0.42, 1.65), glassMat);
  sideWin.position.set(-0.15, 1.24, 0);
  car.add(sideWin);
  const frontBackWin = new T.Mesh(new T.BoxGeometry(2.48, 0.40, 1.44), glassMat);
  frontBackWin.position.set(-0.15, 1.24, 0);
  car.add(frontBackWin);

  // Rear taillights
  for (const sz of [-0.64, 0.64]) {
    const tl = new T.Mesh(new T.BoxGeometry(0.06, 0.16, 0.34), tailMat);
    tl.position.set(2.22, 0.78, sz);
    car.add(tl);
  }

  // 4 wheels
  const wheelGeo = new T.CylinderGeometry(0.34, 0.34, 0.24, 14);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.35, 1.35]) {
    for (const wz of [-0.88, 0.88]) {
      const w = new T.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.34, wz);
      car.add(w);
    }
  }
  parent.add(car);
  ROAD_BOXES.push([x - 2.35, x + 2.35, z - 1.05, z + 1.05, y, y + 1.8]);
}

function buildGateRetainingRoad(scene) {
  const root = new T.Group();
  root.name = 'landmark:gate-retaining-road';

  const xMin = 12.0, xMax = 117.0;
  const roadLen = xMax - xMin; // 105 m
  const roadMidX = (xMin + xMax) * 0.5;
  const yRoad = 6.72;
  const zWall = 264.6;
  const zRoadMid = 269.7;
  const roadW = 9.2; // 6.5m drive lane + 2.7m parking bay lane

  // 1. Dark smooth asphalt surface + crisp white lane / parking lines
  const roadTex = makeCanvasTex(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a3e44';
    ctx.fillRect(0, 0, w, h);
    let s = 313;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 4200; i++) {
      const v = 50 + Math.floor(r() * 24);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(r() * w, r() * h, 3, 2);
    }
    // Parking lane solid white divider on the +Z (multi-function building) side
    ctx.fillStyle = 'rgba(238, 240, 242, 0.86)';
    ctx.fillRect(0, h * 0.68, w, 6);
    // Parking stall cross dividers every ~5.4m
    for (let px = 64; px < w; px += 128) {
      ctx.fillRect(px, h * 0.68, 5, h * 0.28);
    }
    // Left gutter concrete strip
    ctx.fillStyle = '#6f7378';
    ctx.fillRect(0, 0, w, 12);
  }, [4, 1]);
  const roadMat = new T.MeshStandardMaterial({ map: roadTex, roughness: 0.86, metalness: 0.04 });
  const roadMesh = new T.Mesh(new T.PlaneGeometry(roadLen, roadW), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(roadMidX, yRoad + 0.025, zRoadMid);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Right concrete sidewalk strip alongside Multi-function building (z = 274.3 .. 276.7)
  const curbMat = new T.MeshStandardMaterial({ color: 0xb9b8b2, roughness: 0.84 });
  const sidewalk = new T.Mesh(new T.BoxGeometry(roadLen, 0.16, 2.35), curbMat);
  sidewalk.position.set(roadMidX, yRoad + 0.08, 275.48);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // Storm drain grates along left gutter + circular manhole covers
  const ironMat = new T.MeshStandardMaterial({ color: 0x30343a, roughness: 0.6, metalness: 0.55 });
  for (let gx = xMin + 8; gx < xMax - 6; gx += 16) {
    const grate = new T.Mesh(new T.BoxGeometry(0.75, 0.03, 0.42), ironMat);
    grate.position.set(gx, yRoad + 0.035, 265.42);
    root.add(grate);
    const manhole = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.025, 16), ironMat);
    manhole.position.set(gx + 5.5, yRoad + 0.032, 268.9);
    root.add(manhole);
  }

  // 2. LEFT WARM-BUFF STACKED-STONE RETAINING WALL (Photo 2 left side, y = 6.66 .. 8.56, ~1.90m tall)
  const wallH = 1.92;
  const retainTex = makeAshlarTex('#bda47a', '#9c835c', '#d2be96', [32, 2.2]);
  const retainMat = new T.MeshStandardMaterial({ map: retainTex, roughness: 0.90, metalness: 0.02 });
  const retainWall = new T.Mesh(new T.BoxGeometry(roadLen, wallH, 0.68), retainMat);
  retainWall.position.set(roadMidX, yRoad - 0.04 + wallH * 0.5, zWall);
  retainWall.castShadow = true;
  retainWall.receiveShadow = true;
  root.add(retainWall);

  // Stone coping cap along top of retaining wall
  const copingMat = new T.MeshStandardMaterial({ color: 0xc9b998, roughness: 0.82 });
  const coping = new T.Mesh(new T.BoxGeometry(roadLen + 0.2, 0.12, 0.78), copingMat);
  coping.position.set(roadMidX, yRoad - 0.04 + wallH + 0.06, zWall);
  coping.castShadow = true;
  root.add(coping);

  // White vertical PVC drainage downpipes along the stone wall face (Photo 2 detail!)
  const pvcMat = new T.MeshStandardMaterial({ color: 0xeaece9, roughness: 0.42, metalness: 0.06 });
  for (let px = xMin + 12; px < xMax - 6; px += 18) {
    const pipe = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, wallH - 0.12, 10), pvcMat);
    pipe.position.set(px, yRoad + wallH * 0.5 - 0.04, zWall + 0.39);
    pipe.castShadow = true;
    root.add(pipe);
    const elbow = new T.Mesh(new T.BoxGeometry(0.11, 0.11, 0.22), pvcMat);
    elbow.position.set(px, yRoad + wallH - 0.10, zWall + 0.31);
    root.add(elbow);
  }

  // 3. TEMPERED GLASS GUARDRAIL ON TOP OF RETAINING WALL (0.66m tall — user: "半米多一点的玻璃护栏")
  const railBaseY = yRoad - 0.04 + wallH + 0.12; // ~8.70
  const railH = 0.66;
  const glassRailMat = new T.MeshStandardMaterial({
    color: 0xd5ecf5,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.38,
    side: T.DoubleSide,
  });
  const postSteelMat = new T.MeshStandardMaterial({ color: 0x565c62, roughness: 0.38, metalness: 0.68 });
  const glassStrip = new T.Mesh(new T.PlaneGeometry(roadLen, railH - 0.08), glassRailMat);
  glassStrip.position.set(roadMidX, railBaseY + railH * 0.5, zWall - 0.06);
  root.add(glassStrip);
  const topHandrail = new T.Mesh(new T.BoxGeometry(roadLen, 0.045, 0.055), postSteelMat);
  topHandrail.position.set(roadMidX, railBaseY + railH, zWall - 0.06);
  root.add(topHandrail);
  for (let px = xMin; px <= xMax; px += 2.6) {
    const post = new T.Mesh(new T.BoxGeometry(0.045, railH, 0.045), postSteelMat);
    post.position.set(px, railBaseY + railH * 0.5, zWall - 0.06);
    root.add(post);
  }

  // 4. TRAILING GREEN SHRUBS & CREEPERS CASCADING OVER THE STONE WALL (Photo 2 left edge!)
  const vineDarkMat = new T.MeshStandardMaterial({ color: 0x355a2a, roughness: 0.92 });
  const vineBrightMat = new T.MeshStandardMaterial({ color: 0x4b7434, roughness: 0.88 });
  const bloomMat = new T.MeshStandardMaterial({ color: 0xc93b3b, roughness: 0.72 });
  let seed = 617;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let vx = xMin + 1.5; vx < xMax - 1.5; vx += 2.4) {
    // Upper shrub mound behind guardrail lip
    const bush = new T.Mesh(
      new T.DodecahedronGeometry(0.55 + rnd() * 0.35, 1),
      rnd() > 0.45 ? vineDarkMat : vineBrightMat,
    );
    bush.scale.set(1.5, 0.72, 0.85);
    bush.position.set(vx, railBaseY + 0.16, zWall + 0.16);
    bush.castShadow = true;
    root.add(bush);
    // Cascading trailing vine drape over the stone wall face
    if (rnd() > 0.22) {
      const dropH = 0.65 + rnd() * 0.85;
      const drape = new T.Mesh(new T.BoxGeometry(0.9 + rnd() * 0.7, dropH, 0.14), vineBrightMat);
      drape.position.set(vx + (rnd() - 0.5) * 0.6, railBaseY - dropH * 0.46, zWall + 0.40);
      drape.rotation.z = (rnd() - 0.5) * 0.16;
      root.add(drape);
    }
    if (rnd() > 0.72) {
      const fl = new T.Mesh(new T.SphereGeometry(0.06, 6, 6), bloomMat);
      fl.position.set(vx + (rnd() - 0.5) * 0.5, railBaseY + 0.28, zWall + 0.48);
      root.add(fl);
    }
  }

  // 5. RIGHT SIDE: MULTI-FUNCTION BUILDING ARCHITECTURAL DETAIL SKIN (Photo 2 right side!)
  // Covers solid[38] & solid[68] south-facing road facade at z = 276.78, x = 14 .. 105
  const mfLen = 91.0, mfMidX = 59.5, mfZ = 276.78;
  const mfBaseTex = makeAshlarTex('#6f7479', '#4c5156', '#91969b', [26, 2.2]);
  const mfBaseMat = new T.MeshStandardMaterial({ map: mfBaseTex, roughness: 0.86 });
  const mfBrickAccentMat = new T.MeshStandardMaterial({ color: 0xa4453a, roughness: 0.68, metalness: 0.06 });
  const mfTrimMat = new T.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.74 });
  const mfBalconyGlassMat = new T.MeshStandardMaterial({
    color: 0xbad6e8,
    roughness: 0.18,
    metalness: 0.28,
    transparent: true,
    opacity: 0.46,
  });

  // 1F rusticated dark-grey stone plinth along road sidewalk
  const mfBase = new T.Mesh(new T.BoxGeometry(mfLen, 3.35, 0.18), mfBaseMat);
  mfBase.position.set(mfMidX, yRoad + 1.675, mfZ);
  mfBase.receiveShadow = true;
  root.add(mfBase);

  // Terracotta/brick-red horizontal spandrel accent bands & overhanging roof eaves (Photo 2 upper-right!)
  for (const fy of [yRoad + 6.95, yRoad + 10.45, yRoad + 13.95]) {
    for (let bx = 18; bx < 102; bx += 7.2) {
      const spandrel = new T.Mesh(new T.BoxGeometry(3.2, 0.78, 0.14), mfBrickAccentMat);
      spandrel.position.set(bx, fy, mfZ - 0.05);
      root.add(spandrel);
    }
  }
  const mfEave = new T.Mesh(new T.BoxGeometry(mfLen + 0.8, 0.56, 1.35), mfBrickAccentMat);
  mfEave.position.set(mfMidX, yRoad + 17.55, mfZ - 0.52);
  mfEave.castShadow = true;
  root.add(mfEave);

  // Cantilevered glass-railed balconies on 2F/3F/4F matching Photo 2 right side
  for (const bx of [32, 68, 96]) {
    for (const fy of [yRoad + 6.8, yRoad + 10.3, yRoad + 13.8]) {
      const slab = new T.Mesh(new T.BoxGeometry(6.8, 0.20, 1.45), mfTrimMat);
      slab.position.set(bx, fy, mfZ - 0.72);
      slab.castShadow = true;
      root.add(slab);
      const rail = new T.Mesh(new T.BoxGeometry(6.7, 0.96, 0.06), mfBalconyGlassMat);
      rail.position.set(bx, fy + 0.56, mfZ - 1.40);
      root.add(rail);
      const topBar = new T.Mesh(new T.BoxGeometry(6.8, 0.05, 0.08), postSteelMat);
      topBar.position.set(bx, fy + 1.04, mfZ - 1.40);
      root.add(topBar);
    }
  }

  // Modern dark minimalist streetlamps along the right sidewalk
  const lampPoleMat = new T.MeshStandardMaterial({ color: 0x262a2f, roughness: 0.42, metalness: 0.62 });
  const lampGlowMat = new T.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe4a8, emissiveIntensity: 0.4 });
  for (let lx = xMin + 10; lx < xMax - 6; lx += 18) {
    const pole = new T.Mesh(new T.BoxGeometry(0.10, 4.4, 0.10), lampPoleMat);
    pole.position.set(lx, yRoad + 2.2, 274.75);
    pole.castShadow = true;
    root.add(pole);
    const arm = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.92), lampPoleMat);
    arm.position.set(lx, yRoad + 4.38, 274.30);
    root.add(arm);
    const bulb = new T.Mesh(new T.BoxGeometry(0.18, 0.05, 0.42), lampGlowMat);
    bulb.position.set(lx, yRoad + 4.34, 274.05);
    root.add(bulb);
  }

  // 4 parked vehicles along the right parking bays for immediate real-world road-width scale (Photo 2!)
  addLowPolyCar(root, 98.5, yRoad + 0.02, 272.6, 0, 0xeaecef);  // White SUV (foreground CR-V)
  addLowPolyCar(root, 78.0, yRoad + 0.02, 272.6, 0, 0x86242a);  // Burgundy sedan
  addLowPolyCar(root, 56.5, yRoad + 0.02, 272.6, 0, 0x5c6670);  // Dark-grey sedan
  addLowPolyCar(root, 34.0, yRoad + 0.02, 272.6, 0, 0xd4d8de);  // Silver sedan

  // Register retaining wall collision so players do not clip through it from below
  ROAD_BOXES.push([xMin - 0.5, xMax + 0.5, zWall - 0.55, zWall + 0.55, yRoad - 0.2, yRoad + wallH + 0.8]);

  scene.add(root);
  return root;
}

// ============================================================================
// 3. PHOTO 4: EAST LAKE CONCRETE-PIER BOARDWALK, KOI ACCENTS, HIGH-2 CANTEEN
//    REAR FACADE (solid[8]) & HIGH-2 5F BUILDING REAR FACADE (solid[9])
// ============================================================================
function buildLakesideAndHigh2Rear(scene) {
  const root = new T.Group();
  root.name = 'landmark:east-lake-boardwalk-and-high2-rear';

  const waterY = 8.198;
  const deckY = 8.98; // ~0.78m above water on visible short square concrete piers (Photo 4!)

  // 1. Concrete-pier lakeside boardwalk along East Lake northeast shore: (153.5, 97.4) -> (184.8, 81.4)
  const p0 = [153.5, 97.4], p1 = [184.8, 81.4];
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
  const bwLen = Math.hypot(dx, dz); // ~35.15 m
  const bwAngle = Math.atan2(-dz, dx);
  const bwMidX = (p0[0] + p1[0]) * 0.5;
  const bwMidZ = (p0[1] + p1[1]) * 0.5;

  const bw = new T.Group();
  bw.position.set(bwMidX, 0, bwMidZ);
  bw.rotation.y = bwAngle;

  const concreteMat = new T.MeshStandardMaterial({ color: 0xbcb7ad, roughness: 0.84, metalness: 0.03 });
  const darkPierMat = new T.MeshStandardMaterial({ color: 0x87837a, roughness: 0.90 });
  const stonePostMat = new T.MeshStandardMaterial({ color: 0xa6a39c, roughness: 0.80 });
  const wireMat = new T.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.28, metalness: 0.78 });
  const woodPlanterMat = new T.MeshStandardMaterial({ color: 0x8a5e3b, roughness: 0.82 });
  const shrubMat = new T.MeshStandardMaterial({ color: 0x625a34, roughness: 0.92 });
  const palmMat = new T.MeshStandardMaterial({ color: 0x3f6b32, roughness: 0.86 });
  const reedMat = new T.MeshStandardMaterial({ color: 0xb89c68, roughness: 0.94 });

  // Boardwalk deck slab
  const deck = new T.Mesh(new T.BoxGeometry(bwLen, 0.24, 3.1), concreteMat);
  deck.position.set(0, deckY, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bw.add(deck);

  // Short square concrete piers supporting the boardwalk over the water (visible reflection in Photo 4!)
  const pierH = deckY - waterY + 0.65;
  for (let px = -bwLen * 0.48; px <= bwLen * 0.48; px += 3.2) {
    for (const pz of [-1.15, 1.15]) {
      const pier = new T.Mesh(new T.BoxGeometry(0.42, pierH, 0.42), darkPierMat);
      pier.position.set(px, deckY - 0.12 - pierH * 0.5, pz);
      pier.castShadow = true;
      bw.add(pier);
    }
  }

  // Stone-pillar & 3-wire stainless steel lakeside balustrade along the water-facing edge (-Z local -> lake side)
  const railZ = -1.42;
  for (let px = -bwLen * 0.48; px <= bwLen * 0.48; px += 2.6) {
    const post = new T.Mesh(new T.BoxGeometry(0.14, 1.04, 0.14), stonePostMat);
    post.position.set(px, deckY + 0.64, railZ);
    post.castShadow = true;
    bw.add(post);
  }
  for (const ry of [0.36, 0.64, 0.92, 1.12]) {
    const wire = new T.Mesh(new T.BoxGeometry(bwLen, ry > 1.0 ? 0.045 : 0.018, ry > 1.0 ? 0.055 : 0.018), wireMat);
    wire.position.set(0, deckY + ry, railZ);
    bw.add(wire);
  }

  // Wooden shrub & palm planter boxes along the boardwalk (Photo 4 center!)
  for (const bx of [-5.2, -1.6, 5.4, 11.2]) {
    const planter = new T.Mesh(new T.BoxGeometry(1.55, 0.62, 0.64), woodPlanterMat);
    planter.position.set(bx, deckY + 0.42, -0.78);
    planter.castShadow = true;
    bw.add(planter);
    const bush = new T.Mesh(new T.DodecahedronGeometry(0.48, 1), shrubMat);
    bush.scale.set(1.4, 0.9, 0.72);
    bush.position.set(bx, deckY + 0.92, -0.78);
    bw.add(bush);
    // Small fan palm center accent
    for (let f = 0; f < 5; f++) {
      const frond = new T.Mesh(new T.BoxGeometry(0.14, 0.62, 0.04), palmMat);
      frond.position.set(bx, deckY + 1.16, -0.78);
      frond.rotation.set(0.35, f * 1.25, 0.42);
      bw.add(frond);
    }
  }

  // Green campus recycling trash bin (Photo 4 left side of boardwalk!)
  const binMat = new T.MeshStandardMaterial({ color: 0x2f8f4e, roughness: 0.52 });
  const bin = new T.Mesh(new T.BoxGeometry(0.54, 0.92, 0.48), binMat);
  bin.position.set(-12.6, deckY + 0.58, -0.82);
  bin.castShadow = true;
  bw.add(bin);

  // Two dark-red Y-shaped lakeside lamp posts (Photo 4 left & right!)
  addYLamp(bw, -14.2, deckY + 0.12, -1.10, 0.25);
  addYLamp(bw, 14.5, deckY + 0.12, -1.10, -0.35);

  // Clusters of golden winter lakeside reeds rising beside the concrete piers (Photo 4!)
  for (const [rx, rz] of [[-4.8, -1.85], [-2.1, -1.95], [3.6, -1.80]]) {
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2;
      const stalk = new T.Mesh(new T.CylinderGeometry(0.014, 0.022, 0.95 + (k % 3) * 0.28, 5), reedMat);
      stalk.position.set(rx + Math.cos(ang) * 0.35, waterY + 0.42, rz + Math.sin(ang) * 0.25);
      stalk.rotation.z = Math.cos(ang) * 0.18;
      stalk.rotation.x = Math.sin(ang) * 0.14;
      bw.add(stalk);
    }
  }

  root.add(bw);

  // 2. HIGH-2 CANTEEN REAR FACADE (solid[8] edge 1: (209.32,118.06) -> (186.06,76.60), facing West-NW toward East Lake)
  const cMidX = 197.69, cMidZ = 97.33;
  const cdx = 186.06 - 209.32, cdz = 76.60 - 118.06;
  const cLen = Math.hypot(cdx, cdz); // 47.54 m
  // Outward normal pointing toward lake (-X, +Z)
  const cnx = cdz / cLen, cnz = -cdx / cLen;
  const cRotY = Math.atan2(cnx, cnz);

  const canteenRear = new T.Group();
  canteenRear.name = 'landmark:high2-canteen-rear';
  canteenRear.position.set(cMidX + cnx * 0.12, 0, cMidZ + cnz * 0.12);
  canteenRear.rotation.y = cRotY;

  const cGridTex = makeGridCladdingTex('#7c8186', '#585d63', [14, 4]);
  const cWallMat = new T.MeshStandardMaterial({ map: cGridTex, roughness: 0.78 });
  const cTrimMat = new T.MeshStandardMaterial({ color: 0xe3e1da, roughness: 0.72 });
  const cRoofMat = new T.MeshStandardMaterial({ color: 0x454a52, roughness: 0.68, metalness: 0.16 });
  const cWinMat = new T.MeshStandardMaterial({ map: makeWindowTex(2, '#697a8a', '#93a6b6'), roughness: 0.22, metalness: 0.32 });

  const cH = 10.6; // 3-story canteen height (8.16 .. 18.76)
  const cSkin = new T.Mesh(new T.BoxGeometry(cLen * 0.94, cH, 0.14), cWallMat);
  cSkin.position.set(0, 8.16 + cH * 0.5, 0);
  cSkin.receiveShadow = true;
  canteenRear.add(cSkin);

  // Crisp white horizontal fascia band + dark-grey pitched eaves overhang (Photo 4 left-midground!)
  const cFascia = new T.Mesh(new T.BoxGeometry(cLen * 0.96, 0.52, 0.38), cTrimMat);
  cFascia.position.set(0, 8.16 + cH - 0.15, 0.14);
  canteenRear.add(cFascia);
  const cEave = new T.Mesh(new T.BoxGeometry(cLen * 0.98, 0.72, 1.35), cRoofMat);
  cEave.position.set(0, 8.16 + cH + 0.42, 0.42);
  cEave.rotation.x = 0.24;
  cEave.castShadow = true;
  canteenRear.add(cEave);

  // Vertical recessed white-framed stairwell/hallway tall window bays matching Photo 4
  for (const bx of [-16, -9, -1, 7, 15]) {
    const frame = new T.Mesh(new T.BoxGeometry(2.65, cH - 1.6, 0.24), cTrimMat);
    frame.position.set(bx, 8.16 + cH * 0.5 - 0.2, 0.06);
    canteenRear.add(frame);
    for (const fl of [0, 1, 2]) {
      const wPane = new T.Mesh(new T.PlaneGeometry(1.95, 2.35), cWinMat);
      wPane.position.set(bx, 8.16 + 2.0 + fl * 3.15, 0.19);
      canteenRear.add(wPane);
    }
  }
  root.add(canteenRear);

  // 3. HIGH-2 5F BUILDING REAR FACADE (solid[9] edge 5: (156.71,113.64) -> (194.84,92.24), facing East Lake)
  const dMidX = 175.77, dMidZ = 102.94;
  const ddx = 194.84 - 156.71, ddz = 92.24 - 113.64;
  const dLen = Math.hypot(ddx, ddz); // 43.72 m
  // Outward normal facing East Lake (-Z, -X)
  const dnx = ddz / dLen, dnz = -ddx / dLen;
  const dRotY = Math.atan2(dnx, dnz);

  const dormRear = new T.Group();
  dormRear.name = 'landmark:high2-building-rear-ac';
  dormRear.position.set(dMidX + dnx * 0.14, 0, dMidZ + dnz * 0.14);
  dormRear.rotation.y = dRotY;

  const acBodyMat = new T.MeshStandardMaterial({ color: 0xd9dad6, roughness: 0.62, metalness: 0.18 });
  const acFanMat = new T.MeshStandardMaterial({ color: 0x33383e, roughness: 0.72 });
  const louverShaftMat = new T.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.85 });
  const canopyMat = new T.MeshStandardMaterial({ color: 0x767a7e, roughness: 0.72, metalness: 0.12 });

  // Vertical recessed AC unit columns stacked across 5 floors (distinctive Photo 4 detail!)
  for (const ax of [-15.5, -8.5, -1.5, 5.5, 12.5]) {
    const shaft = new T.Mesh(new T.BoxGeometry(1.12, 16.4, 0.12), louverShaftMat);
    shaft.position.set(ax, 8.16 + 8.5, 0.01);
    dormRear.add(shaft);
    for (let fl = 0; fl < 5; fl++) {
      const ay = 8.16 + 1.9 + fl * 3.35;
      const ac = new T.Mesh(new T.BoxGeometry(0.84, 0.56, 0.34), acBodyMat);
      ac.position.set(ax, ay, 0.16);
      ac.castShadow = true;
      dormRear.add(ac);
      const fan = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.04, 12), acFanMat);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(ax - 0.14, ay, 0.33);
      dormRear.add(fan);
    }
  }

  // Right-side cantilevered grey panel canopy / architectural baffle seen on far right of Photo 4
  const baffle = new T.Mesh(new T.BoxGeometry(6.4, 7.6, 0.42), canopyMat);
  baffle.position.set(dLen * 0.45, 8.16 + 7.2, 1.35);
  baffle.castShadow = true;
  dormRear.add(baffle);
  const bafflePost = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 3.6, 10), stonePostMat);
  bafflePost.position.set(dLen * 0.45, 8.16 + 1.8, 1.35);
  dormRear.add(bafflePost);

  root.add(dormRear);

  scene.add(root);
  return root;
}

export function detailsBlocked(x, z, y = 7.0) {
  for (const [x0, x1, z0, z1, y0, y1] of ROAD_BOXES) {
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= y0 - 0.5 && y <= y1) return true;
  }
  return false;
}

export function buildCampusPhotoDetails(scene) {
  ROAD_BOXES.length = 0;
  const g1 = buildHigh1OfficeFacades(scene);
  const g2 = buildGateRetainingRoad(scene);
  const g3 = buildLakesideAndHigh2Rear(scene);
  return [g1, g2, g3];
}
