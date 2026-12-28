// The shipped GLBs batch many buildings into each material. Subtract only the
// convex prisms in the access plan; interpolation preserves the old surface UVs,
// normals and vertex tint. Work before both camera collision and spatial culling.
import * as T from './three.module.min.js';

export function prism(poly, bottom, top) {
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const center = poly.reduce(([x,z],[a,b])=>[x+a/poly.length,z+b/poly.length],[0,0]);
  const planes = poly.map(([x,z],i) => {
    const [u,v] = poly[(i+1)%poly.length];
    const a = v-z, b = x-u, c = -a*x-b*z;
    const s = Math.sign(a*center[0]+b*center[1]+c)/Math.hypot(a,b);
    return [a*s,0,b*s,c*s];
  });
  planes.push([0,1,0,-bottom],[0,-1,0,top]);
  return {x:Math.min(...xs), z:Math.min(...zs), X:Math.max(...xs), Z:Math.max(...zs), bottom,top,planes};
}

// Split a convex face by each half-space. Keep the outside fragments; discard
// only the final inside. Points contain xyz and all interpolated attributes.
function subtract(face, planes, output) {
  const start=output.length;
  for(const [a,b,c,d] of planes) {
    const inside=[], outside=[];
    let p=face.at(-1), k=a*p[0]+b*p[1]+c*p[2]+d;
    for(const q of face) {
      const l=a*q[0]+b*q[1]+c*q[2]+d;
      if((k<0)!==(l<0)){
        const f=k/(k-l), cross=p.map((v,i)=>v+(q[i]-v)*f);
        inside.push(cross);outside.push(cross);
      }
      (l<0 ? outside : inside).push(q);
      p=q;k=l;
    }
    if(inside.length<3){output.length=start;return false}
    if(outside.length>=3)output.push(outside);
    face=inside;
  }
  return true;
}

export function openShell(scene,meshes,cuts) {
  const added=[];
  for(const obj of meshes){
    if(obj.isInstancedMesh || obj.name.startsWith('screen'))continue;
    const g=obj.geometry, pos=g.attributes.position.array, index=g.index.array;
    const {min,max}=g.boundingBox;
    const nearby=cuts.filter(r=>max.x>=r.x&&min.x<=r.X&&max.z>=r.z&&min.z<=r.Z&&max.y>=r.bottom&&min.y<=r.top);
    if(!nearby.length)continue;
    const attrs=Object.entries(g.attributes), values=attrs.map(()=>[]), indices=[];
    const vertex=i=>attrs.flatMap(([,attr])=>Array.from({length:attr.itemSize},(_,k)=>attr.getComponent(i,k)));
    for(let i=0;i<index.length;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
      const x=Math.min(pos[a],pos[b],pos[c]), X=Math.max(pos[a],pos[b],pos[c]);
      const z=Math.min(pos[a+2],pos[b+2],pos[c+2]), Z=Math.max(pos[a+2],pos[b+2],pos[c+2]);
      const y=Math.min(pos[a+1],pos[b+1],pos[c+1]), Y=Math.max(pos[a+1],pos[b+1],pos[c+1]);
      let fragments=null,changed=false;
      for(const r of nearby){
        if(X<r.x||x>r.X||Z<r.z||z>r.Z||y>r.top||Y<r.bottom)continue;
        fragments??=[[vertex(index[i]),vertex(index[i+1]),vertex(index[i+2])]];
        const next=[];
        for(const face of fragments){
          if(subtract(face,r.planes,next))changed=true;
          else next.push(face);
        }
        fragments=next;if(!next.length)break;
      }
      if(!changed)continue;
      // Preserve the exact index offsets of the worker's visibility groups.
      index[i+1]=index[i+2]=index[i];
      for(const poly of fragments){
        const base=values[0].length/3;
        for(let j=2;j<poly.length;j++)indices.push(base,base+j-1,base+j);
        for(const p of poly){
          let offset=0;
          attrs.forEach(([,attr],k)=>{
            for(let j=0;j<attr.itemSize;j++)values[k].push(p[offset++]);
          });
        }
      }
    }
    if(!indices.length)continue;
    const patch=new T.BufferGeometry();
    attrs.forEach(([key,attr],i)=>patch.setAttribute(key,new T.Float32BufferAttribute(values[i],attr.itemSize)));
    patch.setIndex(indices);patch.computeBoundingBox();patch.computeBoundingSphere();
    const m=new T.Mesh(patch,obj.material);
    m.name='cut:'+obj.name;m.castShadow=obj.castShadow;m.receiveShadow=obj.receiveShadow;
    scene.add(m);added.push(m);
  }
  meshes.push(...added);
}
