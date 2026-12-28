import {teaching,resizeFurniture} from './teaching.js?v=1225rooms';
import { builder, frame } from './access-mesh.js?v=class24';
import { openShell, prism } from './cut-shell.js';

// Metres in the campus survey. Only the two marked senior facades are assigned
// dorm doors. Bay, stair and fixture dimensions are visual estimates.
const plaster=0xe2dfd4, tile=0xd5d9d2, skirt=0x616863, stone=0x979790,
      trim=0x3a4d53, steel=0xb9c3c0, pane=0x466774, lamp=0xfff8dc;
const floorY=(nav,k,id)=>nav.H+(k?3.5*k:id===3?.16:.18);

export function accessPlan(nav, classroomMode = 'portal') {
  const draw=builder(),{use,box,bar,sign,slab}=draw;
  const cuts=[],spots={},doors=[],washrooms=[],routes=[],doorPortals=[],extraWalkins=[];
  const H=nav.H,top=H+16.78;
  nav.openings=new Map();
  const block=poly=>nav.solid.push(poly);
  function open(id,poly,bottom=H-.04,end=top){
    cuts.push(prism(poly,bottom,end));
    const shell=nav.solid[id];
    if(!nav.openings.has(shell))nav.openings.set(shell,[]);
    nav.openings.get(shell).push(poly);
  }
  function walk(poly,height){
    nav.levels.push(['tier',poly.map(([x,z],i)=>[x,z,Array.isArray(height)?height[i]:height])]);
  }
  function deck(poly,h,skin=.01){
    slab(poly,-.235,skin-.012,plaster);draw.tile(poly,skin);walk(poly,h);
  }
  function spot(key,from,to,y){spots[key]=[...from,y,...to]}
  function rail(u,v,h,U,V,Y){
    const n=Math.ceil(Math.hypot(U-u,V-v)/1.18);
    for(let i=0;i<=n;i++){
      const t=i/n,x=u+(U-u)*t,z=v+(V-v)*t,y=h+(Y-h)*t;
      bar(x,z,y-.04,x,z,y+.92,.027,steel);
    }
    for(const dy of [.22,.52,.92])bar(u,v,h+dy,U,V,Y+dy,dy===.92?.041:.019,dy===.92?trim:steel);
  }

  function dorm(id,start,end,bay,count,boys){
    const p=nav.solid[id],width=frame(p[start],p[end]).length/count;
    const fr=frame(p[start],p[end],width*bay),{at,rect}=fr;
    const key=boys?'boys':'girls',dir=boys?1:-1,h=H+.095,rise=.72,side=3.24,front=-2.68;
    use(key,fr,h);
    open(id,rect(-width+.23,width-.23,-.91,1.34),H-.01,H+3.39);
    // Only a recessed entrance and the original room trigger, not an interior.
    box(-width+.2,width-.2,-.24,1.36,-.1,rise+.1,stone);
    box(-width+.2,width-.2,1.26,1.4,rise,2.61,trim);
    box(-width+.2,width-.2,-.81,1.39,3.10,.22,plaster);
    block(rect(-width,width,1.00,1.5));
    for(const s of [-1,1]){
      function pair(a,b,v,w,y,t,c){box(...(s>0?[a,b]:[-b,-a]),v,w,y,t,c)}
      pair(3.08,width-.21,-.50,1.34,rise,2.55,0x484e50);
      pair(2.88,3.22,-.75,1.28,rise,2.49,0x858884);
      pair(2.88,3.23,-.79,-.73,rise,.34,skirt);
      pair(3.4,width-.39,-.55,-.50,1.38,1.13,steel);
      pair(3.46,width-.45,-.57,-.55,1.44,1.01,pane);
      pair(1.27,2.87,.95,1.1,rise,2.42,trim);
      pair(1.36,2.77,.91,.95,rise+.18,1.78,0x567588);
      pair(1.38,2.78,.87,.91,1.79,.085,0xc4c8bf);
      pair(.03,1.26,1.04,1.13,rise+.03,2.26,0x658394);
      pair(.02,.08,1.00,1.08,rise,2.32,trim);
      pair(.15,.19,.90,1.02,1.53,.54,steel);
      pair(0,2.91,.90,1.17,2.89,.095,trim);
      block(rect(...(s>0?[2.68,width]:[-width,-2.68]),-.68,1.32));
    }
    // Modest cantilever, pale coping, thin shadow reveal and enamel nameboard.
    box(-3.52,3.52,-2.34,-.27,3.04,.20,trim);
    box(-3.56,3.56,-2.40,-.26,3.22,.085,steel);
    box(-1.82,1.82,-2.44,-2.28,2.73,.57,trim);
    sign(boys?0:1,0,-2.455,2.758,2.76);
    for(const u of [-2,2])box(u-.44,u+.44,-1.57,-1.36,3,.035,lamp);
    box(-side,side,front,-.22,-.11,rise+.11,stone);
    // Dark kick plates, transom and metal push rails on the glazed doors.
    for(const s of [-1,1]){
      const x=s*.635;
      box(x-.59,x+.59,1.002,1.04,.75,.20,trim);
      box(x-.59,x+.59,.99,1.04,1.65,.072,0x9daead);
      box(x-.59,x+.59,.995,1.04,2.39,.052,trim);
      box(x-.59,x+.59,1.012,1.04,2.45,.40,0x78919a);
    }
    // Flush stone footway below the bottom riser.
    box(-3.35,3.35,-6.28,front-1.95,-.16,.185,stone);
    for(let i=-4;i<=4;i++)box(i*.73-.009,i*.73+.009,-6.28,front-1.95,.025,.005,skirt);
    box(-3.35,3.35,-5.47,-5.45,.025,.005,skirt);
    walk(rect(-side,side,front,1.08),h+rise);
    for(let j=-4;j<=4;j++)box(.68*j-.006,.68*j+.006,front,-.24,rise,.002,skirt);
    for(const v of [-2.05,-1.42,-.79])box(-side,side,v,v+.014,rise,.002,skirt);
    // Front flight is normal to the facade on BOTH buildings.
    for(let i=0;i<5;i++){
      const y=rise*(i+1)/5,v=front-(5-i)*.39;
      box(-side,side,v,v+.39,-.11,y+.11,0xadaea6);
      box(-side,side,v-.009,v+.004,y-.114,.039,0x797e7a);
      for(const d of [.045,.091])box(-side,side,v+d,v+d+.015,y,.004,skirt);
      walk(rect(-side,side,v,v+.39),h+y);
    }
    for(const s of [-1,1]){
      rail(s*3.14,front-1.89,.13,s*3.14,front,rise);
      block(rect(s*3.14-.14,s*3.14+.14,front-1.92,front+.04));
    }
    rail(-dir*3.14,front,rise,-dir*3.14,-.62,rise);
    block(rect(-dir*3.14-.15,-dir*3.14+.15,front,-.55));
    // Looking at the door: boys' right = long gentle ramp. Girls' left =
    // a separate ascending flight with horizontal treads, never a ramp.
    const run=boys?8.9:2.42,n=boys?1:5;
    for(let i=0;i<n;i++){
      const a=side+run*i/n,b=side+run*(i+1)/n;
      const low=boys?0:rise*(1-i/n),high=boys?rise:low;
      const poly=rect(...(boys?[a,b]:[-b,-a]),front,-.69);
      slab(poly,-.10,[high,low,low,high],0xb0afa8);
      walk(poly,[high+h,low+h,low+h,high+h]);
      if(!boys)box(-b+.045,-b+.075,front,-.69,high,.006,skirt);
    }
    for(const v of [front+.09,-.79]){
      rail(dir*side,v,rise,dir*(side+run),v,boys?0:.14);
      block(rect(...(boys?[side,side+run]:[-side-run,-side]),v-.13,v+.13));
    }
    spot(key,at(0,-10.7),at(0,0),h);
    doors.push({id,fr,side,run,dir,front,h,rise,key,contains:(x,z)=>{
      const [u,v]=fr.local(x,z);return Math.abs(u)<2.65&&v>=front&&v<1.1;
    }});
  }
  dorm(0,5,4,9,12,true);
  dorm(2,3,2,3,11,false);

  // Shared restroom bay, built in situ. The passage outside remains full width.
  // Both doors, each cubicle and the trough use this same local frame for walking.
  function wash(id,key,fr,u,v){
    const {at,rect}=fr,depth=5.68;
    const footprint=rect(u-4.06,u+4.06,v-.29,v+depth+.06);
    open(id,footprint);
    const data={id,key,fr,u,v,depth,footprint};
    washrooms.push(data);
    for(let k=0;k<5;k++){
      const h=floorY(nav,k,id),height=k===4?2.78:3.18;
      use(key+'-wc',fr,h);
      // A floor with a real channel cut out of it; the water line is below grade.
      const channel=[u-3.84,u-3.18,v+1.05,v+5.36];
      const [a,b,c,d]=channel;
      const floor=(l,r,s,t)=>box(l,r,s,t,-.24,.255,0xc6cbc3);
      floor(u-4.06,u+4.06,v,c);floor(u-4.06,u+4.06,d,v+depth);
      floor(u-4.06,a,c,d);floor(b,u+4.06,c,d);
      box(a,b,c,d,-.24,.13,0x335555);
      box(a+.12,b-.09,c+.09,d-.22,-.109,.014,0x5d8784);
      box(b-.18,b-.09,c,d,-.12,.14,0x718c86);
      for(let i=0;i<11;i++)box(a+.11,b-.15,d-.22+i*.018,d-.21+i*.018,-.075,.018,steel);
      box(a,a+.12,c,d,-.12,.21,tile);box(b-.09,b,c,d,-.12,.18,tile);
      box(a+.12,b-.09,d-.18,d,-.12,.018,skirt);
      box(a-.02,a+.04,c-.04,d+.04,.03,1.17,0xcededb);
      bar(a+.09,c,.99,a+.09,d,.99,.029,trim);
      for(let i=0;i<=4;i++){
        const z=c+.14+i*1.00;
        bar(a+.09,z,1,a+.09,z,.85,.024,steel);
        bar(a+.06,z,.86,a+.18,z,.86,.019,trim);
      }
      if(!k)block(rect(a,b+.16,c,d));
      walk(rect(u-4,u+4,v-.08,v+depth),h);
      box(u-4.07,u+4.07,v-.01,v+depth+.07,height,.19,plaster);
      // Wall panels with a darker plinth and a continuous glazed tile dado.
      function wall(l,r,s,t){
        box(l,r,s,t,0,height,plaster);
        box(l-.012,r+.012,s-.012,t+.012,.08,1.21,tile);
        box(l-.018,r+.018,s-.018,t+.018,.015,.095,skirt);
        box(l-.018,r+.018,s-.018,t+.018,1.295,.036,0x688d88);
        if(!k)block(rect(l-.12,r+.12,s-.12,t+.12));
      }
      wall(u-4.08,u+4.08,v+5.51,v+depth+.08);
      for(const x of [u-4,u,u+4])wall(x-.075,x+.075,v,v+depth);
      for(const s of [-1,1]){
        const x=u+2*s;
        wall(x-2,x-.84,v,v+.16);wall(x+.84,x+2,v,v+.16);
        box(x-.86,x+.86,v,v+.16,2.31,height-2.31,plaster);
        for(const j of [-1,1])box(x+.84*j-.044,x+.84*j+.044,v-.04,v+.195,0,2.36,trim);
        box(x-.89,x+.89,v-.04,v+.195,2.3,.065,trim);
        sign(s<0?2:3,x,v-.058,2.423,1.42);
        box(x-.16,x+.16,v+1.92,v+3.31,height-.06,.058,lamp);
        // Frosted high window, wash ledge, tap, waste pipe and mirror.
        box(x-.78,x+.78,v+5.43,v+5.51,1.65,.86,trim);
        for(const j of [-1,1])box(x+j*.37-.345,x+j*.37+.345,v+5.4,v+5.44,1.71,.74,0xacc9cb);
        box(x-.44,x+.44,v+5.04,v+5.51,.68,.15,0xeeeeea);
        box(x-.34,x+.34,v+5.09,v+5.40,.831,.009,0x91a9aa);
        bar(x,v+5.29,.08,x,v+5.29,.7,.046,steel);
        bar(x,v+5.46,.81,x,v+5.46,1.04,.027,trim);
        bar(x,v+5.46,1.04,x,v+5.24,1.04,.022,trim);
        box(x-.38,x+.38,v+5.465,v+5.5,1.14,.46,0x99afb2);
        if(!k)block(rect(x-.61,x+.61,v+4.86,v+5.5));
        for(const side of s<0?[1]:[-1,1]){
          // Four screened squat pans. One open cubicle per bank.
          const edge=x+side*.73,back=x+side*1.91;
          function across(l,r,z,w,y,t,color){
            const a=edge+side*l,b=edge+side*r;
            box(Math.min(a,b),Math.max(a,b),v+z,v+w,y,t,color);
          }
          for(let j=0;j<=4;j++){
            const z=1+j*.98;
            across(0,1.19,z-.024,z+.024,.12,1.77,0x92aaa6);
            across(-.04,.045,z-.03,z+.03,.02,1.93,trim);
            if(!k)block(rect(Math.min(edge,back)-.10,Math.max(edge,back)+.10,v+z-.115,v+z+.115));
            if(j===4)break;
            if(j>0){
              across(0,.04,z+.033,z+.947,.17,1.69,0x779994);
              across(-.045,0,z+.74,z+.815,1.04,.068,steel);
              across(-.025,.0,z+.105,z+.17,.39,.14,trim);
              across(-.025,.0,z+.105,z+.17,1.48,.14,trim);
              if(!k)block(rect(edge-.14,edge+.14,v+z,v+z+.98));
            }else across(.06,.98,z+.052,z+.097,.17,1.69,0x779994);
            across(.24,1.01,z+.25,z+.725,.016,.045,0xfaf9f2);
            across(.32,.90,z+.382,z+.596,.062,.004,0x6d8989);
            for(const offset of [.31,.65])across(.30,.87,z+offset,z+offset+.018,.062,.012,0xc7cdc7);
            across(.90,.99,z+.29,z+.69,.062,.125,0xe2e6df);
            across(1.10,1.16,z+.46,z+.52,.02,1.13,steel);
          }
          across(-.04,.04,.96,4.95,1.91,.04,trim);
        }
      }
    }
  }

  function facade(fr,l,r,v,k,wingKey='',floorH=H){
    if(r-l<.08)return;
    const high=k===4?2.8:3.20;
    const [x,z]=fr.at((l+r)*.5,v);
    const palette=x<0?[0xebe4d4,0xb0c6bc,0x4c7075]:z>200?[0xe4e3d9,0xc9d4d6,0x607180]:[0xeee5d8,0xd6c6b2,0x875f4b];
    box(l,r,v,v+.16,0,high,palette[0]);
    box(l,r,v-.025,v,.05,1.16,palette[1]);
    box(l,r,v-.04,v,0,.105,skirt);
    box(l,r,v-.035,v,1.21,.026,steel);
    if(!k)block(fr.rect(l,r,v-.10,v+.18));
    const n=Math.max(1,Math.round((r-l)/6)),w=(r-l)/n;
    if(w<2)return;
    for(let i=0;i<n;i++){
      const x=l+w*i,t=x+w;
      if(w>4){
        box(x+.28,x+1.47,v-.085,v,.015,2.42,trim);
        box(x+.34,x+1.41,v-.106,v-.081,.028,2.31,palette[2]);
        box(x+.53,x+.88,v-.124,v-.104,1.23,.93,pane);
        box(x+1.10,x+1.34,v-.193,v-.11,1.05,.037,steel);
        if(wingKey){
          const [px,pz]=fr.at(x+.88,v-.72);
          doorPortals.push({x:px,y:floorH,z:pz,key:wingKey,floor:k+1});
        }
      }
      const a=x+(w>4?1.88:.36);
      box(a,t-.32,v-.074,v,1.53,1.04,trim);
      for(let j=0;j<3;j++){
        const width=(t-.32-a)/3;
        box(a+j*width+.043,a+(j+1)*width-.03,v-.084,v-.071,1.59,.91,pane);
      }
      box(a-.04,t-.27,v-.16,v,1.48,.055,steel);
    }
  }
  // At the senior north elbow two generations of model overlapped. Carry the
  // new 4.53 m gallery round the actual bend without cutting the stair flights.
  const north=frame([101.17,197.68],[101.17+.48938542,197.68+.87206761]);
  const N=north.at, end=north.local(105.704,197.68), joint=1.185;
  const elbow=[N(-8.29,1.62),N(.91,1.62),N(...end),N(joint,4.54),N(-7.86,4.54)];
  open(3,elbow);
  open(3,[[102.53,197.686],[105.704,197.686],[105.704,196.34],[102.53,196.34]]);
  // The upper steps in the old well lean toward the room; keep their jamb.
  const senior='senior-north';
  wash(3,senior,north,-2.79,4.53);
  const lip=[N(-8.32,0),N(0,0),N(...end),N(joint,4.53),N(-7.88,4.53)];
  // Beyond the corner the original well has a level apron to v=3.83.
  // Cut both cheek walls back to that line; keep the actual risers untouched.
  open(3,north.rect(-23.72,-7.75,1.85,3.827));
  const narrow=[N(-23.72,0),N(-8.32,0),N(-7.96,3.825),N(-23.72,3.825)];
  for(let k=0;k<5;k++){
    const h=floorY(nav,k,3);
    use(senior,north,h);
    deck(lip,h);deck(narrow,h);
    const soffit=k===4?2.76:3.08;
    slab(narrow,soffit,soffit+.18,plaster);
    if(k!==1)facade(north,-23.72,-14.11,3.82,k,'senior-north',h);
    else {
      box(-23.72,-23.67,3.82,3.98,0,3.2,plaster);
      facade(north,-14.78,-14.11,3.82,k,'',h);
    }
    box(-23.82,-23.71,2.24,3.92,0,soffit,plaster);
    for(const x of [-20,-15,-10])box(x-.58,x+.58,1.8,2.12,soffit-.05,.048,lamp);
    box(-14.12,-8.31,3.81,3.96,2.71,soffit-2.71,plaster);
    box(-8.33,-7.82,3.81,4.58,0,soffit,plaster);
    box(-8.34,-7.81,3.79,4.59,.06,1.19,tile);
    box(-8.35,-7.8,3.78,4.6,.012,.09,skirt);
    slab(lip,k===4?2.76:3.08,k===4?2.95:3.25,plaster);
    box(-7.91,-6.84,4.53,4.71,0,k===4?2.8:3.19,plaster);
    box(-7.90,-6.81,4.495,4.54,.025,1.26,tile);
    box(-7.91,-6.81,4.476,4.54,.016,.085,skirt);
    box(-4.25,-3.16,2.11,2.48,k===4?2.71:3.03,.05,lamp);
    // A vertical, flush return instead of the old wall across the floor.
    const wall=frame([105.704,196.39],[105.704,197.68]);
    use(senior,wall,h);facade(wall,0,1.29,0,k);
  }
  block(north.rect(-8.41,-7.81,3.71,4.69));
  block(north.rect(-7.98,-6.73,4.40,4.78));
  spot(senior,[103.44,202],[103.08,194.3],H+3.5);
  routes.push({key:senior,points:[[103.42,218],[103.42,198.1],N(-1,2.16),N(-6.7,2.16),N(-9,2.16),N(-21,2.16)]});

  const f=nav.galleryFrame,south=frame(f.origin,[f.origin[0]+f.v[0],f.origin[1]+f.v[1]]);
  const S=south.at;
  // Swap the final closed bay before the meeting stairs. Retain the existing
  // plank, pillars, stair slopes and all five uninterrupted marble courses.
  open(4,south.rect(58.508,68.773,4.27,4.83));
  wash(4,'senior-south',south,63.64,4.6);
  for(let k=0;k<5;k++){
    use('senior-south',south,floorY(nav,k,4));
    for(const [l,r] of [[58.50,59.65],[67.63,68.78]])facade(south,l,r,4.6,k);
  }
  spot('senior-south',S(56,2.5),S(63.6,4.34),H+3.5);
  routes.push({key:'senior-south',points:[S(44,2.5),S(64,2.5),S(75,2.5)]});

  // The remaining wings used full footprint colliders, even where the GLB
  // already showed an open arcade. Miter deck, head wall and skin at the same
  // line so neither turns nor non-right-angle junctions leave a gap.
  function gallery(id,key,vertices,which,center){
    const p=vertices.map(j=>nav.solid[id][j]),frames=p.slice(1).map((b,i)=>frame(p[i],b));
    const depth=3.92, first=id>=17;
    const mitre=(a,b)=>(a.dx*b.dz-a.dz*b.dx)/(1+a.dx*b.dx+a.dz*b.dz);
    const points=[];
    frames.forEach((fr,j)=>{
      const {at,rect,length}=fr;
      const m0=j?-mitre(frames[j-1],fr):0,m1=j+1<frames.length?mitre(fr,frames[j+1]):0;
      const start=v=>j?m0*v:.71,finish=v=>j+1<frames.length?length+m1*v:length-.71;
      const strip=(a,b,eps=0)=>[at(start(a)-eps,a),at(finish(a)+eps,a),at(finish(b)+eps,b),at(start(b)-eps,b)];
      const outer=first?-1.16:.49;
      open(id,strip(outer,depth+.16,.002));
      const atWall=start(depth),toWall=finish(depth);
      const room=j===which;
      if(room){
        wash(id,key,fr,center,depth);
        spot(key,at(center-5.9,1.58),at(center,3.41),H+3.5);
      }
      const floor=strip(first?-.85:.42,depth);
      points.push(at(start(1.8)+1,1.8),at(finish(1.8)-1,1.8));
      const posts=Math.round((length-1.42)/4.85);
      const walkinBay =
        classroomMode === 'open' && j === 0 && ['second-north', 'second-south', 'first-south'].includes(key) && (toWall - atWall) > 14
          ? { start: atWall + 2.2, len: 8.89 }
          : null;
      if (walkinBay) {
        const subFr = frame(at(walkinBay.start, 0), at(walkinBay.start + walkinBay.len, 0));
        const wingNames = {
          'second-north': '高二北楼 · 二楼实景教室',
          'second-south': '高二南楼 · 二楼实景教室',
          'first-south': '高一南楼 · 二楼实景教室',
        };
        const bayH = floorY(nav, 1, id);
        open(id, subFr.rect(0, walkinBay.len, depth - 0.1, depth + 8.6), bayH - 0.04, bayH + 3.22);
        extraWalkins.push({
          fr: subFr,
          h: bayH,
          wallU: depth,
          roomDepth: 8.4,
          roomWidth: walkinBay.len,
          roomKey: key + '-2f',
          roomName: wingNames[key],
        });
      }
      for(let k=0;k<5;k++){
        const h=floorY(nav,k,id),ceiling=k===4?2.76:3.08;
        use(key,fr,h);
        deck(floor,h);
        slab(floor,ceiling,ceiling+.18,plaster);
        if(room){
          facade(fr,atWall,center-4,depth,k,key,h);
          facade(fr,center+4,toWall,depth,k,key,h);
        }else if(walkinBay && k===1){
          facade(fr,atWall,walkinBay.start,depth,k,key,h);
          facade(fr,walkinBay.start+walkinBay.len,toWall,depth,k,key,h);
        }else facade(fr,atWall,toWall,depth,k,key,h);
        if(!j)box(.66,.82,outer,depth,0,ceiling,plaster);
        if(j===frames.length-1)box(length-.82,length-.66,outer,depth,0,ceiling,plaster);
        if(first){
          const edge=-.69;
          for(let i=0;i<=posts;i++){
            const x=start(edge)+(finish(edge)-start(edge))*i/posts;
            box(x-.18,x+.18,edge-.18,edge+.18,0,ceiling,k===4?0xa75e4b:0xa6acae);
            if(!k)block(rect(x-.34,x+.34,edge-.34,edge+.34));
          }
          if(k){
            box(start(edge),finish(edge),edge-.09,edge+.09,.01,.19,plaster);
            for(const y of [.28,.89,1.07])box(start(edge),finish(edge),edge-.045,edge+.045,y,.05,trim);
            for(let x=start(edge)+.23;x<finish(edge);x+=.27)box(x-.017,x+.017,edge-.022,edge+.022,.19,.88,trim);
            nav.floorBlocks=nav.floorBlocks||[];
            nav.floorBlocks.push([h,rect(start(edge),finish(edge),edge-.34,edge+.34)]);
          }
        }
        for(let x=3;x<length-1.8;x+=5.3)box(x-.51,x+.51,1.73,2.04,ceiling-.05,.047,lamp);
      }
      if(!j)block(rect(.54,.96,outer,depth));
      if(j===frames.length-1)block(rect(length-.96,length-.54,outer,depth));
    });
    routes.push({key,points});
  }
  gallery(10,'second-north',[5,4,3],1,10.1);
  gallery(11,'second-south',[2,1,0],0,37);
  gallery(17,'first-north-a',[6,5,4],1,10);
  gallery(18,'first-north-b',[6,5,4],1,10);
  gallery(19,'first-south',[3,2],0,36);
  const room=teaching(nav,north,draw,cuts,Math.random,classroomMode,extraWalkins);
  spot('north-class',room.spawn,room.look,room.height);
  return {cuts,draw,spots,doors,washrooms,routes,doorPortals};
}

export function buildAccess(scene,meshes,nav,classroomMode='portal'){
  const plan=accessPlan(nav,classroomMode);
  resizeFurniture(meshes,nav.rooms);
  openShell(scene,meshes,plan.cuts);
  plan.draw.finish(scene,meshes);
  nav.dormDoors=plan.doors;
  Object.assign(nav.gallerySpots,plan.spots);
  return plan;
}
