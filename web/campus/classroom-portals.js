import * as T from './three.module.min.js';

// Campus-wide classroom doorway glowing portal rings (光圈交互系统).
// Renders ALL classroom doorway halos across 高一/高二/高三 (7 wings x 5 floors) in just 2 GPU draw calls
// via InstancedMesh + lightweight GPU breathing pulse shader, culled to nearby portals on the current floor.

const WING_NAMES = {
  'senior-north': '高三北楼',
  'senior-south': '高三南楼',
  'senior-corner': '高三北楼',
  'second-north': '高二北楼',
  'second-south': '高二南楼',
  'first-north-a': '高一北一楼',
  'first-north-b': '高一北二楼',
  'first-south': '高一南楼',
};

const RING_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const RING_FRAG = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float pulse = 0.5 + 0.5 * sin(uTime * 2.8);
    // Crisp warm-gold outer ring + soft inner halo ripple
    float outer = smoothstep(0.98, 0.86, r) * smoothstep(0.64, 0.78, r);
    float innerWave = smoothstep(0.62, 0.52, abs(r - (0.35 + 0.30 * fract(uTime * 0.42)))) * 0.35;
    float core = smoothstep(0.75, 0.0, r) * (0.14 + 0.08 * pulse);
    float alpha = clamp(outer * (0.76 + 0.22 * pulse) + innerWave + core, 0.0, 0.95);
    vec3 col = mix(vec3(0.84, 0.72, 0.48), vec3(1.0, 0.93, 0.72), outer);
    gl_FragColor = vec4(col, alpha);
  }
`;

const BEAM_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAG = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float fadeY = pow(1.0 - vUv.y, 1.85);
    float pulse = 0.78 + 0.22 * sin(uTime * 2.8 + vUv.y * 4.0);
    float alpha = fadeY * 0.28 * pulse;
    if (alpha < 0.01) discard;
    vec3 col = mix(vec3(0.88, 0.76, 0.50), vec3(1.0, 0.95, 0.80), 1.0 - vUv.y);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function buildClassroomPortals(scene, nav, accessPortals = [], classroomMode = 'portal') {
  const raw = [];
  const H = nav.H;

  // 1. Collect all classroom doors built by access.js across 高二 / 高一 / 高三北楼弯道
  for (const p of accessPortals) {
    raw.push({
      x: p.x,
      y: p.y,
      z: p.z,
      wing: p.key || 'second-north',
      floor: p.floor || 1,
    });
  }

  // 2. Add 高三北楼 corridor classroom doors (floors 1–5 along X ≈ 104.75, Z ∈ [200..235])
  const northZs = [201.4, 209.6, 218.2, 226.8, 234.2];
  for (let k = 0; k < 5; k++) {
    const fy = H + (k ? 3.5 * k : 0.16);
    for (const z of northZs) {
      raw.push({ x: 104.65, y: fy, z, wing: 'senior-north', floor: k + 1 });
    }
  }

  // 3. Add 高三南楼 corridor classroom doors (floors 1–5 along nav.galleryFrame, u ≈ 3.82, v ∈ [8..54])
  const f = nav.galleryFrame;
  if (f) {
    const southVs = [8.5, 17.5, 26.8, 36.2, 45.8, 54.6];
    for (let k = 0; k < 5; k++) {
      const fy = H + (k ? 3.5 * k : 0.18);
      for (const v of southVs) {
        const x = f.origin[0] + 3.82 * f.u[0] + v * f.v[0];
        const z = f.origin[1] + 3.82 * f.u[1] + v * f.v[1];
        raw.push({ x, y: fy, z, wing: 'senior-south', floor: k + 1 });
      }
    }
  }

  // 4. Add doors for nav.rooms (e.g. north, south, corner) when in portal mode (closed doors!)
  for (const [rk, r] of Object.entries(nav.rooms || {})) {
    if (!r?.doors?.length) continue;
    // In open mode, directly walk-in open rooms don't need a teleport ring blocking their open doorway
    if (classroomMode === 'open' && r.closed && r.closed.some((c) => !c)) continue;
    const vDoor = r.doors[0];
    const x = r.origin[0] + (r.wall - 0.72) * r.left[0] + vDoor * r.forward[0];
    const z = r.origin[1] + (r.wall - 0.72) * r.left[1] + vDoor * r.forward[1];
    raw.push({
      x,
      y: r.height,
      z,
      wing: rk === 'south' ? 'senior-south' : 'senior-north',
      floor: Math.max(1, Math.round((r.height - H) / 3.5) + 1),
      priority: true,
    });
  }

  // 5. Deduplicate nearby portals on the same floor and exclude open walk-in doorways in open mode
  const openRooms =
    classroomMode === 'open'
      ? Object.values(nav.rooms || {}).filter((r) => r?.closed?.some((c) => !c))
      : [];

  function nearOpenRoomDoor(p) {
    for (const r of openRooms) {
      if (Math.abs(p.y - r.height) > 0.6) continue;
      const dx = p.x - r.origin[0], dz = p.z - r.origin[1];
      const u = dx * r.left[0] + dz * r.left[1];
      const v = dx * r.forward[0] + dz * r.forward[1];
      if (u > r.wall - 2.2 && u < r.width + 0.5 && v > -1.0 && v < r.depth + 1.0) return true;
    }
    return false;
  }

  const portals = [];
  const wingCounters = new Map();
  // Sort priority doors first so authored room doorways keep exact placement
  raw.sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0));

  for (const p of raw) {
    if (nearOpenRoomDoor(p)) continue;
    if (portals.some((q) => Math.abs(q.y - p.y) < 0.8 && Math.hypot(q.x - p.x, q.z - p.z) < 4.6)) continue;
    const ck = `${p.wing}:${p.floor}`;
    const num = (wingCounters.get(ck) || 0) + 1;
    wingCounters.set(ck, num);
    const wingLabel = WING_NAMES[p.wing] || '教学楼';
    const gradePrefix = wingLabel.slice(0, 2);
    const roomNo = p.floor * 100 + num;
    portals.push({
      id: `${p.wing}-${roomNo}`,
      x: p.x,
      y: p.y,
      z: p.z,
      floor: p.floor,
      wingLabel,
      roomTitle: `${gradePrefix}(${roomNo})班`,
      displayName: `${wingLabel} · ${gradePrefix}(${roomNo})班`,
    });
  }

  // Build 2 shared InstancedMeshes (floor glowing ring + rising translucent light curtain)
  const cap = Math.max(1, portals.length);
  const timeUniform = { value: 0 };

  const discGeo = new T.PlaneGeometry(1.18, 1.18);
  discGeo.rotateX(-Math.PI / 2);
  const discMat = new T.ShaderMaterial({
    uniforms: { uTime: timeUniform },
    vertexShader: RING_VERT,
    fragmentShader: RING_FRAG,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const discs = new T.InstancedMesh(discGeo, discMat, cap);
  discs.name = 'classroom:portal-rings';
  discs.frustumCulled = false;
  discs.renderOrder = 4;
  discs.userData.noProbe = true;
  discs.count = 0;

  const beamGeo = new T.CylinderGeometry(0.46, 0.48, 0.46, 20, 1, true);
  beamGeo.translate(0, 0.23, 0);
  const beamMat = new T.ShaderMaterial({
    uniforms: { uTime: timeUniform },
    vertexShader: BEAM_VERT,
    fragmentShader: BEAM_FRAG,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const beams = new T.InstancedMesh(beamGeo, beamMat, cap);
  beams.name = 'classroom:portal-beams';
  beams.frustumCulled = false;
  beams.renderOrder = 4;
  beams.userData.noProbe = true;
  beams.count = 0;

  scene.add(discs, beams);

  const dummy = new T.Object3D();
  let lastKey = '';

  function update(pos, now, hidden) {
    timeUniform.value = now * 0.001;
    if (hidden) {
      discs.visible = beams.visible = false;
      return false;
    }
    discs.visible = beams.visible = true;
    const k = `${Math.round(pos.x * 0.25)},${Math.round(pos.y * 0.5)},${Math.round(pos.z * 0.25)}`;
    if (k !== lastKey) {
      lastKey = k;
      let n = 0;
      for (const p of portals) {
        if (Math.abs(p.y - pos.y) > 4.2) continue;
        if (Math.hypot(p.x - pos.x, p.z - pos.z) > 44) continue;
        dummy.position.set(p.x, p.y + 0.028, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        discs.setMatrixAt(n, dummy.matrix);
        beams.setMatrixAt(n, dummy.matrix);
        n++;
      }
      discs.count = beams.count = n;
      discs.instanceMatrix.needsUpdate = true;
      beams.instanceMatrix.needsUpdate = true;
    }
    return discs.count > 0;
  }

  function near(pos) {
    let best = null, bestD = 2.15;
    for (const p of portals) {
      if (Math.abs(p.y - pos.y) > 0.72) continue;
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  return { portals, update, near };
}
