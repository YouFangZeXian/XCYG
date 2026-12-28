import * as T from './three.module.min.js';

// One-time static spatial partitioning of giant campus-wide building meshes.
// Shares the exact same GPU vertex attributes (zero extra vertex VRAM) while giving
// Three.js native frustum culling tight per-sector bounding spheres across ALL quality tiers,
// eliminating both full-campus overdraw in q=1/2/3 and dynamic CPU bufferSubData stalls in q=0.
const SKIP_RE = /^(screen|local:(lake|carmine|backing|room-slider|doors|curtain|gallery-marble|call-wall))/;

export function partitionStatic(scene, meshes, cellSize = 115) {
  const steps = partitionStaticSteps(scene, meshes, cellSize);
  for (;;) {
    const item = steps.next();
    if (item.done) return item.value;
  }
}

export function* partitionStaticSteps(scene, meshes, cellSize = 115) {
  const pickTargets = [];
  const microDetails = [];
  const MICRO_RE = /^local:(room-(steel|rubber|honey|folds|enamel|tubes|lectern)|corridor-bin-latch|grooves)$/;
  for (const obj of meshes) {
    if (MICRO_RE.test(obj.name)) microDetails.push(obj);
    if (
      !obj.isMesh ||
      obj.isInstancedMesh ||
      SKIP_RE.test(obj.name) ||
      obj.material?.transparent
    ) {
      pickTargets.push(obj);
      continue;
    }
    const geo = obj.geometry;
    const idxAttr = geo.index;
    const posAttr = geo.attributes.position;
    if (!idxAttr || !posAttr || idxAttr.count < 54000) {
      pickTargets.push(obj);
      continue;
    }
    const bb = geo.boundingBox;
    if (!bb) geo.computeBoundingBox();
    const spanX = geo.boundingBox.max.x - geo.boundingBox.min.x;
    const spanZ = geo.boundingBox.max.z - geo.boundingBox.min.z;
    if (Math.max(spanX, spanZ) < cellSize * 1.25) {
      pickTargets.push(obj);
      continue;
    }

    // Bucket triangles into static XZ grid sectors.
    const pos = posAttr.array;
    const idx = idxAttr.array;
    // Count once, then fill exactly-sized index buffers in original triangle
    // order. Keep original indices intact for the independent collision grid.
    const buckets = new Map(), sectors = [];
    const ids = new Uint32Array(idx.length / 3);
    for (let i = 0; i < idx.length; i += 3) {
      if ((i & 8191) === 0) yield;
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
      const cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
      const x = Math.floor(cx / cellSize), z = Math.floor(cz / cellSize);
      const key = Math.abs(z) < 32768 && Math.abs(x) < 32768 ? x*65536+z : x+','+z;
      let id = buckets.get(key);
      if (id === undefined) {
        id = sectors.length;
        buckets.set(key,id);
        sectors.push({size:0,cursor:0,indices:null});
      }
      ids[i/3] = id;
      sectors[id].size += 3;
    }
    if (buckets.size <= 1) {
      pickTargets.push(obj);
      continue;
    }

    // Replace the giant un-cullable mesh in the scene with tight static sector sub-meshes sharing vertex buffers.
    const IndexArray = idxAttr.array instanceof Uint16Array ? Uint16Array : Uint32Array;
    for (const sector of sectors) sector.indices = new IndexArray(sector.size);
    for (let i=0; i<idx.length; i+=3) {
      if ((i & 8191) === 0) yield;
      const sector = sectors[ids[i/3]], dest = sector.indices, offset = sector.cursor;
      dest[offset]=idx[i]; dest[offset+1]=idx[i+1]; dest[offset+2]=idx[i+2];
      sector.cursor += 3;
    }
    const group = new T.Group();
    group.name = obj.name + '#sectors';
    for (const {indices:subIdx} of sectors) {
      const subGeo = new T.BufferGeometry();
      for (const [attrName, attr] of Object.entries(geo.attributes)) {
        subGeo.setAttribute(attrName, attr);
      }
      subGeo.setIndex(new T.BufferAttribute(subIdx, 1, false));
      // Compute tight bounding box & sphere for this sector's triangles only.
      let x0 = Infinity, y0 = Infinity, z0 = Infinity;
      let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < subIdx.length; i++) {
        const o = subIdx[i] * 3;
        const x = pos[o], y = pos[o + 1], z = pos[o + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      subGeo.boundingBox = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1));
      subGeo.boundingSphere = subGeo.boundingBox.getBoundingSphere(new T.Sphere());

      const subMesh = new T.Mesh(subGeo, obj.material);
      subMesh.name = obj.name;
      subMesh.castShadow = obj.castShadow;
      subMesh.receiveShadow = obj.receiveShadow;
      subMesh.renderOrder = obj.renderOrder;
      subMesh.userData = obj.userData;
      subMesh.frustumCulled = true;
      if (MICRO_RE.test(obj.name)) microDetails.push(subMesh);
      group.add(subMesh);
      pickTargets.push(subMesh);
    }
    scene.remove(obj);
    scene.add(group);
  }
  let lastNear = null;
  function updateDetail(cam, isMap) {
    const p = cam.position;
    const near = !isMap && p.y < 52 && Math.hypot(p.x - 68, p.z - 224) < 92;
    if (near === lastNear) return;
    lastNear = near;
    for (const m of microDetails) m.visible = near;
  }
  return { pickTargets, updateDetail };
}

// Keep export compatibility for any external caller; static partitioning handles culling natively in Three.js.
export function visibility() {
  return () => {};
}
