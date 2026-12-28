import { Vector3, Matrix4, Sphere, Frustum } from '../three.module.min.js';
import { student, loadStudent, cast, outfit, normalizeTone, unpackLook } from './rig.js?v=1225sky';
import { gameClock, watchGameClock } from '../world-time.js?v=1224g';
import { desks } from '../classroom-props.js?v=platform2';
import { rng } from '../daylight.js?v=1224';
import { flights, gait } from './steps.js';

// Schedule-driven local campus classmates following the Summer Daily Schedule (夏季作息时间表).
// Local NPCs are never sent to the multiplayer presence API.
// During class periods, students sit cleanly on student stools facing the front board (podium is always empty).
// During breakfast/lunch/dinner, students gather at the canteens; during 09:20-09:45, morning exercise on the track;
// during 22:10-22:25, jogging back to dorms; during 22:30-05:00 lights-out, campus is quiet.

const activity=({slot})=>slot.id==='read-1'||slot.id==='pm-pledge'?'reading':slot.zone;
const HEADS = ['Parcel', 'Parcel', 'Parcel', 'Mail', 'Mail', 'Ocean', 'Zinc', 'Paint'];
const COATS = ['Polo', 'Polo', 'Open', 'Closed']; // Summer timetable -> mostly short-sleeve & light jacket
const PANTS = ['Long', 'Long', 'Crop'];

function makeBaseUniform(seed) {
  const r = rng(seed * 9973 + 17);
  const pick = a => a[Math.floor(r() * a.length)];
  return {
    who: r() < 0.52 ? 'A' : 'B',
    head: pick(HEADS),
    tone: r() < 0.65 ? 'Lime' : 'Gold',
    coat: pick(COATS),
    pants: pick(PANTS),
  };
}

// Compute exact classroom student seat specs (NEVER on the dais/lectern!).
function buildClassroomSeats(room, roomKey) {
  const list = desks(room); // [u, v, aisleSide]
  const heading = Math.atan2(room.forward[0], -room.forward[1]);
  const r = rng(roomKey === 'north' ? 202601 : 202602);
  // Pick a subset from the current layout; never use the exported desk count.
  // spread evenly across all rows & groups so the classroom feels full from every angle.
  const out = [];
  const stride = roomKey === 'north' ? 2.8 : 2.45;
  let acc = 0.4;
  for (let i = 0; i < list.length; i++) {
    acc += 1;
    if (acc < stride) continue;
    acc -= stride;
    const [u, v] = list[i];
    const sx = u + (r() - 0.5) * 0.04;
    const sv = v - 0.465; // centered directly on the student stool behind each desk
    const x = room.origin[0] + room.left[0] * sx + room.forward[0] * sv;
    const z = room.origin[1] + room.left[1] * sx + room.forward[1] * sv;
    const uniform = makeBaseUniform((roomKey === 'north' ? 100 : 300) + i);
    out.push({
      kind: 'sit',
      roomKey,
      uniform,
      x,
      y: room.height,
      z,
      heading: heading + (r() - 0.5) * 0.06,
      variant: i % 4, // 0=listen, 1=write, 2=read/glance, 3=attentive
      priority: i % 5, // lower priority seats also stay during break/canteen/nap
    });
  }
  for(const {u,v,sideways} of room.extraSeats||[]){
    const [x,z]=room.origin.map((a,k)=>a+u*room.left[k]+v*room.forward[k]);
    const f=sideways?room.left:room.forward;
    out.push({kind:'sit',roomKey,x,z,y:room.height,heading:Math.atan2(f[0],-f[1]),
      uniform:makeBaseUniform(900+out.length),variant:0,priority:3});
  }
  return out;
}

// Verified outdoor campus zones (sampled from nav.json walkable walkways & plazas)
const CANTEEN_SPOTS = {
  // 高三食堂 main walkway & entrance plaza
  senior: [
    [24.84, 116.99, 0.5], [27.28, 115.62, -0.8], [23.50, 114.61, 2.2],
    [25.94, 113.24, -1.5], [22.17, 112.23, 0.7], [24.61, 110.86, 2.8],
    [20.83, 109.85, -0.4], [23.28, 108.48, 1.9], [19.50, 107.48, -2.1],
    [21.94, 106.11, 0.6], [18.17, 105.10, 2.4], [20.61, 103.73, -1.2],
    [16.83, 102.72, 0.3], [19.27, 101.35, -2.5],
  ],
  // 高二食堂 walkway & entrance plaza
  second: [
    [239.80, 135.05, 0.5], [242.24, 133.68, -0.9], [238.43, 132.61, 2.1],
    [240.87, 131.24, -1.6], [237.06, 130.17, 0.8], [235.69, 127.73, 2.6],
    [234.32, 125.28, -0.6], [232.95, 122.84, 1.4],
  ],
  // 高一食堂 walkway & entrance plaza
  first: [
    [-228.77, -203.10, 0.5], [-226.33, -204.47, -1.1], [-230.24, -205.73, 2.2],
    [-227.80, -207.10, -0.4], [-231.72, -208.35, 1.3], [-233.19, -210.98, 2.7],
    [-234.67, -213.61, -1.8], [-236.14, -216.24, 0.7],
  ],
};

// Short verified walking loops right along the canteen walkways
const CANTEEN_WALKS = [
  { a: [27.28, 115.62], b: [19.27, 101.35], run: false },
  { a: [16.83, 102.72], b: [24.84, 116.99], run: false },
  { a: [22.17, 112.23], b: [18.17, 105.10], run: false },
  { a: [242.24, 133.68], b: [234.02, 119.03], run: false },
  { a: [-226.33, -204.47], b: [-235.18, -220.24], run: false },
];

// Corridor & courtyard break spots
const BREAK_CORRIDOR = [
  // 北楼二层长廊 (chatting pairs outside classrooms)
  [103.15, 11.66, 226.20, -0.35],
  [102.75, 11.66, 225.20, 2.75],
  [102.72, 11.66, 212.60, 2.65],
  [103.18, 11.66, 213.65, -0.45],
  [103.15, 11.66, 232.90, -1.90],
  [102.60, 11.66, 218.20, 0.15],
  // 南楼二层走廊 (along gallery spots)
  [14.80, 11.66, 218.60, 1.15],
  [15.40, 11.66, 219.65, -1.95],
  [21.60, 11.66, 230.60, -0.60],
  [30.20, 11.66, 243.10, 2.40],
];

const BREAK_COURTYARD = [
  // 高三庭院
  [59.00, 209.00, -1.5], [58.00, 210.73, 2.1], [56.00, 210.73, 0.9],
  [55.00, 209.00, 1.5], [56.00, 207.27, -0.8], [60.38, 209.91, -2.4],
  // 图书馆前步道
  [128.60, 115.00, 2.8], [127.10, 115.87, -0.5], [129.77, 116.25, -2.1],
  // 高三北楼出口
  [97.10, 239.40, 1.4], [95.60, 240.27, -1.6],
];

const COMMUTE_WALKS = [
  { a: [9.08, 116.82], b: [5.91, 118.07], run: false },
  { a: [10.25, 118.07], b: [7.58, 115.95], run: false },
  { a: [-62.50, 174.48], b: [-65.67, 175.73], run: false },
  { a: [97.10, 239.40], b: [93.93, 240.65], run: false },
  { a: [60.38, 209.91], b: [54.53, 211.47], run: false },
];

const DISMISSAL_RUNS = [
  // 22:10 放学跑步回寝 — authentic jogging paths around courtyard, north exit, and dorms
  { a: [97.10, 239.40], b: [93.93, 240.65], run: true },
  { a: [98.27, 240.65], b: [95.60, 238.53], run: true },
  { a: [60.38, 209.91], b: [54.53, 211.47], run: true },
  { a: [59.00, 209.00], b: [55.00, 209.00], run: true },
  { a: [10.25, 118.07], b: [5.91, 118.07], run: true },
  { a: [9.08, 116.82], b: [5.67, 116.17], run: true },
  { a: [-61.33, 175.73], b: [-65.67, 175.73], run: true },
  { a: [-62.50, 174.48], b: [-65.91, 173.83], run: true },
];

const DORM_ENTRANCE_SPOTS = [
  [9.08, 116.82, 0.8], [7.58, 117.69, -2.3], [10.25, 118.07, 1.9], [5.91, 118.07, -0.9],
  [-62.50, 174.48, 2.2], [-64.00, 175.35, -1.1], [-61.33, 175.73, 0.4], [-65.67, 175.73, -2.6],
];

// Build neat morning exercise formation (课间操) on 大操场 & 小操场
function buildExerciseSpecs(valid, H) {
  const out = [];
  let idx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const x = 18.5 + col * 2.5;
      const z = -94.0 - row * 2.6;
      if (valid && !valid(x, z, H)) continue;
      out.push({
        kind: 'exercise',
        uniform: makeBaseUniform(700 + idx),
        x, y: H, z,
        heading: 0,
        offset: (idx % 3) * 0.06,
      });
      idx++;
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const x = -148.5 + col * 2.4;
      const z = -250.0 - row * 2.5;
      if (valid && !valid(x, z, H)) continue;
      out.push({
        kind: 'exercise',
        uniform: makeBaseUniform(800 + idx),
        x, y: H, z,
        heading: 0,
        offset: (idx % 3) * 0.06,
      });
      idx++;
    }
  }
  return out;
}

export function school(scene, player, nav, altitude, valid, view, invalidate, maxNpc = 60) {
  // Backward-compatible 6-arg call signature if valid is omitted
  if (typeof valid !== 'function') {
    invalidate = view;
    view = valid;
    valid = null;
  }
  const treads = flights(nav);
  const sources = new Map();
  const pool = { A: [], B: [] };
  const active = [];
  let lead, controller, style, npcTone = null, previousTime = 0, previousAction = '';
  let currentZone = null, npcCoat='Open', npcPants='Long';

  const northSeats = buildClassroomSeats(nav.rooms.north, 'north');
  const southSeats = buildClassroomSeats(nav.rooms.south, 'south');
  const cornerSeats = nav.rooms.corner ? buildClassroomSeats(nav.rooms.corner,'corner') : [];
  const exerciseSpecs = buildExerciseSpecs(valid, nav.H);

  function resolveNpcFit(baseUniform) {
    const tone = npcTone || baseUniform.tone;
    return outfit({ ...baseUniform, tone, coat: npcCoat, pants: npcPants });
  }

  function addGroundStand(list, coords, seedBase) {
    coords.forEach(([x, z, heading], i) => {
      if (valid && !valid(x, z, nav.H)) return;
      list.push({
        kind: 'stand',
        uniform: makeBaseUniform(seedBase + i),
        x, y: nav.H, z,
        heading,
      });
    });
  }

  function addGroundWalks(list, walks, seedBase) {
    walks.forEach((w, i) => {
      if (valid && (!valid(w.a[0], w.a[1], nav.H) || !valid(w.b[0], w.b[1], nav.H))) return;
      list.push({
        kind: 'walk',
        uniform: makeBaseUniform(seedBase + i),
        a: w.a, b: w.b,
        y: nav.H,
        run: !!w.run,
        phase: (i * 0.31) % 1,
        speed: w.run ? 2.55 : 1.18,
      });
    });
  }

  function planForZone(zone) {
    const specs = [];
    if (zone === 'sleep') return specs;

    if (zone === 'reading') {
      for(const seat of [...northSeats,...southSeats,...cornerSeats]){
        const f=[Math.sin(seat.heading),-Math.cos(seat.heading)];
        specs.push({...seat,kind:'reading',x:seat.x+.212*f[0],z:seat.z+.212*f[1]});
      }
    } else if (zone === 'class') {
      // Class time: full classrooms sitting on chairs facing front board (podium empty!).
      specs.push(...northSeats, ...southSeats, ...cornerSeats);
    } else if (zone === 'canteen') {
      // Meal time (早饭 / 午饭 / 晚饭): students gather heavily at canteens + a few diligent students in class
      addGroundStand(specs, CANTEEN_SPOTS.senior, 1000);
      addGroundStand(specs, CANTEEN_SPOTS.second, 1100);
      addGroundStand(specs, CANTEEN_SPOTS.first, 1200);
      addGroundWalks(specs, CANTEEN_WALKS, 1300);
      specs.push(...northSeats.filter(s => s.priority === 0).slice(0, 3));
      specs.push(...southSeats.filter(s => s.priority === 0).slice(0, 2));
    } else if (zone === 'exercise') {
      // 课间操 (09:20-09:45): neat exercise formations on 大操场 & 小操场
      specs.push(...exerciseSpecs);
    } else if (zone === 'break') {
      // 课间休息: half stay seated in classrooms, half chat in corridors & courtyards
      specs.push(...northSeats.filter(s => s.priority <= 1).slice(0, 10));
      specs.push(...southSeats.filter(s => s.priority <= 1).slice(0, 8));
      BREAK_CORRIDOR.forEach(([x, y, z, heading], i) => {
        if (valid && !valid(x, z, y)) return;
        specs.push({ kind: 'stand', uniform: makeBaseUniform(2000 + i), x, y, z, heading });
      });
      specs.push(...cornerSeats.filter(s=>s.priority===0));
      for(const r of Object.values(nav.rooms)){
        r.doors.forEach((v,i)=>{
          if(r.closed?.[i])return;
          const point=u=>r.origin.map((x,k)=>x+u*r.left[k]+v*r.forward[k]);
          const a=point(r.wall+.48),b=point(r.wall-1.7);
          specs.push({kind:'walk',a,b,phase:0,speed:.92,y:r.height,uniform:makeBaseUniform(5300+specs.length)});
        });
      }
      addGroundStand(specs, BREAK_COURTYARD, 2100);
    } else if (zone === 'commute') {
      // 起床进班 / 午休结束进班
      specs.push(...northSeats.filter(s => s.priority <= 1).slice(0, 12));
      specs.push(...southSeats.filter(s => s.priority <= 1).slice(0, 10));
      addGroundStand(specs, DORM_ENTRANCE_SPOTS, 2500);
      addGroundWalks(specs, COMMUTE_WALKS, 2600);
      BREAK_CORRIDOR.slice(0, 4).forEach(([x, y, z, heading], i) => {
        if (valid && !valid(x, z, y)) return;
        specs.push({ kind: 'stand', uniform: makeBaseUniform(2700 + i), x, y, z, heading });
      });
    } else if (zone === 'nap') {
      // 午休 (13:10-14:00): quiet campus, a few napping on desks (variant=4) + few near dorms
      for (const s of northSeats.filter(s => s.priority === 0).slice(0, 5)) {
        specs.push({ ...s, variant: 4 });
      }
      for (const s of southSeats.filter(s => s.priority === 0).slice(0, 4)) {
        specs.push({ ...s, variant: 4 });
      }
      addGroundStand(specs, DORM_ENTRANCE_SPOTS.slice(0, 4), 2800);
    } else if (zone === 'dismissal') {
      // 放学跑步回寝 · 洗漱 (22:10-22:25)
      addGroundWalks(specs, DISMISSAL_RUNS, 3000);
      addGroundStand(specs, DORM_ENTRANCE_SPOTS, 3100);
    } else if (zone === 'dorm_quiet') {
      // 寝室看书 (22:25-22:30)
      addGroundStand(specs, DORM_ENTRANCE_SPOTS.slice(0, 4), 3200);
    }
    return specs;
  }

  function borrow(who) {
    const bucket = pool[who];
    if (bucket.length) {
      const item = bucket.pop();
      item.actor.root.visible = true;
      return item;
    }
    const source = sources.get(who);
    if (!source) return null;
    const actor = student(who, source);

    const idle = gait(actor, altitude, treads);
    return { actor, idle };
  }

  function releaseAll() {
    while (active.length) {
      const entry = active.pop();
      if (!entry.actor) continue;
      entry.actor.root.removeFromParent();
      entry.actor.resetClass();
      entry.actor.root.visible = false;
      pool[entry.actor.id].push({actor:entry.actor,idle:entry.idle});
    }
  }

  function rebuildForZone(zone) {
    if (!sources.size) return;
    currentZone = zone;
    releaseAll();
    const specs = planForZone(zone);
    view.dataset.npcPlan=JSON.stringify(specs.reduce((n,s)=>(n[s.kind]=(n[s.kind]||0)+1,n),{}));
    const fallbackWho = sources.has('A') ? 'A' : 'B';
    for (const spec of specs) {
      const who = sources.has(spec.uniform.who) ? spec.uniform.who : fallbackWho;
      const walking = spec.kind === 'walk';
      const [x,z] = walking ? spec.a : [spec.x,spec.z];
      const y = ['sit','reading'].includes(spec.kind) ? spec.y : altitude(x,z,spec.y);
      active.push({spec, who, at:new Vector3(x,y,z), heading:spec.heading, t:spec.phase, dir:1, then:0});
    }
    view.dataset.classmates = String(active.length);
    view.dataset.scheduleZone = zone;
    invalidate();
  }

  function syncSchedule(clockState = gameClock()) {
    const zone = activity(clockState);
    if (zone !== currentZone) rebuildForZone(zone);
  }

  function syncLeadDatasets(s) {
    view.dataset.tone = s.tone;
    view.dataset.npcTone = npcTone || s.tone;
    view.dataset.student = [s.who, s.head, s.coat, s.pants].join('/');
    view.dataset.eye = cast[s.who].eye;
  }

  async function dress(s, chosenNpcTone) {
    if (lead) throw Error('This visit already has a uniform');
    const clean = outfit(s);
    const gl = await loadStudent(clean.who);
    style = clean;
    npcTone = normalizeTone(chosenNpcTone, clean.tone);
    npcCoat=clean.coat;npcPants=clean.pants;
    lead = student(style.who, gl);
    player.add(lead.root);
    controller = gait(lead, altitude, treads);
    lead.dress(style);
    syncLeadDatasets(style);
    invalidate();
    // Rig sources serve real peers too; never use an NPC as their template.
    sources.set(clean.who, gl);
    watchGameClock(syncSchedule);
    if (maxNpc > 8) {
      const other = clean.who === 'A' ? 'B' : 'A';
      loadStudent(other).then(source => {
        sources.set(other, source);
        rebuildForZone(activity(gameClock()));
      }).catch(() => console.warn('Optional classmates unavailable'));
    } else {
      rebuildForZone(activity(gameClock()));
    }
  }

  async function reDress(next) {
    const clean = outfit(next);
    if (!lead) { await dress(clean); return clean; }
    if (clean.who !== style.who) {
      const gl = sources.get(clean.who) || await loadStudent(clean.who);
      sources.set(clean.who, gl);
      lead.dispose();
      lead = student(clean.who, gl);
      player.add(lead.root);
      controller = gait(lead, altitude, treads);
    }
    style = clean;
    lead.dress(style);
    syncLeadDatasets(style);
    invalidate();
    return style;
  }

  async function setNpcTone(nextTone) {
    npcTone = normalizeTone(nextTone, npcTone || style?.tone || 'Lime');
    await Promise.all(['A', 'B'].map(id => sources.has(id) ? Promise.resolve() : loadStudent(id).then(src => sources.set(id, src)).catch(() => null)));
    rebuildForZone(activity(gameClock()));
    view.dataset.npcTone = npcTone;
    invalidate();
    return npcTone;
  }

  function peer(fit) {
    if (!lead) return null;
    const uniform = unpackLook(fit);
    const source = sources.get(uniform.who);
    if (!source) return null;
    const actor = student(uniform.who, source);
    actor.dress(uniform);
    actor.body.rotation.y = Math.PI;
    actor.pose('Idle', 0, 0, true);
    for (const l of actor.legs) l.shadow.visible = false;
    return { body: actor.root, dispose: () => actor.dispose() };
  }

  function move(pos, heading, walking, run, motion, selfiePose) {
    if (!controller) return false;
    const now = performance.now(), dt = Math.min(0.16, Math.max(0.001, (now - previousTime) / 1000));
    previousTime = now;
    if (!walking) { controller.reset(); view.dataset.action = ''; return false; }
    const { action, support, turning, yaw } = controller.update(pos, heading, dt, run, motion);
    if (selfiePose && action === 'Idle') { lead.gesture(selfiePose, now * 0.001); lead.root.updateMatrixWorld(true); }
    view.dataset.action = action;
    view.dataset.feet = JSON.stringify(support.map(v => Math.round(v * 10000) / 10));
    view.dataset.walk = JSON.stringify([pos.x, pos.y, pos.z, heading, yaw]);
    const settle = action === 'Idle' && previousAction !== 'Idle';
    previousAction = action;
    return turning || settle || (selfiePose === 'wave' || selfiePose === 'cheers');
  }

  // Skinned parts don't have reliable individual bounds. Cull the whole student
  // with a padded sphere, but keep route positions advancing outside the view.
  const frustum = new Frustum(), pv = new Matrix4(), bounds = new Sphere();
  function show(cam, hidden) {
    const zone = activity(gameClock());
    if (zone !== currentZone) rebuildForZone(zone);
    let count = 0, needsAnim = false, created = 0;
    const now = performance.now(), sec = now * .001;
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for (const entry of active) {
      const { spec, at } = entry;
      const d = Math.hypot(cam.position.x-at.x,cam.position.y-at.y-1.2,cam.position.z-at.z);
      const seated = spec.kind === 'sit';
      let dt = .016;
      if (!hidden && spec.kind === 'walk' && d < 62) {
        needsAnim = true;
        dt = entry.then ? Math.min(0.12, (now - entry.then) * 0.001) : 0.016;
        entry.then = now;
        const segLen = Math.max(0.5, Math.hypot(spec.b[0] - spec.a[0], spec.b[1] - spec.a[1]));
        entry.t += (dt * spec.speed / segLen) * entry.dir;
        if (entry.t >= 1) { entry.t = 1; entry.dir = -1; }
        else if (entry.t <= 0) { entry.t = 0; entry.dir = 1; }
        const nx = spec.a[0] + (spec.b[0] - spec.a[0]) * entry.t;
        const nz = spec.a[1] + (spec.b[1] - spec.a[1]) * entry.t;
        const ny = altitude(nx, nz, spec.y);
        at.set(nx, ny, nz);
        const tx = entry.dir > 0 ? spec.b[0] - spec.a[0] : spec.a[0] - spec.b[0];
        const tz = entry.dir > 0 ? spec.b[1] - spec.a[1] : spec.a[1] - spec.b[1];
        entry.heading = Math.atan2(tx, -tz);
      }
      bounds.center.copy(at); bounds.center.y += .9;
      bounds.radius = seated ? 1.3 : 1.65;
      if (hidden || count >= maxNpc || d <= (seated ? .45 : .85) || d >= (seated ? (maxNpc <= 8 ? 24 : 42) : (maxNpc <= 8 ? 36 : 72)) || !frustum.intersectsSphere(bounds)) {
        entry.actor?.root.removeFromParent();
        continue;
      }
      if (!entry.actor) {
        // Spread first visits across frames, not a single class-sized allocation.
        if (created >= 3) { needsAnim = true; continue; }
        const item = borrow(entry.who);
        if (!item) continue;
        created++;
        Object.assign(entry,item);
        const {actor,idle} = item;
        actor.dress(resolveNpcFit({...spec.uniform,who:entry.who}));
        if (seated || spec.kind === 'exercise') {
          actor.root.position.copy(at);
          actor.root.rotation.y = Math.PI - spec.heading;
          if (seated) actor.sit(spec.variant,0);
          else actor.exercise(sec,spec.offset);
        } else {
          idle.reset();
          idle.update(at,entry.heading ?? 0,.016,spec.run);
          if (spec.kind === 'reading') actor.reading();
        }
      }
      const {actor,idle} = entry;
      if (!actor.root.parent) scene.add(actor.root);
      count++;

      if (spec.kind === 'sit'||spec.kind==='reading') {
        continue; // Hold the pose until the bell, with no idle wander.
      } else if (spec.kind === 'exercise') {
        if (d < 55) {
          needsAnim = true;
          if (now - entry.then > 45) {
            actor.exercise(sec, spec.offset);
            entry.then = now;
          }
        }
      } else if (spec.kind === 'walk') {
        if (d < 62) idle.update(at,entry.heading,Math.max(.008,dt),spec.run);
      } else {
        if (d < 16 && now - entry.then > 75) {
          idle.update(at, entry.heading, Math.min(0.15, (now - entry.then) * 0.001), false);
          entry.then = now;
        }
      }
    }
    view.dataset.classmates = String(count);
    return needsAnim;
  }

  return {
    dress,
    reDress,
    setNpcTone,
    getNpcTone: () => npcTone || style?.tone || 'Lime',
    move,
    show,
    peer,
    treads,
    reset: () => controller?.reset(),
  };
}
