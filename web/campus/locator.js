// Survey coordinates are metres, +X east / +Z south. No textures or extra WebGL context.
const byId = id => document.getElementById(id);
let owner, enabled = false;
export function shareOnMap(id) {
  if (!id) return false;
  if (owner !== id) {
    owner = id;
    enabled = false;
    try { enabled = localStorage.getItem('xc:map:visible:' + id) === 'yes'; } catch {}
  }
  return enabled;
}
export function mapOption(id) {
  const box = byId('mapConsent');
  box.hidden = !id;
  const control = byId('showOnMap');
  control.checked = shareOnMap(id);
  control.onchange = () => {
    if (!id || owner !== id) return;
    enabled = control.checked;
    try { localStorage.setItem('xc:map:visible:' + id, enabled ? 'yes' : 'no'); } catch {}
    document.dispatchEvent(new Event('campus-map-change'));
  };
}

function polygon(ctx, points, close = true) {
  ctx.beginPath();
  for (const [x,z] of points) ctx.lineTo(x,z);
  if (close) ctx.closePath();
}

function terrain(c, nav) {
  c.fillStyle = '#d9dfd3';
  polygon(c, nav.boundary); c.fill();
  c.strokeStyle = '#a4afa3'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = '#94b5bd';
  for (const p of nav.water) { polygon(c,p); c.fill(); }
  c.fillStyle = '#d9dfd3';
  for (const p of nav.land) { polygon(c,p); c.fill(); }
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#faf8ef'; c.lineWidth = 6;
  for (const [,points] of nav.roads) { polygon(c,points,false); c.stroke(); }
  for (const [x,z,r,length] of [[29,-89,37,79],[-152,-253,22,40]]) {
    c.fillStyle = '#b1c2ab'; c.strokeStyle = '#f8f6ee'; c.lineWidth = 4;
    c.beginPath(); c.roundRect(x-r,z-length/2-r,r*2,length+2*r,r); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x-r,z); c.lineTo(x+r,z); c.lineWidth=1; c.stroke();
  }
  c.fillStyle = '#919d99'; c.strokeStyle = '#74847e'; c.lineWidth = 0.65;
  for (const shape of nav.solid.slice(0,28)) { polygon(c,shape); c.fill(); c.stroke(); }
  c.beginPath(); c.arc(127.63,48.71,25,0,Math.PI*2); c.fill(); c.stroke();
  c.beginPath(); c.arc(127.63,48.71,11,0,Math.PI*2); c.fillStyle='#d9dfd3'; c.fill();
}

const buildings = ['高三北宿','高三食堂','高三南宿','高三北楼','高三南楼','高三办公楼','高三会议室',
  '高二北宿','高二食堂','高二南宿','高二北楼','高二南楼','高二办公楼','高二会议室',
  '高一北宿','高一食堂','高一南宿','高一北一楼','高一北二楼','高一南楼'];

function place(nav, inside, pos, mode, fallback) {
  const {x,y,z} = pos;
  if (mode === 'fly') return '飞行 · ' + Math.round(y) + ' m';
  // The walkable gallery is just outside the collision polygon of the classroom wing.
  let id = buildings.findIndex((_,i)=>inside(x,z,nav.solid[i]));
  if ((x>=101 && x<=110.6 && z>=197 && z<244) || fallback.startsWith('北楼 ·')) id=3;
  else if (fallback.startsWith('南楼 ·') || fallback.startsWith('高三南楼 ·')) id=4;
  if (id < 0 && y > nav.H + 1) {
    let d = 5;
    for (const i of [3,4,10,11,17,18,19]) {
      const p = nav.solid[i];
      for (let j=0;j<p.length;j++) {
        const [a,b]=p[j], [u,v]=p[(j+1)%p.length], dx=u-a,dz=v-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
        const dist=Math.hypot(x-a-t*dx,z-b-t*dz);
        if (dist < d) { d=dist; id=i; }
      }
    }
  }
  if (id < 0) return fallback.split(' · ')[0];
  const level = 1 + Math.round((y-nav.H)/3.5);
  return buildings[id] + ([3,4,5,10,11,12,17,18,19].includes(id) && level>=1 && level<=5 ? ' · '+level+'楼' : '');
}

export function locator(nav, inside, toggle) {
  const mini=byId('radar'), full=byId('atlas'), button=byId('miniMap');
  button.onclick=toggle;
  const mc=mini.getContext('2d'), fc=full.getContext('2d',{alpha:false});
  // Pre-render the static campus terrain once into an offscreen bitmap so the 2D minimap
  // never re-rasterizes hundreds of polygons per frame on mobile devices.
  const CACHE_X0 = -430, CACHE_Z0 = -370, CACHE_SPAN = 840, CACHE_PX = 1400;
  const CACHE_SCALE = CACHE_PX / CACHE_SPAN;
  let terrainCanvas = null;
  function getTerrainBitmap() {
    if (terrainCanvas) return terrainCanvas;
    terrainCanvas = document.createElement('canvas');
    terrainCanvas.width = CACHE_PX;
    terrainCanvas.height = CACHE_PX;
    const tc = terrainCanvas.getContext('2d', { alpha: false });
    tc.fillStyle = '#e8e9e2';
    tc.fillRect(0, 0, CACHE_PX, CACHE_PX);
    tc.save();
    tc.scale(CACHE_SCALE, CACHE_SCALE);
    tc.translate(-CACHE_X0, -CACHE_Z0);
    terrain(tc, nav);
    tc.restore();
    return terrainCanvas;
  }
  let previous=0, wasFull=false, lastX=NaN, lastZ=NaN, lastH=NaN, lastPeople=-1;
  function draw(c,w,h,scale,cx,cz,pos,heading,people,big) {
    const X=x=>w/2+(x-cx)*scale, Z=z=>h/2+(z-cz)*scale;
    c.fillStyle='#e8e9e2'; c.fillRect(0,0,w,h);
    if (big) {
      c.save(); c.translate(X(0),Z(0)); c.scale(scale,scale);
      terrain(c,nav); c.restore();
    } else {
      const bmp = getTerrainBitmap();
      const srcW = (w / scale) * CACHE_SCALE;
      const srcH = (h / scale) * CACHE_SCALE;
      const srcX = (cx - CACHE_X0) * CACHE_SCALE - srcW / 2;
      const srcY = (cz - CACHE_Z0) * CACHE_SCALE - srcH / 2;
      c.drawImage(bmp, srcX, srcY, srcW, srcH, 0, 0, w, h);
    }
    const unit=big?1:2;
    c.lineWidth=2*unit; c.strokeStyle='#fff';
    c.font='600 12px system-ui'; c.textAlign='center';
    const used=[];
    for (const p of people) {
      let x=X(p.x),y=Z(p.z);
      if (x<-8||x>w+8||y<-8||y>h+8) continue;
      const dx=x-X(pos.x),dy=y-Z(pos.z);
      if (Math.hypot(dx,dy)<13*unit) {
        const angle=(used.length * 2.4)+0.3;
        x=X(pos.x)+16*unit*Math.cos(angle);y=Z(pos.z)+16*unit*Math.sin(angle);
      }
      c.beginPath(); c.arc(x,y,5*unit,0,Math.PI*2); c.fillStyle='#236588';c.fill();c.stroke();
      if (big && !used.some(([a,b])=>Math.abs(x-a)<82&&Math.abs(y-b)<24)) {
        c.lineWidth=3; c.strokeText(p.name,x,y+19,112);c.fillText(p.name,x,y+19,112);c.lineWidth=2;
      }
      used.push([x,y]);
    }
    c.save(); c.translate(X(pos.x),Z(pos.z)); c.rotate(heading*Math.PI/180);
    c.scale(unit,unit); c.lineWidth=2; c.fillStyle='#b34229';
    polygon(c,[[0,-12],[8,9],[0,6],[-8,9]]); c.fill(); c.stroke(); c.restore();
  }
  return (pos,heading,mode,room,fallback,people,focus,units) => {
    if (focus) {
      const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(1600000/(w*h)));
      if (full.width!==Math.round(w*ratio)||full.height!==Math.round(h*ratio)) {
        full.width=Math.round(w*ratio); full.height=Math.round(h*ratio);
      }
      fc.setTransform(ratio,0,0,ratio,0,0);
      draw(fc,w,h,1/units,...focus,pos,heading,people,true);
      full.dataset.people=people.length;
      wasFull=true; return;
    }
    const now=performance.now();
    const minInterval = 140;
    const samePose = Math.abs(pos.x - lastX) < 0.08 && Math.abs(pos.z - lastZ) < 0.08 && Math.abs(heading - lastH) < 1.5 && people.length === lastPeople;
    if (!wasFull && (now - previous < minInterval || samePose)) return;
    if (wasFull) { full.width=full.height=1; wasFull=false; }
    previous=now; lastX=pos.x; lastZ=pos.z; lastH=heading; lastPeople=people.length;
    draw(mc,240,240,1.62,pos.x,pos.z,pos,heading,room?[]:people,false);
    const name=room||place(nav,inside,pos,mode,fallback);
    if (byId('miniPlace').textContent!==name) byId('miniPlace').textContent=name;
  };
}
