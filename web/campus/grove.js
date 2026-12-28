import * as T from './three.module.min.js';
import {rng,uniform} from './daylight.js?v=1224';
const pi=Math.PI,tau=pi*2,V=T.Vector3;

// Procedural ez-tree inspired foliage atlases:
// 1) Ginkgo biloba (银杏) fan-shaped bilobed leaves in spur-shoot rosettes for the Gate-to-Library central axis.
// 2) Lush evergreen broadleaf sprays (香樟/桂花类绿树) for the rest of the campus (no cherry or London plane).
// Leave transparent margins even for outlying twig tips, including mip levels.
function finishSpray(c,ctx){
 ctx.globalCompositeOperation='destination-in';
 const mask=ctx.createRadialGradient(256,256,171,256,256,250);
 mask.addColorStop(0,'white');mask.addColorStop(1,'transparent');
 ctx.fillStyle=mask;ctx.fillRect(0,0,512,512);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function ginkgoSpray(){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),rand=rng(202609);
 function drawFan(x,y,ang,len,tone){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  // Slender petiole (leaf stalk)
  ctx.strokeStyle='#8f7d36';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len*.34,0);ctx.stroke();
  // Characteristic bilobed fan blade with central notch (natural golden-amber & sunlit tip gradient)
  const s=len*.30,e=len*1.12,w=len*.62;
  const g=ctx.createLinearGradient(s,0,e,0);
  g.addColorStop(0,`hsl(${47+tone*14} ${68+tone*12}% ${39+tone*8}%)`);
  g.addColorStop(.52,`hsl(${43+tone*10} ${84+tone*8}% ${52+tone*10}%)`);
  g.addColorStop(1,`hsl(${39+tone*8} ${90}% ${61+tone*11}%)`);
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(s,0);
  ctx.quadraticCurveTo(s+(e-s)*.42,-w*.64,e,-w*.84);
  ctx.quadraticCurveTo(e+len*.09,-w*.36,e-len*.08,-w*.06);
  ctx.lineTo(e-len*.19,0);
  ctx.lineTo(e-len*.08,w*.06);
  ctx.quadraticCurveTo(e+len*.09,w*.36,e,w*.84);
  ctx.quadraticCurveTo(s+(e-s)*.42,w*.64,s,0);
  ctx.closePath();ctx.fill();
  // Subtle radiating fan veins
  ctx.strokeStyle=`rgba(138,98,20,${.26+.14*rand()})`;ctx.lineWidth=.85;
  for(let v=-2;v<=2;v++){
   ctx.beginPath();ctx.moveTo(s+len*.08,0);ctx.lineTo(e-len*.06,v*w*.28);ctx.stroke();
  }
  ctx.restore();
 }
 // 1. Dense inner-core overlapping leaves (darker golden-olive shade) so foliage clusters never look hollow
 for(let i=0;i<44;i++){
  const a=rand()*tau,rad=Math.sqrt(rand())*112;
  drawFan(256+Math.cos(a)*rad,256+Math.sin(a)*rad,a+(rand()-.5)*1.4,19+rand()*17,rand()*.55);
 }
 function twig(x,y,d,len,k){
  const u=x+Math.cos(d)*len,v=y+Math.sin(d)*len;
  if(k>0){
   ctx.lineWidth=.65+k*.48;ctx.strokeStyle='#635337';ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
   const mx=(x+u)*.5,my=(y+v)*.5;
   for(let s=0;s<(k===3?5:4);s++)drawFan(mx+(rand()-.5)*22,my+(rand()-.5)*22,d+(rand()-.5)*2.6,17+rand()*16,rand());
   for(let i=-1;i<=1;i++){
    if(i===0&&k===3)continue;
    twig(u,v,d+i*(.35+.38*rand())+.18*(rand()-.5),len*(.60+.22*rand()),k-1);
   }
  }else{
   for(let j=0;j<6;j++){
    const a=d+(j-2.5)*.56+(rand()-.5)*.45;
    drawFan(u+(rand()-.5)*28,v+(rand()-.5)*28,a,16+rand()*17,.25+.75*rand());
   }
  }
 }
 for(let k=0;k<8;k++)twig(256+(rand()-.5)*16,256+(rand()-.5)*16,k*tau/8+(rand()-.5)*.32,44+rand()*24,3);
 // 2. Sunlit foreground leaf rosettes scattered across the inner-mid canopy for volumetric depth
 for(let i=0;i<36;i++){
  const a=rand()*tau,rad=12+Math.sqrt(rand())*132;
  drawFan(256+Math.cos(a)*rad,256+Math.sin(a)*rad,a+(rand()-.5)*1.8,18+rand()*15,.38+.62*rand());
 }
 return finishSpray(c,ctx);
}

// Delicate fallen ginkgo fan-leaf cluster texture (replaces flat hexagonal specks on plazas & lawns).
function fallenGinkgoTex(){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),rand=rng(20261224);
 for(let i=0;i<7;i++){
  const a=rand()*tau,d=16+rand()*74,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d;
  const rot=rand()*tau,len=28+rand()*20,tone=rand();
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  ctx.strokeStyle='#7a6328';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(-len*.42,0);ctx.lineTo(0,0);ctx.stroke();
  const w=len*.68;
  const g=ctx.createLinearGradient(0,0,len,0);
  g.addColorStop(0,`hsl(${44+tone*10} 68% ${40+tone*8}%)`);
  g.addColorStop(.6,`hsl(${41+tone*8} 82% ${52+tone*10}%)`);
  g.addColorStop(1,`hsl(${36+tone*7} 86% ${58+tone*10}%)`);
  ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,0);
  ctx.quadraticCurveTo(len*.44,-w*.62,len,-w*.82);
  ctx.quadraticCurveTo(len*1.08,-w*.35,len*.92,-w*.06);
  ctx.lineTo(len*.80,0);ctx.lineTo(len*.92,w*.06);
  ctx.quadraticCurveTo(len*1.08,w*.35,len,w*.82);
  ctx.quadraticCurveTo(len*.44,w*.62,0,0);
  ctx.closePath();ctx.fill();
  ctx.restore();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function greenSpray(){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),rand=rng(13351);
 function drawLeaf(x,y,ang,l,w,light){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  const g=ctx.createLinearGradient(0,0,l,0);
  const hue=74+rand()*28,sat=24+rand()*20;
  g.addColorStop(0,`hsl(${hue} ${sat}% ${Math.max(18,light-12)}%)`);
  g.addColorStop(.65,`hsl(${hue-4} ${sat+8}% ${light}%)`);
  g.addColorStop(1,`hsl(${hue-10} ${sat+12}% ${Math.min(72,light+10)}%)`);
  ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.38*l,-w,l,0);ctx.quadraticCurveTo(.38*l,w,0,0);ctx.fill();
  ctx.strokeStyle='rgba(195,220,140,.22)';ctx.lineWidth=.8;
  ctx.beginPath();ctx.moveTo(l*.08,0);ctx.lineTo(l*.84,0);ctx.stroke();
  ctx.restore();
 }
 function twig(x,y,d,len,k){
  const u=x+Math.cos(d)*len,v=y+Math.sin(d)*len;
  if(k>0){
   ctx.lineWidth=.55+k*.58;ctx.strokeStyle='#4c422a';ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
   for(let i=-1;i<=1;i++)twig(u,v,d+i*(.34+.56*rand())+.36*(rand()-.5),len*(.54+.29*rand()),k-1);
  }else for(let j=0;j<5;j++){
   const lx=u+58*(rand()-.5),ly=v+54*(rand()-.5),l=11+15*rand(),w=l*(.31+.20*rand());
   const light=32+rand()*25+(260-ly)*.048;
   drawLeaf(lx,ly,d+3.2*(rand()-.5),l,w,light);
  }
 }
 for(let k=0;k<8;k++)twig(256+(rand()-.5)*20,264+(rand()-.5)*20,k*tau/8+.2*rand(),46+rand()*28,4);
 return finishSpray(c,ctx);
}

// Lightweight 4-triangle 3D crossed cluster geometry (4x fewer canopy & shadow triangles than 2x2 grids,
// keeping lush multi-angle foliage silhouette from the 512x512 alpha-tested atlas).
function clusterGeometry(){
 const pos=[],norm=[],uv=[],idx=[];
 function addCard(rotY,rotX){
  const base=pos.length/3,cy=Math.cos(rotY),sy=Math.sin(rotY),cx=Math.cos(rotX),sx=Math.sin(rotX);
  for(const [gx,gy] of [[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]){
   // Non-coplanar corners break the straight edge in profile without adding triangles.
   const bend=gx*gy*.43;
   const y1=gy*cx-bend*sx,z1=gy*sx+bend*cx;
   const x2=gx*cy+z1*sy,z2=-gx*sy+z1*cy;
   pos.push(x2,y1,z2);
   norm.push(x2*.6,y1*.4+.8,z2*.6);
   uv.push(gx+.5,gy+.5);
  }
  idx.push(base,base+1,base+3,base,base+3,base+2);
 }
 addCard(0,.36);
 addCard(pi*.5,-.49);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);
 return g;
}

function insidePoly(x,z,poly){
 let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,c]=poly[i],[u,v]=poly[j];if((c>z)!==(v>z)&&x<(u-a)*(z-c)/(v-c)+a)b=!b;
 }return b;
}
function nearestEdge(x,z,poly){
 let best=Infinity,nx=0,nz=0;
 for(let i=0;i<poly.length;i++){
  const [a,b]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-a,dz=v-b,len=dx*dx+dz*dz||1;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len));
  const px=a+dx*t,pz=b+dz*t,d=Math.hypot(x-px,z-pz);
  if(d<best){best=d;nx=x-px;nz=z-pz}
 }
 const l=Math.hypot(nx,nz)||1;
 return {dist:best,nx:nx/l,nz:nz/l};
}

// Central avenue from Main Gate stairs -> post-corridor grand walk (between 高二 & 高三) -> Library south bank.
function isGinkgoAxis(x,z,h){
 if(h<3.2)return false;
 // Front gate grand stairs symmetrical rows
 if(z>=294&&z<=332&&Math.abs(Math.abs(x-135.9)-17.0)<2.6)return true;
 // Post-corridor inner grand avenue between 高三 & 高二
 if(z>=205&&z<=270&&x>=122&&x<=150)return true;
 // North avenue double row leading straight to Library lake bank
 if(z>=85&&z<205&&((x>=114&&x<=122)||(x>=150&&x<=158)))return true;
 return false;
}

// Resolve every tree against major buildings & main gate masonry so zero trunks or branches clip into walls.
function cleanTree(idx,x,y,z,h,r,buildings){
 // 1. Gate flank trees clipping slanted gate wing walls (z=335..360)
 if(z>=333&&z<=362&&(Math.abs(x-101.9)<1.2||Math.abs(x-169.9)<1.2)){
  const west=x<135.9;
  const edge=z<340?(west?97.9:173.9):z<352?(west?100.1:171.7):(west?102.3:169.5);
  x=west?Math.min(x,edge-1.15):Math.max(x,edge+1.15);
  r=Math.min(r,1.55);
 }
 // 2. North central avenue trees too close to 高二/高三 dorm & classroom facades
 if(z>=112&&z<=198&&Math.abs(x-154.96)<1.0){x=152.35;r=Math.min(r,1.82)}
 if(z>=192&&z<=199&&Math.abs(x-116.84)<1.0){x=119.15;r=Math.min(r,1.82)}
 // 3. General building polygon clearance (skip trees buried deep inside a building footprint, e.g. #515)
 for(const poly of buildings){
  if(insidePoly(x,z,poly)){
   const e=nearestEdge(x,z,poly);
   if(e.dist>1.1)return null; // Deep inside a building shell: omit to prevent indoor clipping
   x-=e.nx*(e.dist+1.25);z-=e.nz*(e.dist+1.25);
  }
 }
 // 4. Clamp crown radius gently if close to any building facade so branches never poke through windows
 let minWall=Infinity;
 for(const poly of buildings){
  const e=nearestEdge(x,z,poly);
  if(e.dist<minWall)minWall=e.dist;
 }
 if(minWall<r+0.35)r=Math.max(0.85,Math.min(r,minWall-0.25));
 return [x,y,z,h,r];
}

function attachFoliageShader(mat,day,isGinkgo){
 mat.customProgramCacheKey=()=>isGinkgo?'ginkgo24':'foliage24';
 mat.onBeforeCompile=s=>{
  s.uniforms.breeze=day.clock;
  s.uniforms.uWind=day.wind??uniform(1);
  s.uniforms.uSnow=day.snow??uniform(0);
  s.uniforms.uWet=day.wet??uniform(0);
  s.uniforms.uSolar=day.solar;
  s.vertexShader='uniform float breeze,uWind;\nvarying vec3 vWorldPos,vWorldNorm;\n'+s.vertexShader
   .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
    vec3 delta=mat3(instanceMatrix)*position;
    vec3 worldN=normalize(delta+vec3(0.,.75,0.)+.14*instanceMatrix[2].xyz);
    vColor.rgb*=.62+.53*smoothstep(-.95,.85,delta.y);
    vWorldNorm=worldN;
    vec3 canopyNormal=mat3(viewMatrix)*worldN;
    transformedNormal=normalize(.24*transformedNormal+.76*canopyNormal);`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 bp=instanceMatrix[3].xyz;
    float phase=dot(bp.xz,vec2(.27,.39));
    float amp=(.018+.038*uWind);
    float gust=sin(breeze*(1.35+.55*uWind)+phase)+.45*sin(breeze*(2.9+.8*uWind)+4.3*uv.x+phase*1.7);
    transformed.x+=(uv.y*.65+.25)*amp*gust;
    transformed.z+=(uv.y*.45+.15)*amp*cos(breeze*(1.15+.45*uWind)+phase*1.3);
    vWorldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
  s.fragmentShader='uniform float uSnow,uWet;uniform vec3 uSolar;\nvarying vec3 vWorldPos,vWorldNorm;\n'+s.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,max(.26,roughnessFactor-.34),uWet*.7);`)
   .replace('#include <opaque_fragment>',`
    // Sunlit subsurface translucency through leaves
    vec3 viewDirW=normalize(cameraPosition-vWorldPos);
    float backLit=pow(clamp(dot(viewDirW,-normalize(uSolar)),0.,1.),2.6);
    float upBias=.45+.55*clamp(vWorldNorm.y,0.,1.);
    vec3 sssTint=${isGinkgo?'vec3(1.05,.82,.26)':'vec3(.52,.78,.30)'};
    outgoingLight+=diffuseColor.rgb*(.035*upBias+(.06+backLit*.27)*sssTint);
    // Season-separated snow dusting on upward-facing crown surfaces (leaves stay intact)
    if(uSnow>.01){
     float cap=smoothstep(.28,.82,vWorldNorm.y)*uSnow;
     outgoingLight=mix(outgoingLight,vec3(.88,.93,.98),cap*.72);
    }
    #include <opaque_fragment>`);
 };
}

function attachWindDepth(mat,day){
 mat.onBeforeCompile=s=>{
  s.uniforms.breeze=day.clock;
  s.uniforms.uWind=day.wind??uniform(1);
  s.vertexShader='uniform float breeze,uWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 bp=instanceMatrix[3].xyz;
   float phase=dot(bp.xz,vec2(.27,.39));
   float amp=(.018+.038*uWind);
   float gust=sin(breeze*(1.35+.55*uWind)+phase)+.45*sin(breeze*(2.9+.8*uWind)+4.3*uv.x+phase*1.7);
   transformed.x+=(uv.y*.65+.25)*amp*gust;
   transformed.z+=(uv.y*.45+.15)*amp*cos(breeze*(1.15+.45*uWind)+phase*1.3);`);
 };
}

function assembly(scene,name,geometry,mat,matrices,colors,shadow=false){
 if(!matrices.length)return null;
 const o=new T.InstancedMesh(geometry,mat,matrices.length);
 o.name=name;
 matrices.forEach((x,i)=>{o.setMatrixAt(i,x);if(colors)o.setColorAt(i,colors[i])});
 o.computeBoundingSphere();o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o;
}

export function grove(scene,nav,day,tier,mats){
 const rand=rng(12035),pivot=new T.Object3D(),base=new V(0,1,0);
 const buildings=nav.solid.filter((_,i)=>i<28||i===107);
 const limbs=[],wood=[],contacts=[],lotus=[],hues=[];
 const greenCrowns=[],greenTints=[],greenGroups=[];
 const ginkgoCrowns=[],ginkgoTints=[],ginkgoGroups=[],fallen=[];

 function make(x,y,z,w,h,d,ry=0,rx=0,rz=0){
  pivot.position.set(x,y,z);pivot.scale.set(w,h,d);pivot.rotation.set(rx,ry,rz,'YXZ');
  pivot.updateMatrix();return pivot.matrix.clone();
 }
 function branch(a,b,w,tintScalar){
  const v=b.clone().sub(a),len=v.length();
  if(len<1e-4)return;
  pivot.position.lerpVectors(a,b,.5);pivot.scale.set(w,len,w);
  pivot.quaternion.setFromUnitVectors(base,v.normalize());pivot.updateMatrix();
  limbs.push(pivot.matrix.clone());
  wood.push(new T.Color().setScalar(tintScalar));
 }

 for(let idx=0;idx<nav.grove.length;idx++){
  const rawTree=nav.grove[idx];
  const cleaned=cleanTree(idx,rawTree[0],rawTree[1],rawTree[2],rawTree[3],rawTree[4],buildings);
  if(!cleaned)continue;
  const [x,y,z,h,r]=cleaned;
  const ginkgo=isGinkgoAxis(x,z,h);
  const shrub=h<3.4;
  const branchStart=limbs.length;

  if(ginkgo){
   // Ginkgo biloba: continuous smoothly-tapered central leader + natural ascending pyramidal tiers
   const foot=new V(x,y-.08,z);
   const mid1=new V(x+(rand()-.5)*.08,y+h*.38,z+(rand()-.5)*.08);
   const mid2=new V(x+(rand()-.5)*.14,y+h*.70,z+(rand()-.5)*.14);
   const tip=new V(x+(rand()-.5)*.16,y+h*.92,z+(rand()-.5)*.16);
   const barkTone=.74+rand()*.30;
   // CylinderGeometry(.52, 1) tapers top=0.52*w, so matching next base w ≈ 0.56*prev avoids any notch.
   branch(foot,mid1,h*.034,barkTone);
   branch(mid1.clone().lerp(foot,.06),mid2,h*.019,barkTone*.95);
   branch(mid2.clone().lerp(mid1,.06),tip,h*.0105,barkTone*.90);
   contacts.push(make(x,y+.023,z,1.22*r,1.22*r,1,0,-pi/2));

   // Include mid-core centers so the ginkgo canopy reads full & layered rather than hollow rings.
   const centers=[tip,mid2.clone().lerp(tip,.35),mid1.clone().lerp(mid2,.55)];
   for(let j=0;j<8;j++){
    const a=j*2.39996+rand()*.42;
    const tierFrac=j<4?(.36+j*.07):(.58+(j-4)*.08);
    const origin=foot.clone().lerp(tip,tierFrac);
    const spread=r*(j<4?.62+.20*rand():.40+.18*rand());
    const rise=h*(.17+.11*rand());
    const b=new V(x+Math.sin(a)*spread,Math.min(y+h*.93,origin.y+rise),z+Math.cos(a)*spread);
    const joint=origin.clone().lerp(b,.50);joint.y-=.03*h;
    branch(origin,joint,h*.0105,barkTone*.92);
    branch(joint,b,h*.0058,barkTone*.88);
    centers.push(b);
   }
   const begin=ginkgoCrowns.length;
   const leafCount=Math.max(13,Math.round(tier.leaves*1.25));
   // Rich golden-yellow ginkgo canopy with sunlit amber & subtle inner chartreuse depth
   const hue=.092+rand()*.034,sat=.44+rand()*.17,lit=.48+rand()*.11;
   const baseTint=new T.Color().setHSL(hue,sat,lit);
   for(let j=0;j<leafCount;j++){
    const p=centers[j%centers.length],core=j<centers.length;
    const sc=core?1.38:.82+rand()*.64;
    const yy=p.y+(rand()-.42)*h*(core?.07:.18);
    const radial=(core?.16:.38)*r;
    const ang=j*2.4+rand()*tau;
    ginkgoCrowns.push(make(
     p.x+Math.cos(ang)*radial*(.25+.75*rand()),
     yy,
     p.z+Math.sin(ang)*radial*(.25+.75*rand()),
     r*sc*.78,h*.30*sc,r*sc*.78,
     rand()*tau,(rand()-.5)*.92,(rand()-.5)*.68
    ));
    const heightShade=.52+Math.pow(Math.max(0,(yy-y)/h),1.22)*.72+.14*rand();
    ginkgoTints.push(baseTint.clone().multiplyScalar(heightShade));
   }
   ginkgoGroups.push({begin,count:leafCount,branchStart,branchTotal:limbs.length-branchStart,x,z,y:y+h*.6});
   // Scattered realistic fallen golden ginkgo leaf clusters on tree beds & plaza stone (all tiers)
   const nFall=tier.leaves>=32?14:tier.leaves>=16?9:6;
   for(let k=0;k<nFall;k++){
    const fa=rand()*tau,fr=.32+Math.sqrt(rand())*r*1.25,fs=.36+rand()*.34;
    fallen.push(make(x+Math.cos(fa)*fr,y+.027+.0015*(k%3),z+Math.sin(fa)*fr,fs,fs,1,rand()*tau,-pi/2));
   }
  }else{
   // Campus green trees (evergreen camphor / osmanthus / green courtyard broadleaf — zero cherry/plane)
   const foot=new V(x,y-.065,z);
   const fork=new V(x+(rand()-.5)*.18,y+h*(shrub?.28:.38),z+(rand()-.5)*.16);
   const tip=new V(x+(rand()-.5)*.38,y+h*.82,z+(rand()-.5)*.32);
   const barkTone=.56+rand()*.42;
   branch(foot,fork,h*(shrub?.042:.033),barkTone);
   branch(fork,tip,h*.016,barkTone*.95);
   contacts.push(make(x,y+.023,z,1.06*r,1.06*r,1,0,-pi/2));

   const centers=[tip];
   const boughs=shrub?5:7;
   for(let j=0;j<boughs;j++){
    const a=j*2.4+.45*rand(),rad=r*(.40+.30*rand());
    const b=new V(x+Math.sin(a)*rad,y+h*(.50+.26*rand()),z+Math.cos(a)*rad);
    const joint=fork.clone().lerp(b,.50);joint.y-=.18;
    branch(fork,joint,h*.011,barkTone*.92);
    branch(joint,b,h*.0068,barkTone*.88);
    centers.push(b);
   }
   const begin=greenCrowns.length;
   const evergreen=rand()<.58; // Mix of deep glossy camphor green & fresh campus broadleaf green
   const wide=rand()<.64;
   const tint=new T.Color().setHSL(
    evergreen?.265+rand()*.068:.215+rand()*.065,
    evergreen?.13+rand()*.15:.16+rand()*.16,
    evergreen?.25+rand()*.11:.31+rand()*.12
   );
   const leafCount=shrub?Math.max(6,Math.round(tier.leaves*.65)):tier.leaves;
   for(let j=0;j<leafCount;j++){
    const p=centers[j%centers.length],big=j<centers.length;
    const sc=big?1.45:.82+rand()*.68;
    const yy=p.y+(rand()-.46)*h*(big?.05:.22);
    greenCrowns.push(make(
     p.x+(rand()-.5)*r*.44,yy,p.z+(rand()-.5)*r*.44,
     r*sc*(wide?.92:.78),h*(wide?.33:.38)*sc,r*sc*(wide?.92:.78),
     j*2.4+rand()*tau,(rand()-.5)*1.2,(rand()-.5)*.8
    ));
    greenTints.push(tint.clone().multiplyScalar(.38+Math.pow(Math.max(0,(yy-y)/h),1.45)*1.08+.18*rand()));
   }
   greenGroups.push({begin,count:leafCount,branchStart,branchTotal:limbs.length-branchStart,x,z,y:y+h*.6});
  }
 }

 const bark=mats.find(m=>m.name.startsWith('bark-'))?.clone()||new T.MeshStandardMaterial({color:0x5f462f,roughness:.94});
 bark.vertexColors=false;
 // One shared bark tile, never replace an authored map.
 if(!bark.map){
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d'),noise=rng(317);
  tile.width=128;tile.height=256;
  ctx.fillStyle='#e0dcd6';ctx.fillRect(0,0,128,256);
  for(let i=0;i<2100;i++){
   const x=noise()*128,y=noise()*256,len=3+noise()*43;
   ctx.strokeStyle=noise()<.55?'rgba(54,47,39,.24)':'rgba(255,251,235,.34)';
   ctx.lineWidth=.35+noise()*1.7;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+noise()*3-1.5,y+len);ctx.stroke();
  }
  bark.map=new T.CanvasTexture(tile);bark.map.colorSpace=T.SRGBColorSpace;
  bark.color.multiplyScalar(1.42);
 }
 const branches=assembly(scene,'分枝与树皮',new T.CylinderGeometry(.52,1,1,7,1),bark,limbs,wood,!tier.lite);

 const greenTex=greenSpray();
 const greenLeafMat=new T.MeshStandardMaterial({map:greenTex,roughness:.80,alphaTest:.30,alphaToCoverage:false,side:T.DoubleSide});
 attachFoliageShader(greenLeafMat,day,false);

 const ginkgoTex=ginkgoSpray();
 const ginkgoLeafMat=new T.MeshStandardMaterial({map:ginkgoTex,roughness:.76,alphaTest:.28,alphaToCoverage:false,side:T.DoubleSide});
 attachFoliageShader(ginkgoLeafMat,day,true);

 const clusterGeo=clusterGeometry();

 // Small evergreen hedge clusters along planted edges soften nursery blocks without blocking circulation.
 const shrubs=[],leafTones=[];
 for(const [x,z,width] of [[88,232.24,19.25],[44,232.26,14.44],[87.9,247.05,19.04],[45.6,247.05,16.95]]){
  for(let i=0;i<width*(tier.leaves<16?12:24);i++){
   const side=rand()<.52,scale=.52+rand()*.56;
   shrubs.push(make(x+width*(rand()-.5),8.75+.17*rand(),z+(side?-.4:.3)+.50*(rand()-.5),scale,scale*.72,1,rand()*tau,rand()*1.8-.9));
   leafTones.push(new T.Color().setHSL(side?.23+rand()*.05:.28+rand()*.04,.46,.30+.14*rand()));
  }
 }
 assembly(scene,'低篱 · 叶片',new T.PlaneGeometry(1,1),greenLeafMat,shrubs,leafTones,false);

 const greenCanopy=assembly(scene,'校内绿树 · 立体树冠',clusterGeo,greenLeafMat,greenCrowns,greenTints,!tier.lite);
 if(greenCanopy&&!tier.lite){
  greenCanopy.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:greenTex,alphaTest:.34,side:T.DoubleSide});
  attachWindDepth(greenCanopy.customDepthMaterial,day);
 }

 const ginkgoCanopy=assembly(scene,'中轴银杏 · 立体树冠',clusterGeo,ginkgoLeafMat,ginkgoCrowns,ginkgoTints,!tier.lite);
 if(ginkgoCanopy&&!tier.lite){
  ginkgoCanopy.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:ginkgoTex,alphaTest:.32,side:T.DoubleSide});
  attachWindDepth(ginkgoCanopy.customDepthMaterial,day);
 }

 // Scattered fallen golden ginkgo fan-leaf clusters beneath the central Ginkgo Avenue
 if(fallen.length){
  const fallMat=new T.MeshStandardMaterial({
   map:fallenGinkgoTex(),roughness:.84,alphaTest:.25,transparent:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  });
  const fallColors=fallen.map(()=>new T.Color().setHSL(.105+rand()*.032,.68+rand()*.16,.78+rand()*.18));
  assembly(scene,'银杏落叶点缀',new T.PlaneGeometry(1,1),fallMat,fallen,fallColors,false);
 }

 // Shoreline grass fringe on the dry side of the curved lakeside stones
 if(tier.leaves>=18){
  const positions=[],colors=[],normals=[];const west=nav.water[0];
  for(let j=4;j<35;j++){
   const [x,z]=west[j],[u,v]=west[j+1],s=Math.hypot(u-x,v-z);
   for(let k=0;k<tier.leaves*5;k++){
    const f=rand(),d=.35+2.75*rand()**2,xx=x+(u-x)*f-d*(v-z)/s,zz=z+(v-z)*f+d*(u-x)/s;
    const a=rand()*tau,w=.010+rand()*.014,h=.045+rand()*.105;const dx=w*Math.cos(a),dz=w*Math.sin(a);
    const tint=new T.Color().setHSL(.21+rand()*.075,.48,.22+rand()*.16);
    positions.push(xx-dx,8.152,zz-dz,xx+dx,8.152,zz+dz,xx+2.6*dz,8.16+h,zz-2.2*dx);
    for(let i=0;i<3;i++){colors.push(...tint.clone().multiplyScalar(i===2?1.28:.42).toArray());normals.push(0,1,0)}
   }
  }
  const geom=new T.BufferGeometry();
  for(const [key,b] of Object.entries({position:positions,normal:normals,color:colors}))geom.setAttribute(key,new T.Float32BufferAttribute(b,3));
  const tuft=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}));
  tuft.name='弧岸草丛';tuft.receiveShadow=true;scene.add(tuft);
 }

 const mow=meadow(scene,nav,day,tier,ginkgoGroups);

 const sh=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
  vertexShader:`varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(.022,.028,.012,.42*exp(-dot(st,st)*16.));}`
 });
 assembly(scene,'树根接触阴影',new T.CircleGeometry(1,20),sh,contacts);

 for(const [x,z,r] of nav.pads)for(let i=0;i<29;i++){
  const a=i*2.4,rad=r*Math.sqrt(i/28),size=(.09+rand()*.17)*r;
  lotus.push(make(x+rad*Math.cos(a),nav.H+.056+.035*rand(),z+rad*Math.sin(a),size,size*.86,1,rand()*tau,-pi*.5+.18*(rand()-.5)));
  hues.push(new T.Color().setHSL(.205+rand()*.085,.48,.14+.12*rand()));
 }
 assembly(scene,'水生叶丛 · 保留原群落中心',new T.CircleGeometry(1,15,0,6.01),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.44}),lotus,hues);

 let key='';
 const camDir=new V();
 return function lod(cam,map){
  cam.getWorldDirection(camDir);
  const yawBin=(map||tier.lite)?0:Math.round(Math.atan2(camDir.x,camDir.z)*4);
  const stepXZ=tier.lite?16:10;
  const k=[Math.floor(cam.position.x/stepXZ),Math.floor(cam.position.z/stepXZ),Math.floor(cam.position.y/14),yawBin,map].join();
  if(k===key)return;key=k;mow(cam,map);
  const fx=camDir.x,fz=camDir.z,flen=Math.hypot(fx,fz)||1,nx=fx/flen,nz=fz/flen;
  let gi=0,ki=0,branchCount=0;
  for(const c of greenGroups){
   const dx=c.x-cam.position.x,dz=c.z-cam.position.z;
   const d2=Math.hypot(dx,dz);
   // Frustum-aware culling on higher tiers; on lite keep 360-deg spatial radius so camera turns never stall GPU uploads.
   if(!map && !tier.lite && d2>72 && (dx*nx+dz*nz)/d2<-0.18)continue;
   if(!map && tier.lite && d2>210)continue;
   const d=Math.hypot(dx,dz,c.y-cam.position.y);
   const count=Math.min(c.count,tier.lite?(map||d>150?2:d>70?4:7):(map||d>155?7:d>82?14:c.count));
   const bKeep=Math.min(c.branchTotal,map||d>(tier.lite?44:135)?2:c.branchTotal);
   for(let j=c.branchStart;j<c.branchStart+bKeep;j++){branches.setMatrixAt(branchCount,limbs[j]);branches.setColorAt(branchCount++,wood[j])}
   for(let j=c.begin;j<c.begin+count;j++){greenCanopy.setMatrixAt(gi,greenCrowns[j]);greenCanopy.setColorAt(gi++,greenTints[j])}
  }
  for(const c of ginkgoGroups){
   const dx=c.x-cam.position.x,dz=c.z-cam.position.z;
   const d2=Math.hypot(dx,dz);
   if(!map && !tier.lite && d2>72 && (dx*nx+dz*nz)/d2<-0.18)continue;
   if(!map && tier.lite && d2>230)continue;
   const d=Math.hypot(dx,dz,c.y-cam.position.y);
   const count=Math.min(c.count,tier.lite?(map||d>155?4:d>76?7:11):(map||d>165?9:d>88?18:c.count));
   const bKeep=Math.min(c.branchTotal,map||d>(tier.lite?52:145)?3:c.branchTotal);
   for(let j=c.branchStart;j<c.branchStart+bKeep;j++){branches.setMatrixAt(branchCount,limbs[j]);branches.setColorAt(branchCount++,wood[j])}
   for(let j=c.begin;j<c.begin+count;j++){ginkgoCanopy.setMatrixAt(ki,ginkgoCrowns[j]);ginkgoCanopy.setColorAt(ki++,ginkgoTints[j])}
  }
  if(branches){branches.count=branchCount;branches.instanceMatrix.needsUpdate=true;branches.instanceColor.needsUpdate=true}
  if(greenCanopy){greenCanopy.count=gi;greenCanopy.instanceMatrix.needsUpdate=true;greenCanopy.instanceColor.needsUpdate=true}
  if(ginkgoCanopy){ginkgoCanopy.count=ki;ginkgoCanopy.instanceMatrix.needsUpdate=true;ginkgoCanopy.instanceColor.needsUpdate=true}
 };
}

// Memory-compact Uint16 turf raster (~2.2 MB) + GPU-instanced curved wind-swaying grass blades across ALL tiers,
// including Main Gate tree planters & flowerbeds.
function meadow(scene,nav,day,tier,ginkgoGroups=[]){
 if(tier.grass===false)return()=>{};
 const rand=rng(771219),step=.65,W=1185,H=1140,rx=400,rz=330,N=W*H;
 // Bit 15 (0x8000) = isTurf flag; bits 0..14 = highest horizontal surface height in [2.00, 11.50] (~0.3mm precision).
 // Order-independent: paved plazas/roads at >= turf height cleanly suppress grass blades.
 const packed=new Uint16Array(N);
 const encodeY=y=>Math.max(1,Math.min(32767,Math.round((y-2.0)*3200)+1));
 const decodeY=q=>(q-1)/3200+2.0;

 // Explicitly seed Ginkgo Avenue square tree planter turf beds (Main Gate Z∈[294,335]) so every planter
 // gets lush 3D grass tufts right beneath the ginkgo trunks regardless of coarse grid alignment.
 const planterBeds=[];
 for(const g of ginkgoGroups){
  if(g.z>=294&&g.z<=335){
   const baseY=g.y-3.0; // approximate; find true ground Y from nav.grove
   const raw=nav.grove.find(t=>Math.abs(t[0]-g.x)<1.5&&Math.abs(t[2]-g.z)<1.5);
   if(raw)planterBeds.push([raw[0],raw[1],raw[2]]);
  }
 }

 for(const o of scene.children){
  if(!o.isMesh||o.isInstancedMesh)continue;
  const isGate=o.name==='gate';
  if(!isGate&&!o.name.startsWith('local:'))continue;
  const turfMesh=/^local:turf-/.test(o.name),g=o.geometry,idx=g.index?.array,p=g.attributes.position?.array;
  const col=isGate?g.attributes.color?.array:null;
  if(!idx||!p||o.name.startsWith('local:turf-hedge'))continue;
  for(let i=0;i<idx.length;i+=3){
   const i0=idx[i],i1=idx[i+1],i2=idx[i+2];
   const a=3*i0,b=3*i1,c=3*i2,y=p[a+1];
   if(y<(isGate?2.2:7.96)||y>11.38||Math.abs(p[b+1]-y)>.025||Math.abs(p[c+1]-y)>.025)continue;
   let turf=turfMesh;
   if(isGate&&col){
    const r0=col[i0*4],g0=col[i0*4+1],b0=col[i0*4+2];
    turf=g0>r0*1.35+6 && g0>b0*1.45+6;
   }
   const x=(p[a]+rx)/step,z=(p[a+2]+rz)/step,u=(p[b]-p[a])/step,v=(p[b+2]-p[a+2])/step,r=(p[c]-p[a])/step,s=(p[c+2]-p[a+2])/step;
   const det=u*s-v*r;if(Math.abs(det)<.10)continue;
   const loX=Math.max(0,Math.ceil(x+Math.min(0,u,r))),hiX=Math.min(W-1,Math.floor(x+Math.max(0,u,r)));
   const loZ=Math.max(0,Math.ceil(z+Math.min(0,v,s))),hiZ=Math.min(H-1,Math.floor(z+Math.max(0,v,s)));
   const qy=encodeY(y),flag=turf?0x8000:0;
   for(let j=loZ;j<=hiZ;j++)for(let k=loX;k<=hiX;k++){
    const f=((k-x)*s-(j-z)*r)/det,t=(u*(j-z)-v*(k-x))/det;
    if(f<0||t<0||f+t>1)continue;
    const key=j*W+k,cur=packed[key]&0x7fff;
    // Non-turf (plaza/road) wins ties within 1.5 cm; strictly higher surface always wins.
    if(turf?(qy>cur+48):(qy+48>=cur))packed[key]=qy|flag;
   }
  }
 }

 // 2-segment curved arched grass clump (GrassSystemThreeJS inspired: natural bend + root-to-tip AO gradient)
 const verts=[],colors=[],normals=[];
 for(let i=0;i<16;i++){
  const a=rand()*tau,rad=.21*Math.sqrt(rand()),bx=rad*Math.cos(a),bz=rad*Math.sin(a);
  const h=.065+rand()*.135,lean=.035+rand()*.065,w0=.013,w1=.0075;
  const dirX=Math.cos(a+rand()-.5),dirZ=Math.sin(a+rand()-.5);
  const px=-dirZ,pz=dirX;
  const mx=bx+dirX*lean*.38,my=h*.54,mz=bz+dirZ*lean*.38;
  const tx=bx+dirX*lean,ty=h,tz=bz+dirZ*lean;
  // Lower quad (2 tris) + upper pointed tip (1 tri)
  const bL=[bx-px*w0,0,bz-pz*w0],bR=[bx+px*w0,0,bz+pz*w0];
  const mL=[mx-px*w1,my,mz-pz*w1],mR=[mx+px*w1,my,mz+pz*w1],tip=[tx,ty,tz];
  const cB=[.28,.38,.20],cM=[.58,.72,.38],cT=[1.16,1.15,.76];
  verts.push(...bL,...bR,...mR, ...bL,...mR,...mL, ...mL,...mR,...tip);
  colors.push(...cB,...cB,...cM, ...cB,...cM,...cM, ...cM,...cM,...cT);
  for(let k=0;k<9;k++)normals.push(0,1,0);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));

 const isCoarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 const cap=tier.leaves>=32?8400:tier.leaves>=16?4200:(isCoarse?680:1400);
 const grassMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 grassMat.customProgramCacheKey=()=>'meadow24';
 grassMat.onBeforeCompile=s=>{
  s.uniforms.breeze=day.clock;
  s.uniforms.uWind=day.wind??uniform(1);
  s.uniforms.uSnow=day.snow??uniform(0);
  s.uniforms.uWet=day.wet??uniform(0);
  s.vertexShader='uniform float breeze,uWind;\nvarying float vTip;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vTip=clamp(position.y/.16,0.,1.);
   vec3 gp=instanceMatrix[3].xyz;
   float wave=sin(breeze*(1.8+.7*uWind)+gp.x*.23+gp.z*.19)+.5*cos(breeze*(3.1+.9*uWind)+gp.z*.41);
   float bend=vTip*vTip*(.024+.038*uWind)*wave;
   transformed.x+=bend;transformed.z+=bend*.65;`);
  s.fragmentShader='uniform float uSnow,uWet;\nvarying float vTip;\n'+s.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <opaque_fragment>',`
    outgoingLight*=mix(1.,.82,uWet*.65);
    if(uSnow>.01)outgoingLight=mix(outgoingLight,vec3(.88,.93,.98),uSnow*(.35+.45*vTip));
    #include <opaque_fragment>`);
 };

 const clumps=new T.InstancedMesh(geometry,grassMat,cap);
 const mat=new T.Object3D(),color=new T.Color();
 clumps.name='草尖 · 根据路面遮罩散布';clumps.frustumCulled=false;clumps.receiveShadow=true;clumps.userData.noProbe=true;clumps.count=0;
 scene.add(clumps);

 let last='';
 return (cam,map)=>{
  const x0=Math.round((cam.position.x+rx)/step/12)*12,z0=Math.round((cam.position.z+rz)/step/12)*12;
  clumps.visible=!map&&cam.position.y<32;
  if(!clumps.visible||last===x0+','+z0)return;
  last=x0+','+z0;
  let n=0;
  const rngAt=(x,z)=>rng(1723^Math.imul(x,83571)^Math.imul(z,16133));
  // 1. Place dense 3D grass tufts on Main Gate ginkgo square tree planters when nearby
  for(const [bx,by,bz] of planterBeds){
   if(n>=cap||Math.hypot(cam.position.x-bx,cam.position.z-bz)>65)continue;
   const pr=rngAt(Math.round(bx*10),Math.round(bz*10));
   const perBed=tier.leaves>=32?30:tier.leaves>=16?22:14;
   for(let k=0;k<perBed&&n<cap;k++){
    const ox=(pr()-.5)*1.75,oz=(pr()-.5)*1.75;
    if(Math.hypot(ox,oz)<.24)continue;
    mat.position.set(bx+ox,by-.012,bz+oz);
    mat.rotation.y=pr()*tau;mat.scale.set(.92,.52+.68*pr(),.92);mat.updateMatrix();
    clumps.setMatrixAt(n,mat.matrix);
    const dry=pr()<.18;
    clumps.setColorAt(n++,color.setHSL(dry?.145+.04*pr():.215+.055*pr(),dry?.36+.12*pr():.42+.14*pr(),dry?.34+.12*pr():.25+.13*pr()));
   }
  }
  for(let radius=0;radius<=48&&n<cap;radius++)for(let x=x0-radius;x<=x0+radius&&n<cap;x++)for(let z=z0-radius;z<=z0+radius&&n<cap;z+=Math.abs(x-x0)===radius?1:radius*2){
   if(x<0||x>=W||z<0||z>=H)continue;
   const rawVal=packed[x+z*W];if(!(rawVal&0x8000))continue;
   const r=rngAt(x,z),h=decodeY(rawVal&0x7fff);if(r()>1.14-.011*radius)continue;
   mat.position.set(x*step-rx+.38*(r()-.5),h-.008,z*step-rz+.38*(r()-.5));
   mat.rotation.y=r()*tau;mat.scale.set(1,.58+.72*r(),1);mat.updateMatrix();
   clumps.setMatrixAt(n,mat.matrix);
   const dry=r()<.16;
   clumps.setColorAt(n++,color.setHSL(dry?.145+.04*r():.205+.058*r(),dry?.36+.12*r():.42+.14*r(),dry?.34+.12*r():.26+.14*r()));
  }
  clumps.count=n;clumps.instanceMatrix.needsUpdate=true;
  if(clumps.instanceColor)clumps.instanceColor.needsUpdate=true;
 };
}
