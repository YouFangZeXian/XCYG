import * as T from './three.module.min.js';
import {rng,uniform} from './daylight.js?v=1224';
// Distance field from the two approved shoreline polygons, including corners. No invented bathymetry.
function shoreDistance(polys){
 const N=512, d=new Float32Array(N*N).fill(6),scale=160/N;
 for(const p of polys)for(let j=0;j<p.length;j++){
  let [a,b]=p[j],[u,v]=p[(j+1)%p.length];a-=57;u-=57;b+=31;v+=31;const dx=u-a,dz=v-b,len=dx*dx+dz*dz||1;
  for(let z=Math.max(0,Math.floor((Math.min(b,v)-6)/scale));z<Math.min(N,(Math.max(b,v)+6)/scale);z++)for(let x=Math.max(0,Math.floor((Math.min(a,u)-6)/scale));x<Math.min(N,(Math.max(a,u)+6)/scale);x++){
   const rx=(x+.5)*scale-a,rz=(z+.5)*scale-b,t=Math.min(1,Math.max(0,(rx*dx+rz*dz)/len));d[z*N+x]=Math.min(d[z*N+x],Math.hypot(rx-dx*t,rz-dz*t));
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(d,f=>f*42.5),N,N,T.RedFormat);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function inPoly(x,z,poly){
 let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,c]=poly[i],[u,v]=poly[j];if((c>z)!==(v>z)&&x<(u-a)*(z-c)/(v-c)+a)b=!b;
 }return b;
}
function clearance(x,z,polys){
 if(!polys.some(p=>inPoly(x,z,p)))return -1;
 let best=99;
 for(const p of polys)for(let i=0;i<p.length;i++){
  const [a,b]=p[i],[u,v]=p[(i+1)%p.length],dx=u-a,dz=v-b,len=dx*dx+dz*dz||1;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len));
  best=Math.min(best,Math.hypot(x-a-dx*t,z-b-dz*t));
 }
 return best;
}
function koiBody(){
 const rings=[[0.42,0.0,0.026],[0.34,0.068,0.062],[0.18,0.106,0.084],[0.01,0.094,0.080],[-0.15,0.058,0.058],[-0.29,0.022,0.032]];
 const pos=[],idx=[];
 for(const [z,w,h] of rings){
  pos.push(-w,0.008,z, -w*0.62,h*0.76,z, 0,h,z, w*0.62,h*0.76,z, w,0.008,z);
 }
 for(let r=0;r<rings.length-1;r++){
  const a=r*5,b=a+5;
  for(let k=0;k<4;k++)idx.push(a+k,b+k,b+k+1, a+k,b+k+1,a+k+1);
 }
 const t0=pos.length/3;
 pos.push(
  0,0.022,-0.28, -0.145,0.024,-0.57, 0,0.020,-0.45, 0.145,0.024,-0.57,
  -0.088,0.018,0.20, -0.205,0.012,0.03, -0.082,0.014,0.01,
   0.088,0.018,0.20,  0.082,0.014,0.01,  0.205,0.012,0.03
 );
 idx.push(t0,t0+1,t0+2, t0,t0+2,t0+3, t0+4,t0+5,t0+6, t0+7,t0+8,t0+9);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
const koiOrbitGLSL=`
 vec2 koiPos(vec4 orb,vec4 sp,float t,out vec2 fwd,out vec2 rgt){
  float a=sp.x+t*sp.y;
  float ca=cos(a),sa=sin(a),c2=cos(2.*a),s2=sin(2.*a);
  vec2 p=orb.xy+vec2(orb.z*(ca+.18*s2),orb.w*(sa+.15*c2));
  vec2 d=vec2(orb.z*(-sa+.36*c2),orb.w*(ca-.30*s2))*sp.y;
  fwd=normalize(d+vec2(1e-5,0.));rgt=vec2(fwd.y,-fwd.x);return p;
 }`;
const koiVert=`attribute vec4 aOrbit,aSpec;uniform float time,surface;
varying vec3 vLocal,vWorld,vNorm;varying float vSeed;${koiOrbitGLSL}
void main(){
 vec2 fwd,rgt;vec2 center=koiPos(aOrbit,aSpec,time,fwd,rgt);
 float tail=clamp((.26-position.z)/.84,0.,1.);
 float sway=sin(time*(4.4+abs(aSpec.y)*5.5)+aSpec.x*7.-position.z*5.8)*(.012+.145*tail*tail);
 vec3 loc=vec3(position.x+sway,position.y,position.z)*aSpec.z;
 vec3 wp=vec3(center.x,surface+.011+loc.y,center.y);wp.xz+=rgt*loc.x+fwd*loc.z;
 vLocal=position;vWorld=wp;vSeed=aSpec.w;
 vNorm=normalize(vec3(rgt.x*normal.x+fwd.x*normal.z,normal.y,rgt.y*normal.x+fwd.y*normal.z));
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const koiFrag=`uniform float time,evening,night;uniform vec3 solar;uniform sampler2D wave;
varying vec3 vLocal,vWorld,vNorm;varying float vSeed;
float patchN(vec2 p){return sin(p.x*9.5+vSeed*17.)*cos(p.y*7.3-vSeed*11.)+0.5*sin((p.x+p.y)*14.+vSeed*23.);}
void main(){
 vec3 V=normalize(cameraPosition-vWorld);
 float ndv=clamp(V.y,0.,1.);
 bool isFin=vLocal.z<-.275||abs(vLocal.x)>.107;
 float kind=fract(vSeed*3.713);
 vec3 vermilion=vec3(.93,.22,.05);
 vec3 gold=vec3(.98,.64,.10);
 vec3 ivory=vec3(.96,.94,.89);
 vec3 ink=vec3(.11,.10,.11);
 float pat=patchN(vLocal.xz*1.45);
 vec3 body=kind<.34?mix(ivory,vermilion,smoothstep(-.08,.26,pat))
  :kind<.64?mix(vermilion,gold,smoothstep(-.35,.45,vLocal.z+.2*pat))
  :kind<.84?mix(gold,vec3(1.,.82,.32),smoothstep(-.2,.35,vLocal.y*6.+pat*.25))
  :mix(mix(ivory,vermilion,smoothstep(-.05,.3,pat)),ink,smoothstep(.65,.92,-pat));
 if(isFin)body=mix(body,ivory,.48);
 float diff=.64+.36*max(0.,dot(vNorm,normalize(solar+vec3(0.,.65,0.))));
 vec2 rip=texture2D(wave,vWorld.xz*.16+time*vec2(.02,-.024)).rg-.5;
 float caustic=.92+.28*clamp(rip.x+rip.y+.5,0.,1.);
 vec3 lit=body*1.28*diff*caustic;
 lit*=mix(vec3(1.,.98,.95),vec3(1.08,.82,.58),evening);
 lit*=mix(1.,.30,night);
 vec3 waterTint=mix(vec3(.07,.21,.20),vec3(.04,.09,.12),max(evening*.5,night));
 float submerge=mix(.34,.05,smoothstep(.04,.46,ndv));
 vec3 col=mix(lit,waterTint,submerge);
 float alpha=(isFin?.76:.97)*mix(.62,.98,smoothstep(.02,.32,ndv));
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const shadowVert=`attribute vec4 aOrbit,aSpec;uniform float time,surface;uniform vec3 solar;
varying vec2 vUv;varying vec3 vWorld;${koiOrbitGLSL}
void main(){
 vec2 fwd,rgt;vec2 center=koiPos(aOrbit,aSpec,time,fwd,rgt);
 vec2 shift=-normalize(solar.xz+vec2(1e-4))*0.15*aSpec.z;
 vec2 loc=position.xz*aSpec.z;
 vec3 wp=vec3(center.x+shift.x,surface+.004,center.y+shift.y);wp.xz+=rgt*loc.x+fwd*loc.y;
 vUv=uv*2.-1.;vWorld=wp;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const shadowFrag=`uniform float night;varying vec2 vUv;varying vec3 vWorld;
void main(){
 float d=dot(vUv*vec2(1.45,.95),vUv*vec2(1.45,.95));
 float ndv=clamp(normalize(cameraPosition-vWorld).y,0.,1.);
 float a=exp(-d*3.2)*.38*mix(.25,1.,smoothstep(.05,.45,ndv))*(1.-.65*night);
 if(a<.01)discard;
 gl_FragColor=vec4(0.01,0.04,0.04,a);
}`;
function buildKoi(scene,day,nav,surface,wave,tier){
 const rand=rng(20261224),orbits=[],specs=[];
 const hotspots=[
  [148,14],[152,8],[145,4],[156,14],[158,6],[140,2],[150,-5],[136,-6],[164,18],
  [147,1],[156,21],[160,6],[138,-8],[168,17],[152,18],[142,10],[154,1],
  [110,84],[104,80],[158,76],[166,68],[90,38],[89,55],[170,45],[146,18],
  ...nav.pads.map(([x,z])=>[x,z])
 ];
 const target=(tier.lite?48:136)*4;
 for(let pass=0;pass<6&&orbits.length<target;pass++){
  for(const [hx,hz] of hotspots){
   if(orbits.length>=target)break;
   const cx=hx+(rand()-.5)*6.2,cz=hz+(rand()-.5)*6.2;
   if(Math.hypot(cx-127.63,cz-48.71)<29.2)continue;
   const rx=1.2+rand()*2.8,rz=1.0+rand()*2.5;
   let ok=true;
   for(let k=0;k<16;k++){
    const a=k*Math.PI/8;
    const px=cx+rx*(Math.cos(a)+.18*Math.sin(2*a));
    const pz=cz+rz*(Math.sin(a)+.15*Math.cos(2*a));
    if(clearance(px,pz,nav.water)<1.0||Math.hypot(px-127.63,pz-48.71)<27.5){ok=false;break}
   }
   if(!ok)continue;
   const dir=rand()<.5?1:-1;
   orbits.push(cx,cz,rx,rz);
   specs.push(rand()*Math.PI*2,dir*(.15+rand()*.19),.58+rand()*.34,rand());
  }
 }
 const count=orbits.length/4;if(!count)return [];
 const oa=new T.InstancedBufferAttribute(new Float32Array(orbits),4);
 const sa=new T.InstancedBufferAttribute(new Float32Array(specs),4);
 const sg=new T.PlaneGeometry(.38,1.02).rotateX(-Math.PI/2);
 sg.setAttribute('aOrbit',oa);sg.setAttribute('aSpec',sa);
 const sm=new T.InstancedMesh(sg,new T.ShaderMaterial({vertexShader:shadowVert,fragmentShader:shadowFrag,transparent:true,depthWrite:false,uniforms:{time:day.clock,surface:uniform(surface),solar:day.solar,night:day.night}}),count);
 sm.frustumCulled=false;sm.renderOrder=2;sm.userData.noProbe=true;sm.name='池中锦鲤影';
 const fg=koiBody();fg.setAttribute('aOrbit',oa);fg.setAttribute('aSpec',sa);
 const fm=new T.InstancedMesh(fg,new T.ShaderMaterial({vertexShader:koiVert,fragmentShader:koiFrag,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:day.clock,surface:uniform(surface),solar:day.solar,evening:day.evening,night:day.night,wave:uniform(wave)}}),count);
 fm.frustumCulled=false;fm.renderOrder=3;fm.userData.noProbe=true;fm.name='池中锦鲤';
 scene.add(sm,fm);return [sm,fm];
}
const vert=`uniform mat4 projector;varying vec3 world;varying vec4 image;
void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;image=projector*p;gl_Position=projectionMatrix*viewMatrix*p;}`;

// Enhanced lake water shader: planar mirror + shoreline caustics + soft edge meniscus + raindrop rings.
const frag=`uniform float time,evening,night,overcast,rain,valid;uniform vec3 solar;uniform sampler2D wave,shore,mirrorTex;uniform samplerCube probe;
varying vec3 world;varying vec4 image;
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rainRings(vec2 p,float t){
 vec2 cell=floor(p*.72),f=fract(p*.72)-.5;
 float h=hash21(cell);
 float age=fract(t*.92+h);
 float r=length(f-(vec2(hash21(cell+3.1),hash21(cell+7.4))-.5)*.45);
 float ring=sin((r-age*.46)*38.)*exp(-r*10.)*(1.-age)*smoothstep(.0,.06,age);
 return ring;
}
void main(){
 vec2 p=world.xz;vec3 V=normalize(cameraPosition-world);
 vec2 a=texture2D(wave,p*vec2(.095,.185)+time*vec2(.021,-.027)).rg-.5;
 vec2 b=texture2D(wave,mat2(.78,.62,-.62,.78)*p*.226+time*vec2(-.027,-.019)).rg-.5;
 vec2 c=texture2D(wave,mat2(.57,-.82,.82,.57)*p*.065+time*vec2(.013,.018)).rg-.5;
 vec2 ripple=(a+.58*b+.82*c)*(1.+.35*rain);
 float depth=texture2D(shore,(p-vec2(57.,-31.))/160.).r;
 float drop=rain>.05?(rainRings(p,time)+.65*rainRings(p*1.41+13.7,time*1.18))*rain:0.;
 vec3 N=normalize(vec3(ripple.x*.42+drop*.28,1.,ripple.y*.32+drop*.24));
 vec3 R=reflect(-V,N);
 float ndv=clamp(dot(V,N),0.,1.);float fresnel=.055+.945*pow(1.-ndv,4.5);
 vec2 uv=.5+.5*image.xy/max(.001,image.w);
 uv+=ripple*vec2(.031,.095)*(.38+.62*smoothstep(.0,.14,depth))+vec2(drop*.008);
 vec2 edge=smoothstep(vec2(0.),vec2(.032),min(uv,1.-uv));
 vec3 reflected=mix(textureCube(probe,R).rgb,texture2D(mirrorTex,clamp(uv,.001,.999)).rgb,edge.x*edge.y*valid);
 vec3 deep=mix(vec3(.012,.059,.057),vec3(.015,.043,.051),evening);
 deep=mix(deep,vec3(.018,.040,.052),max(overcast*.5,night));
 vec3 shallow=mix(vec3(.153,.226,.164)*(.86-.29*evening),vec3(.095,.135,.132),max(overcast*.55,night*.75));
 vec3 pool=mix(shallow,deep,smoothstep(.0,.73,depth));
 // Subtle shallow-water sunlight caustics near stone steps and shore
 float caust=pow(clamp(.55+a.x*1.2-b.y*1.1,0.,1.),3.4)*(1.-smoothstep(.04,.42,depth))*(1.-.78*overcast)*(1.-.85*night);
 pool+=vec3(.11,.15,.10)*caust;
 vec3 col=mix(pool,reflected*vec3(.83,.95,.96),clamp(.24+.66*fresnel,0.,.966));
 col*=.64+.36*smoothstep(.0,.108,depth);
 col+=vec3(.046,.048,.035)*(a.x+b.y);
 // Soft organic shoreline contact foam / meniscus
 float foam=smoothstep(.058,.006,depth)*smoothstep(.15,.72,.5+a.x+b.y*.7)*(1.-.55*night);
 col=mix(col,mix(vec3(.78,.86,.86),vec3(.92,.78,.66),evening*.6),foam*.24);
 // Raindrop highlight glints
 col+=vec3(.18,.22,.25)*max(0.,drop)*rain*(1.-.55*night);
 // Shadow of the source cylinder rejects impossible sun sparkles behind the opaque rotunda.
 vec2 toAxis=vec2(127.63,48.71)-p;vec2 azimuth=normalize(solar.xz);
 float t=clamp(dot(toAxis,azimuth),0.,(30.14-world.y)*length(solar.xz)/max(solar.y,.001));
 float lit=smoothstep(25.3,26.2,length(toAxis-azimuth*t));
 col*=mix(.81,1.,lit);
 float glint=max(0.,dot(solar,R));
 col+=lit*(1.-.82*overcast)*(1.-.75*night)*vec3(1.,.81,.48)*(pow(glint,1000.)*3.8+.16*pow(glint,90.));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function basin(renderer,scene,meshes,day,nav,tier){
 const lake=meshes.find(o=>o.name==='local:lake'),surface=nav.H+.038;
 // Avoid allocating an unused planar reflection RT in lite mode to save GPU VRAM.
 const dummyTex=tier.lite?new T.DataTexture(new Uint8Array([0,0,0,255]),1,1):null;
 if(dummyTex)dummyTex.needsUpdate=true;
 const target=tier.lite?null:new T.WebGLRenderTarget(tier.mirror,Math.floor(tier.mirror*.67),{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});
 const reflection=new T.PerspectiveCamera(),proj=new T.Matrix4(),valid=uniform(0),eye=new T.Vector3(),look=new T.Vector3(),p=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),frustum=new T.Frustum(),pv=new T.Matrix4();
 const wave=lake.material.normalMap;wave.anisotropy=2;
 lake.userData.noProbe=true;lake.castShadow=false;lake.receiveShadow=false;
 lake.material=new T.ShaderMaterial({
  vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,
  uniforms:{
   projector:uniform(proj),solar:day.solar,evening:day.evening,night:day.night,
   overcast:day.overcast??uniform(0),rain:day.rain??uniform(0),time:day.clock,
   probe:day.probe,mirrorTex:uniform(target?target.texture:dummyTex),
   wave:uniform(wave),shore:uniform(shoreDistance(nav.water)),valid
  }
 });
 const koi=buildKoi(scene,day,nav,surface,wave,tier);
 const seen=new T.Matrix4();let last=-Infinity,captures=0;
 function render(camera,now,force){
  const showKoi=!camera.isOrthographicCamera&&camera.position.y>surface+.04&&camera.position.y<95;
  for(const k of koi)k.visible=showKoi;
  if(tier.lite||!target||camera.isOrthographicCamera||camera.position.y<surface+.04){valid.value=0;return false}
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
  if(!frustum.intersectsObject(lake))return false;
  const changed=!seen.equals(pv);
  if(!force&&valid.value&&(!changed&&now-last<1200||changed&&now-last<1000/Math.min(tier.hz,12)))return true;
  eye.copy(camera.position);eye.y=surface*2-eye.y;camera.getWorldDirection(look);look.y*=-1;look.add(eye);
  reflection.position.copy(eye);reflection.up.set(0,1,0).applyQuaternion(camera.quaternion);reflection.up.y*=-1;reflection.lookAt(look);reflection.fov=camera.fov;reflection.aspect=camera.aspect;reflection.zoom=camera.zoom;reflection.near=camera.near;reflection.far=360;reflection.updateMatrixWorld();reflection.updateProjectionMatrix();
  p.normal.set(0,1,0);p.constant=-surface+.006;p.applyMatrix4(reflection.matrixWorldInverse);clip.set(p.normal.x,p.normal.y,p.normal.z,p.constant);
  const e=reflection.projectionMatrix.elements;e[0]*=.89;e[5]*=.89;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
  reflection.projectionMatrixInverse.copy(reflection.projectionMatrix).invert();proj.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse);
  const previous=renderer.getRenderTarget();lake.visible=false;for(const k of koi)k.visible=false;
  try{renderer.setRenderTarget(target);renderer.render(scene,reflection);valid.value=1;seen.copy(pv);last=now;captures++}finally{renderer.setRenderTarget(previous);lake.visible=true;for(const k of koi)k.visible=showKoi}
  return true;
 }
 return {render,get captures(){return captures}};
}
