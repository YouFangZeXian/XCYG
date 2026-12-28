import * as T from './three.module.min.js';

// World Streaming & Visibility Manager:
// 1. Far horizon preservation (skyline, distant building shells, roofs, gate, lake stay resident).
// 2. Indoor / outdoor separation (deep classroom furniture, corridor bins, calligraphy murals only activate
//    when approaching/looking into the teaching wing; zero GPU upload while outside).
// 3. Predictive look-ahead preloading (uses camera facing + movement velocity to warm zones before entry).
// 4. Conservative 2D building-footprint occlusion culling at walking height so hidden backside detail sectors
//    behind tall teaching/dorm blocks are skipped without popping partially-visible architecture.

const INTERIOR_RE = /^local:(room-(steel|rubber|honey|folds|enamel|tubes|lectern|shelf|plaster|terrazzo|dais|frame|skirt|eggshell|ebony|door-wood|door-fold|back|wood-trim|slate|matte|tile)|corridor-bin-|call-|grooves|hall-|exit-|landing-light|wood-door)/;
const ZONE_DETAIL_RE = /^local:(access-|gilt|metal-rail)/;
const FAR_ALWAYS_RE = /^(local:proxy|trim-|gate|local:lake|local:roof-|local:granite-透水|local:asphalt-|local:plaza-street|local:turf-)/;

const ZONES = [
  { id: 'gate', x: 136, z: 325, r: 78 },
  { id: 'senior', x: 68, z: 224, r: 90 },
  { id: 'high2', x: 220, z: 205, r: 85 },
  { id: 'library', x: 128, z: 49, r: 85 },
  { id: 'track', x: 29, z: -89, r: 95 },
  { id: 'high1', x: -165, z: -130, r: 130 },
];

// Build conservative 2D occluder segments from major tall buildings (nav.solid[0..27]).
function buildOccluders(nav) {
  const out = [];
  const polys = (nav?.solid || []).slice(0, 28);
  for (let i = 0; i < polys.length; i++) {
    const poly = polys[i];
    if (!poly || poly.length < 3) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of poly) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    // Skip tiny pavilions or overly thin strips that cannot reliably occlude behind-building sectors.
    if (x1 - x0 < 10 || z1 - z0 < 10) continue;
    out.push({
      id: i,
      poly,
      cx: (x0 + x1) * 0.5,
      cz: (z0 + z1) * 0.5,
      x0, x1, z0, z1,
      r: Math.hypot(x1 - x0, z1 - z0) * 0.5,
    });
  }
  return out;
}

function insidePoly(x, z, poly) {
  let b = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, c] = poly[i], [u, v] = poly[j];
    if ((c > z) !== (v > z) && x < ((u - a) * (z - c)) / (v - c) + a) b = !b;
  }
  return b;
}

// Compute signed angular interval [minA, maxA] around a reference angle refA.
function wrapDelta(a, ref) {
  let d = a - ref;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function polySpan(cx, cz, poly) {
  let sumX = 0, sumZ = 0;
  for (const [x, z] of poly) { sumX += x; sumZ += z; }
  const ref = Math.atan2(sumZ / poly.length - cz, sumX / poly.length - cx);
  let lo = Infinity, hi = -Infinity, minD = Infinity;
  for (const [x, z] of poly) {
    const dx = x - cx, dz = z - cz;
    const d = Math.hypot(dx, dz);
    if (d < minD) minD = d;
    const a = wrapDelta(Math.atan2(dz, dx), ref);
    if (a < lo) lo = a;
    if (a > hi) hi = a;
  }
  return { ref, lo, hi, minD };
}

function boxSpan(cx, cz, bb, ref) {
  let lo = Infinity, hi = -Infinity, minD = Infinity;
  const xs = [bb.min.x, bb.max.x], zs = [bb.min.z, bb.max.z];
  for (const x of xs) {
    for (const z of zs) {
      const dx = x - cx, dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d < minD) minD = d;
      const a = wrapDelta(Math.atan2(dz, dx), ref);
      if (a < lo) lo = a;
      if (a > hi) hi = a;
    }
  }
  return { lo, hi, minD };
}

export function createWorldStreamer(nav, targets, canvas) {
  const occluders = buildOccluders(nav);
  const interiors = [];
  const zoneDetails = [];
  const occludables = [];

  for (const obj of targets) {
    if (!obj?.isMesh || obj.isInstancedMesh || !obj.geometry) continue;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb) continue;
    const cx = (bb.min.x + bb.max.x) * 0.5;
    const cz = (bb.min.z + bb.max.z) * 0.5;
    const radius = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.5;

    if (INTERIOR_RE.test(obj.name)) {
      interiors.push({ obj, bb, cx, cz, radius });
      // Defer GPU upload until the player is near the teaching wing.
      obj.visible = false;
      continue;
    }

    if (ZONE_DETAIL_RE.test(obj.name)) {
      const range = obj.name.startsWith('local:access-') ? 105 : 135;
      zoneDetails.push({ obj, bb, cx, cz, radius, range });
      continue;
    }

    if (FAR_ALWAYS_RE.test(obj.name)) continue;
    // Only consider mid-sized sectors below main roof height for 2D building occlusion.
    if (radius < 82 && bb.max.y < 19.5) {
      occludables.push({ obj, bb, cx, cz, radius });
    }
  }

  const forward = new T.Vector3();
  const prevPos = new T.Vector3(NaN, NaN, NaN);
  const velocity = new T.Vector3();
  const predicted = new T.Vector3();
  let prevTime = 0;
  let lastEvalKey = '';
  let lastZone = '';

  function detectZone(x, z) {
    let best = 'campus', bestD = Infinity;
    for (const zone of ZONES) {
      const d = Math.hypot(x - zone.x, z - zone.z);
      if (d < zone.r && d < bestD) { bestD = d; best = zone.id; }
    }
    return best;
  }

  function update(cam, isMap, now = performance.now()) {
    const p = cam.position;
    if (!Number.isFinite(prevPos.x)) {
      prevPos.copy(p);
      prevTime = now;
    }
    const dt = Math.max(0.016, Math.min(0.5, (now - prevTime) * 0.001));
    if (now - prevTime > 40) {
      velocity.subVectors(p, prevPos).divideScalar(dt);
      if (velocity.lengthSq() > 400) velocity.setLength(20);
      prevPos.copy(p);
      prevTime = now;
    }

    cam.getWorldDirection(forward);
    // Predictive look-ahead point along facing direction + movement velocity.
    predicted.set(
      p.x + forward.x * 26 + velocity.x * 1.4,
      p.y,
      p.z + forward.z * 26 + velocity.z * 1.4,
    );

    const zone = detectZone(p.x, p.z);
    if (zone !== lastZone) {
      lastZone = zone;
      if (canvas) canvas.dataset.zone = zone;
    }

    // Re-evaluate occlusion & interior residency on spatial/orientation bucket change.
    const yawBin = Math.round(Math.atan2(forward.x, forward.z) * 6);
    const evalKey = isMap
      ? 'map'
      : `${Math.round(p.x * 0.25)},${Math.round(p.y * 0.5)},${Math.round(p.z * 0.25)},${yawBin}`;
    if (evalKey === lastEvalKey) return predicted;
    lastEvalKey = evalKey;

    // 1. Indoor/outdoor separation with predictive pre-activation.
    let activeInteriors = 0;
    const nearSeniorPos = !isMap && p.y < 52 && Math.hypot(p.x - 68, p.z - 224) < 92;
    const nearSeniorPred = !isMap && p.y < 52 && Math.hypot(predicted.x - 68, predicted.z - 224) < 92;
    const showSeniorInterior = nearSeniorPos || nearSeniorPred;

    for (const item of interiors) {
      const d = Math.hypot(p.x - item.cx, p.z - item.cz);
      const dp = Math.hypot(predicted.x - item.cx, predicted.z - item.cz);
      const vis = showSeniorInterior && (d < item.radius + 78 || dp < item.radius + 72);
      item.obj.visible = vis;
      if (vis) activeInteriors++;
    }

    // 1b. Zone-scoped corridor/restroom/railing detail streaming (never affects distant building silhouettes).
    let activeZones = 0;
    for (const item of zoneDetails) {
      if (isMap) {
        item.obj.visible = false;
        continue;
      }
      const d = Math.hypot(p.x - item.cx, p.z - item.cz);
      const dp = Math.hypot(predicted.x - item.cx, predicted.z - item.cz);
      const vis = p.y < 68 && (d < item.radius + item.range || dp < item.radius + item.range);
      item.obj.visible = vis;
      if (vis) activeZones++;
    }

    // 2. Conservative 2D building-footprint occlusion culling at walking height.
    let occludedCount = 0;
    const canOcclude = !isMap && p.y < 19.5;
    if (!canOcclude) {
      for (const item of occludables) item.obj.visible = true;
    } else {
      // Active tall occluders near/in front of camera (exclude buildings camera is inside or within 6m).
      const activeOcc = [];
      for (const occ of occluders) {
        if (p.x >= occ.x0 - 6 && p.x <= occ.x1 + 6 && p.z >= occ.z0 - 6 && p.z <= occ.z1 + 6 && insidePoly(p.x, p.z, occ.poly)) {
          continue;
        }
        const dist = Math.hypot(occ.cx - p.x, occ.cz - p.z);
        if (dist > 220 || dist < 6) continue;
        // Skip occluders strictly behind the camera.
        const dirDot = ((occ.cx - p.x) * forward.x + (occ.cz - p.z) * forward.z) / dist;
        if (dirDot < -0.25) continue;
        const span = polySpan(p.x, p.z, occ.poly);
        // Require a meaningful angular span (> 12 deg) so narrow edges never mis-cull.
        if (span.hi - span.lo < 0.21) continue;
        activeOcc.push({ occ, span });
      }

      const margin = 0.06; // ~3.4 deg safety margin on both sides
      for (const item of occludables) {
        let hidden = false;
        const distToItem = Math.hypot(item.cx - p.x, item.cz - p.z);
        // Never occlusion-cull anything close to the player or predicted path.
        if (distToItem > item.radius + 42 && Math.hypot(item.cx - predicted.x, item.cz - predicted.z) > item.radius + 28) {
          for (const { span } of activeOcc) {
            if (span.minD + 8 >= distToItem - item.radius) continue;
            const b = boxSpan(p.x, p.z, item.bb, span.ref);
            if (b.minD > span.minD + 6 && b.lo > span.lo + margin && b.hi < span.hi - margin) {
              hidden = true;
              break;
            }
          }
        }
        item.obj.visible = !hidden;
        if (hidden) occludedCount++;
      }
    }

    if (canvas) {
      canvas.dataset.streamed = `${activeInteriors + activeZones}/${interiors.length + zoneDetails.length}`;
      canvas.dataset.occluded = String(occludedCount);
    }
    return predicted;
  }

  return {
    update,
    getPredicted: () => predicted,
    getZone: () => lastZone || 'campus',
  };
}
