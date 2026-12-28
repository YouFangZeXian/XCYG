import {flights} from './students/treads.js';
import {prism} from './cut-shell.js';
import {desks} from './classroom-props.js?v=platform2';

// Room coordinates: +u towards windows, +v towards the blackboard.
function basis(r){
  const at=(u,v)=>r.origin.map((a,i)=>a+u*r.left[i]+v*r.forward[i]);
  const rect=(a,b,c,d)=>[at(a,c),at(b,c),at(b,d),at(a,d)];
  return {at,rect};
}
const iron=0x727d7c, edge=0x424f53, oak=0xd8a356, chalk=0xf4f1e4;
function furniture(box,r,u,v,sideways=false,special=true){
  // The wall seat looks out into the room, parallel to the board.
  const part=(x,z,w,d,y,h,c)=>sideways
    ?box(u+z-d/2,u+z+d/2,v-x-w/2,v-x+w/2,y,h,c)
    :box(u+x-w/2,u+x+w/2,v+z-d/2,v+z+d/2,y,h,c);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      part(.31*s,.16*t,.033,.033,0,.74,iron);
      part(.14*s,-.465+.09*t,.029,.029,0,.405,iron);
    }
    part(.31*s,0,.034,.35,.12,.034,iron);
    part(.33*s,0,.023,.389,.5,.24,iron);
  }
  part(0,0,.68,.39,.487,.022,iron);
  part(0,0,.736,.432,.738,.022,edge);
  part(0,0,.727,.425,.76,.019,oak);
  part(0,-.465,.37,.27,.399,.038,oak);
  if(special){
    part(.13,.03,.21,.26,.779,.042,0x406e79);
    part(.13,.03,.204,.25,.821,.022,chalk);
    part(.13,.03,.21,.26,.843,.004,0x9b5340);

    (r.extraSeats??=[]).push({u:u-(sideways?.465:0),v:v-(sideways?0:.465),sideways});
  }
  r.obstacles.push(sideways?[u-.69,v-.46,u+.32,v+.46]:[u-.45,v-.70,u+.45,v+.31]);
}

// GLB desks and stools are batched by material. Move the whole set, including
// shelf, feet and hooks, and leave unused index slots degenerate for the LOD worker.
export function resizeFurniture(meshes,rooms){
  for(const r of [rooms.north,rooms.south]){
    const D=r.depth,W=2*r.dais[0],mid=r.wall+W/2,layout=desks(r);
    const oldRows=r===rooms.north?8:6,pitch=(D-4.135)/(oldRows-1);
    const columns=[-.367*W-.37,-.367*W+.37,-.128*W-.74,-.128*W,-.128*W+.74,
      .128*W-.74,.128*W,.128*W+.74,.367*W-.37,.367*W+.37];
    const keep=[0,1,2,3,-1,-1,4,5,6,7];
    for(const mesh of meshes){
      const type=mesh.material.name;
      if(!/^room-(steel|honey|shelf|rubber|enamel|lectern|wood-trim|dais|frame|terrazzo)$/.test(type))continue;
      const g=mesh.geometry,p=g.attributes.position,idx=g.index.array;
      const shifts=new Map();
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        const y=(p.getY(a)+p.getY(b)+p.getY(c))/3-r.height;
        if(y<-.0001||y>1.22)continue;
        const x=(p.getX(a)+p.getX(b)+p.getX(c))/3-r.origin[0];
        const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3-r.origin[1];
        const u=x*r.left[0]+z*r.left[1]-mid,v=x*r.forward[0]+z*r.forward[1];
        if(Math.abs(u)>4.80||v<.78||v>D-.15)continue;
        let du=0,dv=0;
        if(v>D-1.81&&Math.abs(u)<2.72&&y>.001&&y<.19&&
          ['room-dais','room-frame','room-terrazzo'].includes(type)){
          idx[i+1]=idx[i+2]=a;continue;
        }else if(v>D-1.65&&v<D-.84&&Math.abs(u)<1.02&&
          (type==='room-lectern'||type==='room-wood-trim')){
          dv=1.237-r.lecternDepth;
        }else if(v<D-2.26&&y<.80&&/^room-(steel|honey|shelf|rubber|enamel)$/.test(type)){
          const row=Math.round((v-1.38)/pitch);
          let col=0;
          for(let k=1;k<10;k++)if(Math.abs(columns[k]-u)<Math.abs(columns[col]-u))col=k;
          const to=keep[col]<0?null:layout[row*8+keep[col]];
          if(!to){idx[i+1]=idx[i+2]=a;continue}
          du=to[0]-mid-columns[col];dv=to[1]-1.58-row*pitch;
        }else continue;
        for(const k of [a,b,c])shifts.set(k,[du,dv]);
      }
      for(const [k,[du,dv]] of shifts){
        p.setX(k,p.getX(k)+du*r.left[0]+dv*r.forward[0]);
        p.setZ(k,p.getZ(k)+du*r.left[1]+dv*r.forward[1]);
      }
      if(shifts.size){g.computeBoundingBox();g.computeBoundingSphere()}
    }
  }
}

function cornerClass(nav,north,draw,cuts){
  const {box,use}=draw,h=nav.rooms.north.height,D=8.89,A=3.82,W=15.55;
  const r=nav.rooms.corner={corner:true,name:'高三北楼 · 宿舍侧二楼教室',
    origin:north.at(-23.67,0),left:[north.dz,-north.dx],forward:[north.dx,north.dz],
    width:W,wall:A,height:h,depth:D,desks:32,dais:[(W-A-.36)/2,1.58,.178],
    doors:[1.015,D-1.015],obstacles:[]};
  const fr=basis(r),m=A+r.dais[0];
  r.spawn=fr.at(A+1.89,.62);r.look=fr.at(m,D-1);
  cuts.push(prism(fr.rect(A-.02,W,0,D),h-.025,h+3.17));
  nav.levels.push(['tier',fr.rect(A-.1,W,0,D).map(p=>[...p,h])]);
  use('corner-class',fr,h);
  box(A,W,0,D,-.12,.115,0x969c98);
  const dx=(W-A)/15,dz=D/11;
  for(let i=0;i<15;i++)for(let j=0;j<11;j++){
    box(A+i*dx,A+(i+1)*dx-.005,j*dz,(j+1)*dz-.005,-.005,.005,
      [0xc9c8c0,0xc4c3ba,0xc6c6bc,0xc5c3bc][(i*13+j*7+i*j)%4]);
  }
  box(A+.09,W-.25,.16,.20,0,.088,edge);
  box(A+.09,W-.25,D-.20,D-.16,0,.088,edge);
  box(A-.123,A-.106,1.59,D-1.59,.02,.083,edge);
  box(A-.126,A-.121,1.64,D-1.64,.32,.906,0x304e48);
  for(const z of [D*.31,D*.69]){
    box(A-.123,A+.12,z-.94,z+.94,2.14,.79,edge);
    for(const off of [-.45,.45])box(A-.13,A+.13,z+off-.425,z+off+.425,2.18,.71,0x64818b);
  }
  box(A,W,0,D,3.15,.12,chalk);
  for(const z of [0,D-.16]){
    box(A,W,z,z+.16,0,3.16,chalk);
    box(A,W,z-.008,z+.168,0,.94,0xb8cfca);
  }
  r.obstacles.push([A-.16,-.1,W,.3],[A-.16,D-.3,W,D+.1],[W-.51,0,W+.1,D]);
  box(W-.36,W,0,D,0,.93,0xb2c6bf);
  box(W-.36,W,0,D,2.66,.50,chalk);
  for(let i=0;i<=8;i++){
    const z=.17+i*(D-.34)/8;
    box(W-.36,W,z-.043,z+.043,.93,1.73,edge);
  }
  for(const z of [D/4,3*D/4]){
    box(W-.19,W-.17,z-2.20,z+2.20,.93,1.73,0x9db8c2);
    box(W-.41,W,z-1.1,z+1.1,.89,.04,edge);
    box(W-.48,W-.11,z-1.14,z-.84,.95,1.75,0x607995);
  }
  for(const [l,b] of [[0,.44],[1.59,D-1.59],[D-.44,D]]){
    box(A-.105,A+.105,l,b,0,3.16,chalk);
    box(A-.119,A+.119,l,b,.03,1.12,0xb8cfca);
    r.obstacles.push([A-.24,l-.15,A+.24,b+.15]);
  }
  for(const z of r.doors){
    box(A-.11,A+.11,z-.58,z+.58,2.28,.88,chalk);
    for(const t of [-.56,.56])box(A-.12,A+.12,z+t-.027,z+t+.027,0,2.3,edge);
    box(A-.12,A+.12,z-.58,z+.58,2.26,.052,edge);
  }
  box(m-2.84,m+2.84,D-.28,D-.16,1.01,1.53,0x274944);
  for(const x of [m-3,m,m+3])for(const z of [2,4.4,6.8]){
    box(x-.12,x+.12,z-.64,z+.64,3.05,.1,iron);
    box(x-.09,x+.09,z-.6,z+.6,3.03,.02,0xfffbe3);
  }
  for(const [u,v] of desks(r))furniture(box,r,u,v,false,false);
  return r;
}

function fitRoom(nav,r,draw,cuts,pair,wallSeat,closed){
  const {use,box}=draw,fr=basis(r),A=r.wall,D=r.depth,h=r.height,m=A+r.dais[0];
  use('teaching-'+r.name,fr,h);
  // 1.65 m between the desktop and the writing surface. Keep a continuous
  // raised walking lane across the whole board, including the two wings.
  r.lecternDepth=2.30;
  const t=D-r.lecternDepth;
  if(!r.corner){
    r.desks=r===nav.rooms.north?48:32;
    r.obstacles.splice(12); // old row groups
    r.obstacles.splice(9,1); // old teacher desk
    r.obstacles.splice(6,2); // outward door swings
    for(const [u,v] of desks(r))r.obstacles.push([u-.49,v-.79,u+.49,v+.355]);
  }else{
    box(m-.94,m+.94,t-.29,t+.29,.178,.81,0x975f37);
    box(m-1,m+1,t-.35,t+.35,.99,.031,oak);
    box(m-.95,m+.95,t-.35,t-.32,1.02,.15,oak);
  }
  r.obstacles.push([m-1.17,t-.53,m+1.17,t+.53]);
  function step(a,b,c,d){
    nav.levels.push(['dais',fr.rect(a,b,c,d).map(p=>[...p,h+.178])]);
    box(a,b,c,d,.001,.169,0x999994);
    const n=Math.round((b-a)/.62),w=(b-a)/n;
    for(let i=0;i<n;i++)box(a+i*w,a+(i+1)*w-.003,c,d,.17,.008,i%3?0xc3c1b8:0xbfbeb6);
  }
  // Follow the actual desktop outline with a 5 cm concrete lip.
  const wing=2.90,nose=(r.corner?1:.94)+.05;
  const front=t-(r.corner ? .35 : .344)-.05;
  const join=t+(r.corner ? .35 : .344)+.05;
  step(m-wing,m+wing,join,D-.18);
  step(m-nose,m+nose,front,join);
  box(m-nose,m+nose,front-.01,front+.005,.135,.04,edge);
  for(const s of [-1,1]){
    box(m+Math.min(s*wing,s*nose),m+Math.max(s*wing,s*nose),join-.01,join+.005,.135,.04,edge);
    if(pair)furniture(box,r,m+s*2.08,D-2.35);
  }
  if(wallSeat)furniture(box,r,A+1.65,D-.55,true);
  r.special={pair,wallSeat};r.closed=closed;
  r.doors.forEach((v,i)=>{
    const hinge=v+(i?.533:-.533);
    if(closed[i]){
      if(!r.corner)cuts.push(prism(fr.rect(A-1.14,A-.122,hinge-.099,hinge+.099),h-.001,h+2.255));
      box(A-.033,A+.033,v-.54,v+.54,.01,2.24,0xb6854d);
      for(const s of [-1,1]){
        const x=A+s*.04;
        box(x-.01,x+.01,v-.17,v+.17,1.16,.89,edge);
        box(x-.014,x+.014,v-.145,v+.145,1.19,.83,0x60818a);
        box(x-.055,x+.055,v+.24,v+.44,.94,.04,iron);
      }
      r.obstacles.push([A-.24,v-.59,A+.24,v+.59]);
    }else{
      if(r.corner){
        box(A-1.1,A-.03,hinge-.033,hinge+.033,0,2.24,0xb6854d);
        box(A-.94,A-.68,hinge-.038,hinge+.038,1.11,.93,0x45606a);
      }
      r.obstacles.push([A-1.21,hinge-.135,A+.07,hinge+.135]);
    }
  });
}

function stairRails(nav,draw){
  const {bar,use}=draw;
  nav.railEdges=[];
  for(const run of flights(nav).runs){
    if(run.low<8.15||![6,10].includes(run.n)||run.top<9.89)continue;
    const {steps,n,low,top}=run;
    use('stairs-'+Math.round(low),{at:(x,z)=>[x,z]},0);
    for(const side of [0,1]){
      const end=(step,i)=>{
        const row=step.edges[i],p=row[side],q=row[1-side];
        return [p[0]*.972+q[0]*.028,p[1]*.972+q[1]*.028];
      };
      const a=end(steps[0],1-steps[0].high),b=end(steps[n-1],steps[n-1].high);
      const rise=(top-low)/n;
      for(const dy of [.25,.58,1]){
        bar(...a,low+rise*.5+dy,...b,top+rise*.5+dy,dy===1?.041:.018,dy===1?0x493d33:iron);
      }
      for(let i=0;i<=n;i++){
        const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=low+t*(top-low);
        bar(x,z,y-.035,x,z,y+rise*.5+1,i%3?.017:.03,edge);
      }
      nav.railEdges.push({a,b,low,top});
    }
  }
}
function buildWalkinBay(nav, fr, h, wallU, roomDepth, roomWidth, roomKey, roomName, draw, cuts, openDoors = true) {
  const { box, use } = draw;
  const A = wallU, D = roomWidth, W = A + roomDepth;
  const r = nav.rooms[roomKey] = {
    corner: true,
    name: roomName,
    origin: fr.at(0, 0),
    left: [fr.dz, -fr.dx],
    forward: [fr.dx, fr.dz],
    width: W,
    wall: A,
    height: h,
    depth: D,
    desks: 32,
    dais: [(W - A - 0.36) / 2, 1.58, 0.178],
    doors: [1.015, D - 1.015],
    obstacles: [],
  };
  const bfr = basis(r), m = A + r.dais[0];
  r.spawn = bfr.at(A + 1.89, 0.62);
  r.look = bfr.at(m, D - 1);
  cuts.push(prism(bfr.rect(A - 0.02, W, 0, D), h - 0.025, h + 3.17));
  nav.levels.push(['tier', bfr.rect(A - 0.1, W, 0, D).map(p => [...p, h])]);
  use('walkin-' + roomKey, bfr, h);
  box(A, W, 0, D, -0.12, 0.115, 0x969c98);
  const dx = (W - A) / 14, dz = D / 10;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 10; j++) {
    box(A + i * dx, A + (i + 1) * dx - 0.005, j * dz, (j + 1) * dz - 0.005, -0.005, 0.005,
      [0xc9c8c0, 0xc4c3ba, 0xc6c6bc, 0xc5c3bc][(i * 13 + j * 7 + i * j) % 4]);
  }
  box(A + 0.09, W - 0.25, 0.16, 0.20, 0, 0.088, edge);
  box(A + 0.09, W - 0.25, D - 0.20, D - 0.16, 0, 0.088, edge);
  box(A, W, 0, D, 3.15, 0.12, chalk);
  for (const z of [0, D - 0.16]) {
    box(A, W, z, z + 0.16, 0, 3.16, chalk);
    box(A, W, z - 0.008, z + 0.168, 0, 0.94, 0xb8cfca);
  }
  r.obstacles.push([A - 0.16, -0.1, W, 0.3], [A - 0.16, D - 0.3, W, D + 0.1], [W - 0.51, 0, W + 0.1, D]);
  box(W - 0.36, W, 0, D, 0, 0.93, 0xb2c6bf);
  box(W - 0.36, W, 0, D, 2.66, 0.50, chalk);
  for (let i = 0; i <= 8; i++) {
    const z = 0.17 + i * (D - 0.34) / 8;
    box(W - 0.36, W, z - 0.043, z + 0.043, 0.93, 1.73, edge);
  }
  for (const z of [D / 4, 3 * D / 4]) {
    box(W - 0.19, W - 0.17, z - 2.1, z + 2.1, 0.93, 1.73, 0x9db8c2);
    box(W - 0.41, W, z - 1.1, z + 1.1, 0.89, 0.04, edge);
    box(W - 0.48, W - 0.11, z - 1.14, z - 0.84, 0.95, 1.75, 0x607995);
  }
  for (const [l, b] of [[0, 0.44], [1.59, D - 1.59], [D - 0.44, D]]) {
    box(A - 0.105, A + 0.105, l, b, 0, 3.16, chalk);
    box(A - 0.119, A + 0.119, l, b, 0.03, 1.12, 0xb8cfca);
    r.obstacles.push([A - 0.24, l - 0.15, A + 0.24, b + 0.15]);
  }
  for (const z of r.doors) {
    box(A - 0.11, A + 0.11, z - 0.58, z + 0.58, 2.28, 0.88, chalk);
    for (const t of [-0.56, 0.56]) box(A - 0.12, A + 0.12, z + t - 0.027, z + t + 0.027, 0, 2.3, edge);
    box(A - 0.12, A + 0.12, z - 0.58, z + 0.58, 2.26, 0.052, edge);
  }
  box(m - 2.6, m + 2.6, D - 0.28, D - 0.16, 1.01, 1.53, 0x274944);
  for (const x of [m - 2.6, m, m + 2.6]) for (const z of [2, 4.4, 6.8]) {
    box(x - 0.12, x + 0.12, z - 0.64, z + 0.64, 3.05, 0.1, iron);
    box(x - 0.09, x + 0.09, z - 0.6, z + 0.6, 3.03, 0.02, 0xfffbe3);
  }
  for (const [u, v] of desks(r)) furniture(box, r, u, v, false, false);
  fitRoom(nav, r, draw, cuts, false, false, openDoors ? [false, false] : [true, true]);
  return r;
}

export function teaching(nav, north, draw, cuts, random = Math.random, classroomMode = 'portal', extraWalkinSpecs = []) {
  const room = cornerClass(nav, north, draw, cuts);
  nav.levels = nav.levels.filter(([k]) => k !== 'dais');
  const rooms = [nav.rooms.north, nav.rooms.south, room];
  if (classroomMode === 'portal') {
    // Default portal mode: keep all corridor classroom doors closed so every classroom across
    // the campus opens consistently through the doorway glowing ring scene transition.
    rooms.forEach((r) => fitRoom(nav, r, draw, cuts, false, false, [true, true]));
  } else {
    // Opt-in full-open mode: unlock ALL doors of Gao-3 2F classrooms AND carve additional
    // walk-in 2F classrooms in Gao-2 & Gao-1 wings for direct walk-in exploration.
    rooms.forEach((r, i) => fitRoom(nav, r, draw, cuts, i === 0, i === 1, [false, false]));
    for (const sp of extraWalkinSpecs) {
      buildWalkinBay(nav, sp.fr, sp.h, sp.wallU, sp.roomDepth, sp.roomWidth, sp.roomKey, sp.roomName, draw, cuts, true);
    }
  }
  stairRails(nav, draw);
  return room;
}
