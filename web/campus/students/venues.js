// The first 21 footprints and labels are paired in rooms-turn-1221. Only the
// two authored 2F classrooms are open in-place; other entries use study sets.
export function venues(nav){
  const kinds=['dorm','food','dorm','class','class','office','meeting'];
  const places=nav.labels.map(([label],index)=>({
    name:['高三','高二','高一'][Math.floor(index/7)]+' · '+label.split(' ·')[0],
    kind:index===19?'class':kinds[index%7],poly:nav.solid[index],
    real:index===3?'north':index===4?'south':null,
  }));
  places.push({name:'湖心图书馆',kind:'library',poly:nav.solid.find(p=>p.length>40&&Math.abs(p[0][0]-153.53)<.02)});
  for(const p of places){
    const xs=p.poly.map(q=>q[0]),zs=p.poly.map(q=>q[1]);
    p.box=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  }
  for(const entry of nav.dormDoors||[]){
    places[entry.id].entrance=entry;
    places[entry.id].name=entry.id===0?'高三 · 男生宿舍':'高三 · 女生宿舍';
  }
  function near({x,y,z}){
    if(Math.abs(y-nav.H)>1.15)return;
    let found,limit=3.8;
    for(const p of places){
      if(p.entrance){
        if(p.entrance.contains(x,z))return p;
        continue;
      }
      const [x0,x1,z0,z1]=p.box;
      if(x<x0-limit||x>x1+limit||z<z0-limit||z>z1+limit)continue;
      for(let j=0;j<p.poly.length;j++){
        const [a,b]=p.poly[j],[u,v]=p.poly[(j+1)%p.poly.length],dx=u-a,dz=v-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        const d=Math.hypot(x-a-t*dx,z-b-t*dz);
        if(d<limit){found=p;limit=d}
      }
    }
    return found;
  }
  return {places,near};
}
