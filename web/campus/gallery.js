import * as T from './three.module.min.js';
import {rng,uniform} from './daylight.js?v=1223';

// The smudges are in wall space, not a billboard. Several hundred broken
// arcs overlap the broad vertex-colour wear retained in the offline model.
function handWear(){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=768;
 const c=canvas.getContext('2d'),random=rng(1222);
 c.fillStyle='white';c.fillRect(0,0,1536,768);c.lineCap='round';
 c.translate(768,768);c.scale(420,-420);
 for(const cx of [-.36,.44]){
  for(let i=0;i<1050;i++){
   const x=cx+(random()+random()-1)*(cx<0?.301:.24),y=(cx<0?.927:.902)+(random()+random()-1)*.238;
   const r=.025+random()*.205,angle=random()*6.28;
   c.strokeStyle=`rgba(56,53,49,${.014+random()*.056})`;c.lineWidth=.001+random()**3*.011;
   c.beginPath();c.ellipse(x,y,r,r*(.71+random()*.6),random()*3,angle,angle+.28+random()*2.35);c.stroke();
  }
  for(let i=0;i<140;i++){
   const x=cx+(random()-.45)*.58,y=1.05+(random()-.5)*.55;
   c.strokeStyle=`rgba(66,64,59,${random()*.22})`;c.lineWidth=.0009+random()*.0017;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*.07,y+.03+random()*.128);c.stroke();
  }
  const g=c.createRadialGradient(cx+.023,1.295,.068,cx+.05,1.291,.315);
  g.addColorStop(0,'#3a3835b5');g.addColorStop(.52,'#403d3b70');g.addColorStop(1,'#403d3b00');
  c.fillStyle=g;c.fillRect(cx-.34,.95,.75,.7);
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function detail(mat,body){
 mat.customProgramCacheKey=()=>mat.name+'-gallery22';
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 hallP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhallP=position;');
  s.fragmentShader='varying vec3 hallP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{${body}}\n#include <opaque_fragment>`);
 };
}
export function galleryFinish(renderer,scene,meshes,nav,tier){
 const floor=meshes.find(o=>o.material.name==='gallery-marble');
 if(!floor)return ()=>{};
 for(const o of meshes){
  const mat=o.material;
  // The older granite landing under the new marble still uses world X/Z.
  // Reproject only the horizontal faces of the skew teaching stairs.
  if(mat.name==='granite-tread'){
   const {position:p,normal:n,uv}=o.geometry.attributes;
   const {origin:[ox,oz],u,v}=nav.galleryFrame;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    if(Math.abs(n.getY(i))<.92||p.getY(i)<8)continue;
    const north=x>89&&x<106&&z>175&&z<195;
    const south=x>15&&x<31&&z>236&&z<251;
    const meeting=x> -17&&x< -3&&z>176&&z<192;
    if(!north&&!south&&!meeting)continue;
    const dx=x-ox,dz=z-oz;
    uv.setXY(i,(dx*u[0]+dz*u[1])/2.4,(dx*v[0]+dz*v[1])/2.4);
   }
   uv.needsUpdate=true;
  }
  if(mat.name==='exit-mark')mat.emissive.setRGB(.58,.83,.6);
  if(mat.name==='landing-light')mat.emissive.setRGB(.43,.465,.47);
  if(mat.name==='call-wall'){
   mat.map=handWear();const {position,uv}=o.geometry.attributes;
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(position.getZ(i)-244.34)*420/1536,(position.getY(i)-8.32)*420/768);
   uv.needsUpdate=true;
  }
  if(mat.name==='gallery-ceiling')detail(mat,`
   vec2 p=hallP.xz-vec2(31.51,243.55);
   if(hallP.x<90.)p=vec2(dot(p,vec2(-.872068,.489385)),dot(p,vec2(-.489385,-.872068)));
   vec2 t=p/.6,aa=max(fwidth(t),vec2(.0001));
   vec2 seam=(1.-smoothstep(.001-aa*.65,.001+aa*.65,.5-abs(fract(t)-.5)))*min(vec2(1.),vec2(.005)/aa);
   outgoingLight*=1.-.32*max(seam.x,seam.y);
  `);
  if(mat.name==='wood-door')detail(mat,`
   float v=hallP.y;float g=v*180.+sin(hallP.x*22.+hallP.z*22.);
   outgoingLight*=.985+.015*sin(g)/(1.+fwidth(g));
  `);
  if(mat.name==='corridor-bin-blue'||mat.name==='corridor-bin-pale'||mat.name==='corridor-bin-lid')detail(mat,`
   float lvl=fract((hallP.y-8.172)/.336);
   float books=smoothstep(.08,.24,lvl)*(1.-smoothstep(.72,.88,lvl));
   outgoingLight*=mix(vec3(1.06,1.08,1.10),vec3(.84,.91,.97),books*.42);
  `);
  if(mat.name==='hall-smoke')detail(mat,`
   float level=mod(hallP.y-8.16,3.5);
   outgoingLight*=.64+.68*smoothstep(2.28,2.96,level);
  `);
 }
 // One local, clipped mirror for the current storey, not one camera per tile.
 const w=tier.lite?2:Math.min(640,tier.mirror),rt=new T.WebGLRenderTarget(w,Math.round(w*.62),{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const cam=new T.PerspectiveCamera(),view=new T.Matrix4(),old=new T.Matrix4(),proj=new T.Matrix4();
 const target=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
 const level=uniform(-100),mirror=uniform(rt.texture),projector=uniform(proj);
 const mat=floor.material;floor.castShadow=false;floor.userData.noProbe=true;
 mat.customProgramCacheKey=()=> 'gallery-marble22';
 mat.onBeforeCompile=s=>{
  if(tier.lite)s.defines.HALL_SOFT_LIGHT=1;
  Object.assign(s.uniforms,{hallLevel:level,hallMirror:mirror,hallVP:projector});
  s.vertexShader='attribute vec2 course; varying vec2 hallAxis; varying vec3 hallP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhallP=position;hallAxis=course;');
  s.fragmentShader=`varying vec2 hallAxis; varying vec3 hallP;uniform float hallLevel;uniform sampler2D hallMirror;uniform mat4 hallVP;
   float stoneHash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
   float stoneNoise(vec2 p){
    vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(stoneHash(i),stoneHash(i+vec2(1,0)),a.x),mix(stoneHash(i+vec2(0,1)),stoneHash(i+1.),a.x),a.y);
   }\n`+s.fragmentShader.replace('#include <opaque_fragment>',`{
    vec2 p=hallP.xz;
    vec2 s=p-vec2(31.51,243.55);
    vec2 wing=vec2(dot(s,vec2(-.872068,.489385)),dot(s,vec2(-.489385,-.872068)));
    if(dot(hallAxis,hallAxis)>.5){
      p=vec2(dot(p,hallAxis),dot(p,vec2(hallAxis.y,-hallAxis.x)));
    }else if(wing.x>-.002||wing.y>66.&&wing.x>-1.08)p=wing;
    vec2 m=p/.8,edge=.5-abs(fract(m)-.5),aa=max(fwidth(m),vec2(.0001));
    vec2 seam=1.-smoothstep(.002-aa*.55,.002+aa*.55,edge);
    seam*=min(vec2(1.),vec2(.007)/aa);
    float gap=max(seam.x,seam.y);
    float sampleID=stoneHash(floor(m));
    vec2 g=p+sampleID*83.;g.x+=g.y*.43;
    float cloud=stoneNoise(g*2.9)+.32*stoneNoise(g*8.)+.15*stoneNoise(g*23.)+.061*stoneNoise(g*63.);
    float vein=1.-smoothstep(.002,.029,abs(cloud-.7));
    outgoingLight*=vec3(1.07,1.01,.935)*(.945+.056*sampleID+.055*cloud-.046*vein);
    #ifdef HALL_SOFT_LIGHT
    // Broad grazing sheen, no secondary scene pass and no mirror sampling.
    float skim=1.-abs(normalize(cameraPosition-hallP).y);
    outgoingLight*=1.+.24*skim*skim;
    #else
    if(abs(hallP.y-hallLevel)<.025){
     vec4 h=hallVP*vec4(hallP,1.);vec2 st=h.xy/max(h.w,.0001)*.5+.5;
     vec2 fall=smoothstep(vec2(.0),vec2(.042),min(st,1.-st));
     float grazing=1.-abs(normalize(cameraPosition-hallP).y);
     vec3 col=texture2D(hallMirror,st+vec2(0.,.0011*(cloud-.7)),1.12).rgb;
     outgoingLight=mix(outgoingLight,col,fall.x*fall.y*(.085+.53*pow(grazing,2.4)));
    }
    #endif
    outgoingLight*=1.-.54*gap;
   }\n#include <opaque_fragment>`);
 };
 const f=nav.galleryFrame;let last=-Infinity;
 return (camera,now,force)=>{
  const {x,y,z}=camera.position,dx=x-f.origin[0],dz=z-f.origin[1];
  const u=dx*f.u[0]+dz*f.u[1],v=dx*f.v[0]+dz*f.v[1];
  const inside=(u>-4&&u<6&&v>-10&&v<77)||(x>99&&x<106&&z>197&&z<247)||(x>24&&x<101.5&&z>235&&z<244);
  if(!inside||camera.isOrthographicCamera||y<8.54||y>25.4||tier.lite){level.value=-100;return}
  const k=Math.max(0,Math.floor((y-nav.H)/3.5));const height=nav.H+(k?3.5*k:x>90?.16:.18)+.01;
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(height===level.value&&!force&&now-last<(old.equals(view)?1000:tier.dpr<1.5?220:130))return;
  cam.position.copy(camera.position);cam.position.y=2*height-y;
  camera.getWorldDirection(target);target.y*=-1;target.add(cam.position);
  cam.up.set(0,1,0).applyQuaternion(camera.quaternion);cam.up.y*=-1;
  cam.lookAt(target);cam.fov=camera.fov;cam.aspect=camera.aspect;cam.zoom=camera.zoom;cam.near=camera.near;cam.far=140;cam.updateMatrixWorld();cam.updateProjectionMatrix();
  plane.normal.set(0,1,0);plane.constant=-height-.008;plane.applyMatrix4(cam.matrixWorldInverse);
  clip.set(...plane.normal,plane.constant);const e=cam.projectionMatrix.elements;e[0]*=.88;e[5]*=.88;
  q.set(Math.sign(clip.x)/e[0],Math.sign(clip.y)/e[5],-1,(1+e[10])/e[14]);
  clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=1+clip.z;e[14]=clip.w;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const prev=renderer.getRenderTarget(),visible=floor.visible;floor.visible=false;
  try{renderer.setRenderTarget(rt);renderer.render(scene,cam);level.value=height;old.copy(view);last=now}
  finally{renderer.setRenderTarget(prev);floor.visible=visible}
 };
}
