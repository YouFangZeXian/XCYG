// Join consecutive walk polygons by the *shared edge*, not a building's axis.
// This also covers the skew north entrance, the gate and the outdoor flights.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
export function flights(nav){
  const tiles=[];
  for(const [kind,p] of nav.levels){
    if(!['floor','tier'].includes(kind)||p.length!==4||p.some(v=>v[2]!==p[0][2]))continue;
    const j=distance(p[0],p[1])>distance(p[1],p[2])?0:1;
    const [a,b,c,d]=p.slice(j).concat(p.slice(0,j));
    if(distance(a,b)<1.45||distance(b,c)<.26||distance(b,c)>.9)continue;
    tiles.push({edges:[[a,b],[d,c]],center:mid(mid(a,b),mid(c,d)),y:a[2]});
  }
  // A landing or an identically shaped tread on another storey is not a neighbour.
  for(const a of tiles)for(const b of tiles){
    if(b.y-a.y<.055||b.y-a.y>.305||distance(a.center,b.center)>1)continue;
    for(const [i,[p,q]] of a.edges.entries())for(const [j,[u,v]] of b.edges.entries()){
      if(Math.min(distance(p,u)+distance(q,v),distance(p,v)+distance(q,u))>.003)continue;
      a.next=b;b.prev=a;a.high=i;b.high=1-j;
    }
  }
  const runs=[];
  for(const first of tiles){
    if(first.prev||!first.next)continue;
    const steps=[];for(let s=first;s;s=s.next)steps.push(s);
    const last=steps.at(-1),n=steps.length;
    const [a,b]=first.edges[1-first.high],high=mid(...last.edges[last.high]);
    const side=[(b[0]-a[0])/distance(a,b),(b[1]-a[1])/distance(a,b)];
    const axis=[-side[1],side[0]];
    if(dot(high,axis)<dot(a,axis)){axis[0]*=-1;axis[1]*=-1}
    const base=dot(a,axis),w=(dot(high,axis)-base)/n;
    const rise=steps[1].y-first.y;
    const floor=i=>i<0?first.y-rise:steps[Math.min(n-1,i)].y;
    const bounds=steps.map(s=>s.edges[1-s.high]).concat([last.edges[last.high]]);
    const lines=bounds.map(([l,r])=>{
      const dx=r[0]-l[0],dz=r[1]-l[1],nx=-dz/distance(l,r),nz=dx/distance(l,r);
      const sign=Math.sign(nx*axis[0]+nz*axis[1]);
      return {x:l[0],z:l[1],nx:nx*sign,nz:nz*sign,lo:Math.min(dot(l,side),dot(r,side)),hi:Math.max(dot(l,side),dot(r,side))};
    });
    runs.push({n,axis,side,base,w,lines,steps,floor,low:floor(-1),top:last.y});
  }
  function at({x,y,z}){
    for(const run of runs){
      const {n,axis,side,base,w,lines,floor,low,top}=run;
      if(y<low-.075||y>top+.075)continue;
      const approx=(x*axis[0]+z*axis[1]-base)/w;
      if(approx< -2.3||approx>n+2.3)continue;
      const cross=x*side[0]+z*side[1];
      let j=Math.min(n-1,Math.max(0,Math.floor(approx)));
      const dist=l=>(x-l.x)*l.nx+(z-l.z)*l.nz;
      while(j>0&&dist(lines[j])<0)j--;
      while(j<n-1&&dist(lines[j+1])>=0)j++;
      const a=lines[j],b=lines[j+1],width=dist(a)-dist(b),t=dist(a)/width;
      if(cross<a.lo+(b.lo-a.lo)*t||cross>a.hi+(b.hi-a.hi)*t)continue;
      let u=j+t;
      if(u< -1.48||u>n+1.48)continue;
      if(Math.abs(floor(Math.floor(u))-y)>.075){
        const k=Math.round(u);
        if(Math.abs(u-k)>.002)continue;
        if(Math.abs(floor(k)-y)<.075)u=k+.000001;
        else if(Math.abs(floor(k-1)-y)<.075)u=k-.000001;
        else continue;
      }
      const i=Math.floor(u),h=floor(i);
      // Only the camera and pelvis follow the smooth line. Shoes use discrete treads.
      const level=.5*(floor(i-1)+h+(floor(i+1)-floor(i-1))*(u-i));
      return {run,u,i,w:width,n,axis,dir:axis[0],floor,level};
    }
    return null;
  }
  at.runs=runs;
  return at;
}
