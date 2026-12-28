import * as T from './three.module.min.js';

// A right-handed local basis when looking INTO a facade: u right, v inward.
export function frame([x,z],[a,b],offset=0) {
  const length=Math.hypot(a-x,b-z), dx=(a-x)/length,dz=(b-z)/length;
  const at=(u,v)=>[x+(u+offset)*dx+v*dz,z+(u+offset)*dz-v*dx];
  const local=(X,Z)=>[(X-x)*dx+(Z-z)*dz-offset,(X-x)*dz-(Z-z)*dx];
  const rect=(l,r,s,t)=>[[l,s],[r,s],[r,t],[l,t]].map(p=>at(...p));
  return {at,rect,local,dx,dz,length};
}

function geometry({v,c,i,uv}){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true));
  if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
const buffers=()=>({v:[],i:[],c:[],uv:[]});
const palette=new Map();
function face(batch,points,color,tex){
  const start=batch.v.length/3;
  if(!palette.has(color))palette.set(color,new T.Color(color).toArray().map(x=>Math.round(x*255)));
  const rgb=palette.get(color);
  for(const p of points){batch.v.push(...p);batch.c.push(...rgb)}
  for(let k=2;k<points.length;k++)batch.i.push(start,start+k-1,start+k);
  if(tex)batch.uv.push(...tex);
}

// Extend the actual marble mesh so reflection exclusion and world-space grout
// remain identical on both sides of the seam, in all four quality tiers.
function extendMarble(floor,tiles){
  const g=floor.geometry, base=g.attributes.position.count;
  for(const [name,old] of Object.entries(g.attributes)){
    const size=old.itemSize, n=tiles.v.length/3;
    const array=new old.array.constructor(old.array.length+size*n);
    array.set(old.array);
    const attr=new T.BufferAttribute(array,size,old.normalized);
    for(let j=0;j<n;j++){
      if(name==='position')attr.setXYZ(base+j,...tiles.v.slice(j*3,j*3+3));
      if(name==='normal')attr.setXYZ(base+j,0,1,0);
      if(name==='uv')attr.setXY(base+j,tiles.v[3*j],tiles.v[3*j+2]);
      if(name==='color')attr.setXYZW(base+j,1,1,1,1);
    }
    g.setAttribute(name,attr);
  }
  // Store the survey basis on each added strip, including mitred corners.
  const axis=new Float32Array((base+tiles.v.length/3)*2);
  axis.set(tiles.uv,base*2);
  g.setAttribute('course',new T.BufferAttribute(axis,2));
  g.setIndex([...g.index.array,...tiles.i.map(x=>x+base)]);
  g.computeBoundingBox();g.computeBoundingSphere();
}

function signs(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=768;
  const ctx=canvas.getContext('2d');
  ['男生宿舍','女生宿舍','男卫生间','女卫生间'].forEach((name,i)=>{
    const y=192*i;
    ctx.fillStyle=['#203d4d','#203d4d','#216078','#9e4b40'][i];ctx.fillRect(0,y,1024,192);
    ctx.strokeStyle=i<2?'#d4c598':'#ffffff88';ctx.lineWidth=3;ctx.strokeRect(10,y+10,1004,172);
    ctx.fillStyle=i<2?'#fff0c9':'white';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='600 112px sans-serif';
    Array.from(name).forEach((ch,j)=>ctx.fillText(ch,195+j*212,y+101));
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}

export function builder(){
  const tiles=buffers(),plates=buffers(),sections=new Map();
  let batch,base,fr;
  function use(name,f,y){
    if(!sections.has(name))sections.set(name,buffers());
    batch=sections.get(name);fr=f;base=y;
  }
  const world=([x,z],y)=>[x,base+y,z];
  const point=(u,v,y)=>world(fr.at(u,v),y);
  function slab(poly,low,high,color){
    const a=poly.map(p=>world(p,low)),b=poly.map((p,j)=>world(p,Array.isArray(high)?high[j]:high));
    face(batch,[...a].reverse(),color);face(batch,b,color);
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;face(batch,[a[j],a[k],b[k],b[j]],color);
    }
  }
  function box(l,r,s,t,y,h,color){slab(fr.rect(l,r,s,t),y,y+h,color)}
  function bar(u,v,y,U,V,Y,r,color){
    const p=new T.Vector3(...point(u,v,y)),q=new T.Vector3(...point(U,V,Y));
    const axis=q.clone().sub(p).normalize();
    const a=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();
    const b=axis.clone().cross(a);
    const corners=(origin)=>Array.from({length:6},(_,j)=>{
      const t=j*Math.PI/3;
      return origin.clone().addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t)).toArray();
    });
    const lo=corners(p),hi=corners(q);
    for(let i=0;i<6;i++){
      const j=(i+1)%6;face(batch,[lo[i],lo[j],hi[j],hi[i]],color);
    }
    face(batch,lo.reverse(),color);face(batch,hi,color);
  }
  function sign(id,u,v,y,w){
    const l=u-w/2,r=u+w/2,h=w*.1875, t=1-id/4-.003,b=t-.244;
    face(plates,[point(l,v,y),point(r,v,y),point(r,v,y+h),point(l,v,y+h)],0xffffff,[0,b,1,b,1,t,0,t]);
  }
  function tile(poly,y=.01){face(tiles,poly.map(p=>world(p,y)),0xffffff,poly.flatMap(()=>[fr.dx,fr.dz]))}
  function finish(scene,meshes){
    extendMarble(meshes.find(o=>o.name==='local:gallery-marble'),tiles);
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,side:T.DoubleSide});
    for(const [id,data] of [...sections,['signs',plates]]){
      if(!data.i.length)continue;
      const obj=new T.Mesh(geometry(data),id==='signs'?signs():stone);
      obj.name='local:access-'+id;obj.castShadow=id!=='signs';obj.receiveShadow=true;
      scene.add(obj);meshes.push(obj);
    }
  }
  return {use,box,bar,slab,tile,sign,finish};
}
