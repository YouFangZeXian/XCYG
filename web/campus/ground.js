import { locate } from './classroom.js?v=1222';
// Inputs come from the same slab/ramp/flight generator as the model.
// Do not use render triangles: ceilings, planter caps and upper decks overlap on plan.
export function walking(nav,inside){
 const grid=new Map(),key=(x,z)=>Math.floor(x/8)*1000+Math.floor(z/8);
 for(const [kind,p] of nav.levels){
  const xx=p.map(a=>a[0]),zz=p.map(a=>a[1]);
  const [x,z,h]=p[0],[a,b,c]=p[1],[u,v,w]=p.at(-1),det=(a-x)*(v-z)-(b-z)*(u-x);
  const dx=det?((c-h)*(v-z)-(w-h)*(b-z))/det:0,dz=det?((a-x)*(w-h)-(u-x)*(c-h))/det:0;
  const plane={kind,p,x,z,h,dx,dz};
  for(let i=Math.floor(Math.min(...xx)/8);i<=Math.floor(Math.max(...xx)/8);i++)for(let j=Math.floor(Math.min(...zz)/8);j<=Math.floor(Math.max(...zz)/8);j++){
   const k=i*1000+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(plane);
  }
 }
 // Index horizontal blockers separately from walkable storeys.
 const blocks=new Map();
 function index(type,points,pad=0){
  const xx=points.map(p=>p[0]),zz=points.map(p=>p[1]);
  for(let i=Math.floor((Math.min(...xx)-pad)/8);i<=Math.floor((Math.max(...xx)+pad)/8);i++)
   for(let j=Math.floor((Math.min(...zz)-pad)/8);j<=Math.floor((Math.max(...zz)+pad)/8);j++){
    const k=i*1000+j;if(!blocks.has(k))blocks.set(k,{solid:[],trees:[],water:[],land:[]});
    blocks.get(k)[type].push(type==='trees'?points[0]:points);
   }
 }
 for(const type of ['solid','water','land'])for(const p of nav[type])index(type,p);
 for(const p of nav.trees)index('trees',[p],.7);
 const rooms=Object.values(nav.rooms || {});
 // The same lintel can be crossed at several half-storeys. Include the
 // box head's swept radius, so changing pose is safe even near the edge.
 function beamAt(x,z,feet){
  return nav.lowBeams?.find(({bounds:[a,b,c,d],floor})=>Math.abs(feet-floor)<.34 &&
   x>a-.31&&x<c+.31&&z>b-.31&&z<d+.31);
 }
 function valid(x,z,feet=nav.H,squat=0){
  for(const {a,b,low,top} of nav.railEdges||[]){
   if(feet<low-.35||feet>top+.35)continue;
   const dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1];
   const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
   if(Math.abs(feet-low-t*(top-low))<.38&&(u-t*dx)**2+(v-t*dz)**2<.0784)return false;
  }
  const beam=beamAt(x,z,feet);
  if(beam && 1.75-.39*Math.min(squat,1)>beam.clearance)return false;
  if(feet<nav.H+.45 && nav.gradeBlocks?.some(p=>inside(x,z,p)))return false;
  if(nav.floorBlocks?.some(([y,p])=>Math.abs(y-feet)<.44&&inside(x,z,p)))return false;
  const hit=locate(rooms,x,z);
  if(hit && (hit.u>hit.room.wall-.21 || Math.abs(feet-hit.room.height)<.36)){
   const {room,u,v}=hit;
   // The old mass still blocks floors 1 and 3–5. Only the 2F doorway cuts into it.
   if(Math.abs(feet-room.height)>.36)return false;
   return !room.obstacles.some(([a,b,c,d])=>u>a && u<c && v>b && v<d);
  }
  if(!inside(x,z,nav.boundary))return false;
  const cell=blocks.get(key(x,z));if(!cell)return true;
  const contains=p=>inside(x,z,p);
  // A carved passage exempts only its own original facade, never the new
  // wall returns, railings, room partitions or any other overlapping solid.
  return !cell.solid.some(p=>contains(p)&&!nav.openings?.get(p)?.some(contains))&&!cell.trees.some(([a,b])=>(x-a)**2+(z-b)**2<.49)
   &&(!cell.water.some(contains)||cell.land.some(contains));
 }
 function altitude(x,z,prev=Infinity){
  let top=-Infinity,flight=-Infinity;
  // Only enter a stacked surface from the same storey. A fresh map pin lands at grade, not on floor 5.
  const reference=Number.isFinite(prev)?prev:nav.H+.16;
  for(const s of grid.get(key(x,z))||[]){
   if(!inside(x,z,s.p))continue;
   const y=s.h+(x-s.x)*s.dx+(z-s.z)*s.dz;
   if(s.kind==='dais'&&Math.abs(y-reference)<.46)return y;
   if(s.kind==='tier'){
    if(Math.abs(y-reference)<.46 && Math.abs(y-reference)<Math.abs(flight-reference))flight=y;
    continue;
   }
   if(s.kind==='deck'&&y>prev+.46)continue;
   top=Math.max(top,y);
  }
  // Only use the terrain when no explicit surface exists. The slopes are below the upper campus.
  if(Number.isFinite(flight))return flight;
  if(Number.isFinite(top))return top;
  if(z>=363)return .57;
  if(z>267)return Math.max(.52,nav.H-(z-267)*(nav.H-.52)/96);
  return nav.H+.095;
 }
 return {altitude,valid,beamAt};
}

// Fine storey-indexed 2D raster collider for corridor blue/pale storage bins and corridor railings.
// Prevents walking through corridor bins (including rotated South-building bins) and keeps full body
// clearance from upper-floor corridor railings so characters never clip through rails.
export function corridorObstacles(meshes, nav, altitude) {
 const CELL = 0.12;
 const floorOf = (y) => Math.max(0, Math.min(5, Math.floor((y - nav.H + 0.45) / 3.5)));
 const cellKey = (fl, gx, gz) => fl * 1e9 + (gx + 50000) * 10000 + (gz + 50000);
 const binCells = new Set();
 const railCells = new Set();

 function markFootprint(mesh, targetSet, yMinRel, yMaxRel, padCells) {
  const pos = mesh?.geometry?.attributes?.position;
  const idx = mesh?.geometry?.index?.array;
  if (!pos || !idx) return;
  for (let i = 0; i < idx.length; i += 3) {
   const i0 = idx[i], i1 = idx[i + 1], i2 = idx[i + 2];
   const y0 = pos.getY(i0), y1 = pos.getY(i1), y2 = pos.getY(i2);
   const yMin = Math.min(y0, y1, y2), yMax = Math.max(y0, y1, y2);
   const fl = floorOf(yMin + 0.08);
   const floorY = nav.H + fl * 3.5;
   if (yMax < floorY + yMinRel || yMin > floorY + yMaxRel) continue;
   const x0 = pos.getX(i0), z0 = pos.getZ(i0);
   const x1 = pos.getX(i1), z1 = pos.getZ(i1);
   const x2 = pos.getX(i2), z2 = pos.getZ(i2);
   const minGx = Math.floor(Math.min(x0, x1, x2) / CELL) - padCells;
   const maxGx = Math.floor(Math.max(x0, x1, x2) / CELL) + padCells;
   const minGz = Math.floor(Math.min(z0, z1, z2) / CELL) - padCells;
   const maxGz = Math.floor(Math.max(z0, z1, z2) / CELL) + padCells;
   // Guard against huge spanning triangles
   if (maxGx - minGx > 24 || maxGz - minGz > 24) continue;
   for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gz = minGz; gz <= maxGz; gz++) {
     targetSet.add(cellKey(fl, gx, gz));
    }
   }
  }
 }

 for (const m of meshes) {
  if (!m || m.isInstancedMesh) continue;
  const name = m.name || '';
  const matName = m.material?.name || '';
  if (/corridor-bin-(blue|pale|lid)/.test(name) || /corridor-bin-(blue|pale|lid)/.test(matName)) {
   markFootprint(m, binCells, -0.05, 1.55, 2); // ~0.24m player body radius
  } else if (name === 'local:metal-rail' || matName === 'metal-rail') {
   markFootprint(m, railCells, 0.12, 1.18, 2); // ~0.24m clearance from metal corridor railings
  }
 }

 const RING = [
  [0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28],
  [0.20, 0.20], [-0.20, 0.20], [0.20, -0.20], [-0.20, -0.20],
 ];

 function hitBin(x, z, y) {
  const fl = floorOf(y);
  return binCells.has(cellKey(fl, Math.floor(x / CELL), Math.floor(z / CELL)));
 }

 function hitRail(x, z, y, onStair) {
  if (onStair) return false;
  if (y > nav.H + 1.4) {
   const fl = floorOf(y);
   if (railCells.has(cellKey(fl, Math.floor(x / CELL), Math.floor(z / CELL)))) return true;
   // Keep body radius inside upper-floor open corridor ledges so characters never clip through edge rails.
   for (let i = 0; i < RING.length; i++) {
    const ny = altitude(x + RING[i][0], z + RING[i][1], y);
    if (y - ny > 0.68) return true;
   }
  }
  return false;
 }

 // Allow moving freely unless entering a blocked cell from a clear cell (never traps a player who spawned close).
 return function blocked(x, z, at, onStair) {
  const y = at.y;
  if (hitBin(x, z, y) && !hitBin(at.x, at.z, y)) return true;
  if (hitRail(x, z, y, onStair) && !hitRail(at.x, at.z, y, onStair)) return true;
  return false;
 };
}
