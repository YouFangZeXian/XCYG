import * as T from '../three.module.min.js';
import { GLTFLoader } from './loader.js';

// The two GLBs are the metre-scale source rigs, not resized stand-ins. One instance
// per actor: share geometry and materials, but never a pose, mixer or bind palette.
export const cast = { A: { label:'男同学', height:1.72, eye:1.61 }, B: { label:'女同学', height:1.65, eye:1.54 } };
export const choices = {
  who:{A:'男同学',B:'女同学'},
  head:{Parcel:'牛皮纸箱',Mail:'白色快递箱',Ocean:'海蓝水桶',Zinc:'镀锌铁桶',Paint:'黄色漆桶'},
  tone:{Lime:'青绿',Gold:'黑黄红',Sky:'天蓝'},
  coat:{Open:'秋装 · 敞开夹克',Closed:'秋装 · 拉链夹克',Polo:'夏装 · 短袖 Polo',Winter:'冬装 · 冲锋衣'},
  pants:{Long:'藏蓝长裤',Crop:'浅灰七分裤'},
};
export const seasons = {
  summer: { label: '夏装', coats: ['Polo'] },
  autumn: { label: '秋装', coats: ['Open', 'Closed'] },
  winter: { label: '冬装', coats: ['Winter'] },
};
export function seasonOfCoat(coat) {
  if (coat === 'Polo') return 'summer';
  if (coat === 'Winter') return 'winter';
  return 'autumn';
}
export function toneSupportsSeason(tone, season) {
  return Object.hasOwn(choices.tone, tone) && Object.hasOwn(seasons, season);
}
export function normalizeTone(value, fallback = 'Lime') {
  return Object.hasOwn(choices.tone, value) ? value : fallback;
}
export function outfit(value) {
  return Object.fromEntries(Object.entries(choices).map(([k,opts])=>[k,Object.hasOwn(opts,value?.[k]) ? value[k] : Object.keys(opts)[0]]));
}
// Wire order is stable across releases. Never use an arbitrary peer string
// as an asset name. A pixel visitor gets a neutral, fixed representation.
const wire=['who','head','tone','coat','pants'].map(k=>[k,Object.keys(choices[k])]);
export function packLook(s){
  const clean=outfit(s);
  return wire.reduce((n,[key,opts])=>n*opts.length+opts.indexOf(clean[key]),0);
}
export function unpackLook(n){
  if(!Number.isInteger(n)||n<0||n>=240)return outfit();
  const s={};
  for(let i=wire.length-1;i>=0;i--){const [k,opts]=wire[i];s[k]=opts[n%opts.length];n=Math.floor(n/opts.length)}
  return outfit(s);
}
// Three school uniform color schemes (by color only, no cohort/grade labels):
// - Lime (青绿): 夏装 / 秋装 / 冬装
// - Gold (黑黄红): 夏装 / 秋装 / 冬装
// - Sky (天蓝): 夏装 (天蓝衣身+白插肩短袖+白领) / 秋装 (上天蓝下深藏青V字拼色+白双杠) / 冬装 (上浅蓝下深藏青冲锋衣+深蓝连帽与门襟+袖外深蓝竖条+后摆三条反光标，校徽留白) + 藏青双白条长裤
// Lime & Gold Winter (Shell) retain their red upper / deep-navy lower / grey waist color-blocking.
const variants=new WeakMap();
const goldRules={
  JacketMain:'vColor.rgb=vec3(.016,.025,.058)*(.48+.68*vColor.g);',
  JacketStripe:'vColor.rgb=vec3(.86,.73,.055)*(.78+.32*vColor.b);',
  JacketSide:'vColor.rgb=vec3(.86,.73,.055)*(.38+.78*vColor.g);',
  PoloMain:'vColor.rgb=vec3(.83,.78,.20)*vColor.g;',
  PoloSide:'vColor.rgb=vec3(.016,.025,.056)*vColor.g;',
  PantsMain:'vColor.rgb*=vec3(.64,.59,.62);',
  PantsStripe:'vColor.rgb=vec3(.85,.72,.05);',
};
const rigBounds={
  A:{jY0:0.811,jSpan:0.655,jX:0.299,pY0:0.806,pSpan:0.645,pX:0.275,wY0:0.7848,wSpan:0.6795,wX:0.3075,wZ:0.1526,lY0:0.0850,lSpan:0.8850,lX:0.1786,lZScale:1.0},
  B:{jY0:0.778,jSpan:0.628,jX:0.260,pY0:0.773,pSpan:0.619,pX:0.239,wY0:0.7528,wSpan:0.6518,wX:0.2678,wZ:0.1440,lY0:0.0815,lSpan:0.8490,lX:0.1560,lZScale:0.944},
};
function skyFrag(name,partKey,rigId){
  const b=rigBounds[rigId]||rigBounds.A;
  if(name==='Shell'&&partKey==='Winter'){
    // 天蓝冬装冲锋衣：深藏青连帽/高领/前门襟 + 上浅冰蓝下深藏青拼色（前微V/后平直）+ 袖外深蓝竖条与深蓝下袖 + 后摆三条反光标（左胸校徽保持留白）
    return `{
      float isHood=step(0.35,diffuseColor.r)*step(0.38,diffuseColor.g)*step(0.42,diffuseColor.b);
      float isOrigRed=step(0.20,diffuseColor.r)*(1.0-step(0.14,diffuseColor.g));
      float isZipCol=step(0.024,diffuseColor.r)*(1.0-step(0.11,diffuseColor.r))*step(0.028,diffuseColor.g)*(1.0-step(0.11,diffuseColor.g));
      float ny=clamp((vSkyPos.y-${b.wY0.toFixed(4)})/${b.wSpan.toFixed(4)},0.0,1.0);
      float nx=abs(vSkyPos.x)/${b.wX.toFixed(4)};
      float nz=vSkyPos.z/${b.wZ.toFixed(4)};
      if(isZipCol>0.5&&vSkyPos.x>0.032&&ny>0.54&&nz>0.35)discard;
      float fold=0.94+0.06*smoothstep(0.0,0.35,ny);
      vec3 iceBlue=vec3(0.42,0.61,0.76)*fold;
      vec3 deepNavy=vec3(0.015,0.028,0.052)*fold;
      vec3 hoodNavy=vec3(0.019,0.034,0.062)*fold;
      vec3 reflectWhite=vec3(0.86,0.90,0.94);
      float isSleeve=max(smoothstep(0.65,0.69,nx),isOrigRed*smoothstep(0.54,0.59,nx));
      float frontCut=0.540+0.075*clamp(nx/0.58,0.0,1.0);
      float backCut=0.615;
      float torsoCut=mix(backCut,frontCut,smoothstep(-0.15,0.15,nz));
      float upperTorso=smoothstep(torsoCut-0.005,torsoCut+0.005,ny);
      float upperSleeve=smoothstep(0.320,0.332,ny);
      float blueMask=mix(upperTorso,upperSleeve,isSleeve);
      float collarMask=smoothstep(0.922,0.935,ny)*(1.0-smoothstep(0.33,0.39,nx));
      float placket=(1.0-smoothstep(0.068,0.078,nx))*smoothstep(0.25,0.45,nz);
      float armZ=mix(0.013,0.002,smoothstep(0.30,0.88,ny));
      float outFace=max(smoothstep(0.20,0.45,vSkyNorm.x*sign(vSkyPos.x)),smoothstep(0.76,0.82,nx))*smoothstep(0.60,0.66,nx);
      float topFace=smoothstep(0.35,0.60,vSkyNorm.y)*smoothstep(0.32,0.38,nx);
      float armStripe=(1.0-smoothstep(0.145,0.165,abs(vSkyPos.z-armZ)/${b.wZ.toFixed(4)}))*clamp(max(outFace,topFace),0.0,1.0);
      blueMask*=(1.0-collarMask)*(1.0-isHood)*(1.0-placket)*(1.0-armStripe);
      vec3 col=mix(deepNavy,iceBlue,blueMask);
      col=mix(col,hoodNavy,isHood);
      float backFace=smoothstep(-0.45,-0.65,nz);
      float bar1=smoothstep(0.096,0.100,ny)*(1.0-smoothstep(0.110,0.114,ny))*(1.0-smoothstep(0.080,0.088,nx));
      float bar2=smoothstep(0.120,0.124,ny)*(1.0-smoothstep(0.133,0.137,ny))*(1.0-smoothstep(0.056,0.064,nx));
      float bar3=smoothstep(0.143,0.147,ny)*(1.0-smoothstep(0.155,0.159,ny))*(1.0-smoothstep(0.032,0.040,nx));
      float emblem=clamp(bar1+bar2+bar3,0.0,1.0)*backFace;
      diffuseColor.rgb=mix(col,reflectWhite,emblem);
    }`;
  }
  if(name==='Zip'&&partKey==='Winter'){
    return 'if(vSkyPos.x>0.025)discard;diffuseColor.rgb=vec3(0.02,0.035,0.06);';
  }
  if(name==='JacketMain'){
    // 天蓝秋装：深藏青翻领 + 胸前像素级锐利V字拼色（上冰天蓝/下深藏青）+ 下袖深藏青
    return `{
      float ny=clamp((vSkyPos.y-${b.jY0.toFixed(4)})/${b.jSpan.toFixed(4)},0.0,1.0);
      float nx=abs(vSkyPos.x)/${b.jX.toFixed(4)};
      float lum=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));
      float sh=mix(0.76,1.08,clamp(lum*1.35,0.0,1.0));
      vec3 skyCol=vec3(0.39,0.62,0.81)*sh;
      vec3 darkCol=vec3(0.011,0.023,0.038)*(0.66+0.44*clamp(lum*1.4,0.0,1.0));
      float vCut=0.475+0.275*clamp(nx/0.60,0.0,1.0);
      float upperTorso=smoothstep(vCut-0.005,vCut+0.005,ny);
      float upperSleeve=smoothstep(0.545,0.555,ny);
      float isSleeve=smoothstep(0.58,0.62,nx);
      float skyMask=mix(upperTorso,upperSleeve,isSleeve);
      float collarMask=smoothstep(0.892,0.905,ny)*(1.0-smoothstep(0.38,0.44,nx));
      skyMask*=1.0-collarMask;
      diffuseColor.rgb=mix(darkCol,skyCol,skyMask);
    }`;
  }
  if(name==='JacketSide'){
    return 'diffuseColor.rgb=vec3(0.011,0.023,0.038)*(0.62+0.46*diffuseColor.g);';
  }
  if(name==='JacketStripe'){
    return 'diffuseColor.rgb=vec3(0.88,0.91,0.95)*(0.88+0.14*diffuseColor.b);';
  }
  if(name==='PoloMain'){
    if(partKey==='Open'){
      return `{
        float ny=clamp((vSkyPos.y-${b.pY0.toFixed(4)})/${b.pSpan.toFixed(4)},0.0,1.0);
        float lum=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));
        float sh=mix(0.76,1.06,clamp(lum*1.32,0.0,1.0));
        vec3 innerDark=vec3(0.013,0.025,0.042)*sh;
        vec3 innerSky=vec3(0.39,0.62,0.81)*sh;
        diffuseColor.rgb=mix(innerSky,innerDark,smoothstep(0.77,0.81,ny));
      }`;
    }
    // 天蓝夏装 Polo：冰天蓝衣身 + 像素级锐利纯白插肩短袖 + 纯白翻领带细藏青边
    return `{
      float ny=clamp((vSkyPos.y-${b.pY0.toFixed(4)})/${b.pSpan.toFixed(4)},0.0,1.0);
      float nx=abs(vSkyPos.x)/${b.pX.toFixed(4)};
      float lum=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));
      float sh=mix(0.78,1.06,clamp(lum*1.30,0.0,1.0));
      vec3 skyCol=vec3(0.39,0.62,0.81)*sh;
      vec3 whiteCol=vec3(0.89,0.92,0.96)*sh;
      vec3 trimCol=vec3(0.012,0.024,0.042)*sh;
      float raglanLine=0.515-0.215*smoothstep(0.66,0.90,ny);
      float sleeveMask=smoothstep(raglanLine-0.006,raglanLine+0.006,nx);
      float collarMask=smoothstep(0.885,0.898,ny);
      float whiteMask=clamp(max(sleeveMask,collarMask),0.0,1.0);
      vec3 col=mix(skyCol,whiteCol,whiteMask);
      float collarEdge=smoothstep(0.878,0.886,ny)*(1.0-smoothstep(0.896,0.905,ny))*smoothstep(0.015,0.028,vSkyPos.z)*(1.0-smoothstep(0.27,0.33,nx));
      diffuseColor.rgb=mix(col,trimCol,collarEdge*0.9);
    }`;
  }
  if(name==='PoloSide'){
    return partKey==='Open'
      ? 'diffuseColor.rgb=vec3(0.013,0.025,0.042)*(0.64+0.42*diffuseColor.g);'
      : 'diffuseColor.rgb=vec3(0.37,0.59,0.78)*(0.78+0.28*diffuseColor.g);';
  }
  if(name==='Cloth'&&(partKey==='Polo'||partKey==='Open')){
    return 'if(diffuseColor.g>diffuseColor.r+.03 && diffuseColor.b>diffuseColor.g && diffuseColor.g>.62) diffuseColor.rgb=vec3(0.88,0.91,0.95);';
  }
  if(name==='PantsMain'){
    // 天蓝款长裤：深藏青裤身 + 左右外侧两条平行白竖条
    return `{
      vec3 pantDark=vec3(0.010,0.015,0.024)*(0.66+0.44*diffuseColor.b);
      float ny=clamp((vSkyPos.y-${b.lY0.toFixed(4)})/${b.lSpan.toFixed(4)},0.0,1.0);
      float zSeam=(
        mix(0.0005,-0.0056,smoothstep(0.08,0.24,ny))
        +mix(0.0,0.0177,smoothstep(0.26,0.50,ny))
        +mix(0.0,-0.0158,smoothstep(0.52,0.82,ny))
        +mix(0.0,0.0038,smoothstep(0.86,1.00,ny))
      )*${b.lZScale.toFixed(4)};
      float dz=abs(vSkyPos.z-zSeam)/${b.lZScale.toFixed(4)};
      float outerSide=smoothstep(0.62,0.72,abs(vSkyPos.x)/${b.lX.toFixed(4)})*smoothstep(0.15,0.42,vSkyNorm.x*sign(vSkyPos.x));
      float twin=smoothstep(0.0038,0.0050,dz)*(1.0-smoothstep(0.0126,0.0138,dz))*outerSide;
      diffuseColor.rgb=mix(pantDark,vec3(0.88,0.91,0.95),twin);
    }`;
  }
  if(name==='PantsStripe'){
    // 将单道中缝细管染回深藏青，作为两条平行白条之间的中缝间隔
    return 'diffuseColor.rgb=vec3(0.010,0.015,0.024)*(0.66+0.44*diffuseColor.b);';
  }
  return '';
}
function fabric(m,partKey,tone,rigId){
  const name=m.name||'';
  if(name==='Shell'&&tone!=='Sky')return m;
  let code='',fragCode='',key='';
  if(tone==='Gold'&&Object.hasOwn(goldRules,name)){
    code=goldRules[name];key='gold-'+name;
  }else if(tone==='Sky'){
    fragCode=skyFrag(name,partKey,rigId);
    if(!fragCode)return m;
    key='sky-f2-'+rigId+'-'+partKey+'-'+name;
  }else if(tone==='Lime'&&partKey==='Polo'&&name==='Cloth'){
    code='if(vColor.g>vColor.r+.035 && vColor.b>vColor.g && vColor.g>.68) vColor.rgb=vec3(.57,1.,.068)*vColor.g;';
    key='lime-polo-trim';
  }else return m;
  if(!variants.has(m))variants.set(m,new Map());
  const cache=variants.get(m);
  if(!cache.has(key)){
    const alt=m.clone();
    alt.customProgramCacheKey=()=>key;
    alt.onBeforeCompile=shader=>{
      if(fragCode){
        shader.vertexShader='varying vec3 vSkyPos;\nvarying vec3 vSkyNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          vSkyPos=position;
          vSkyNorm=normal;`);
        shader.fragmentShader='varying vec3 vSkyPos;\nvarying vec3 vSkyNorm;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          ${fragCode}`);
      }else{
        shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
          #ifdef USE_COLOR
            ${code}
          #endif`);
      }
    };
    cache.set(key,alt);
  }
  return cache.get(key);
}
const models = new Map();
export function loadStudent(id) {
  if (!Object.hasOwn(cast,id)) throw Error('Unknown classmate');
  if (!models.has(id)) models.set(id,import('../streaming.js').then(async({delivery,inflate})=>{
    const buffer=await inflate((await delivery())[id]);
    return new GLTFLoader().parseAsync(buffer,'');
  })
    .catch(e=>{models.delete(id);throw e}));
  return models.get(id);
}
let shade;
function contactShadow() {
  if (!shade) {
    const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,2,32,32,32);
    g.addColorStop(0,'rgba(19,16,12,.63)');g.addColorStop(.5,'rgba(19,16,12,.28)');g.addColorStop(1,'rgba(19,16,12,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);shade=new T.CanvasTexture(c);
  }
  const o=new T.Mesh(new T.PlaneGeometry(.235,.39),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  o.rotation.x=-Math.PI/2;return o;
}
export function student(id,source) {
  const root=new T.Group(),body=source.scene.clone(true),parts={},pairs=new Map(),palettes=new Map();
  root.userData.noProbe=true;root.add(body);
  function link(a,b){pairs.set(a,b);a.children.forEach((c,i)=>link(c,b.children[i]))}
  link(source.scene,body);
  for(const [orig,o] of pairs){
    if(o.userData.part)parts[o.userData.part]=o;
    if(!orig.isSkinnedMesh)continue;
    const skeleton=orig.skeleton;
    if(!palettes.has(skeleton))palettes.set(skeleton,new T.Skeleton(skeleton.bones.map(b=>pairs.get(b)),skeleton.boneInverses));
    o.bind(palettes.get(skeleton),orig.bindMatrix);o.frustumCulled=false;o.receiveShadow=true;
  }
  const mixer=new T.AnimationMixer(body), clips=new Map(source.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  let current=null,phase=0;
  const bone=n=>body.getObjectByName(n);
  root.updateMatrixWorld(true);
  const legs=['L','R'].map(side=>{
    const hip=bone('Thigh'+side),knee=bone('Shin'+side),foot=bone('Foot'+side),shadow=contactShadow();
    root.add(shadow);
    return {hip,knee,foot,shadow,ankle:foot.getWorldPosition(new T.Vector3()).y,level:foot.getWorldQuaternion(new T.Quaternion()),a:knee.position.length(),b:foot.position.length()};
  });
  const cloth=[];
  for(const key of [...Object.keys(choices.coat),...Object.keys(choices.pants)])parts[key].traverse(o=>{
    if(o.isMesh&&o.geometry.attributes.color)cloth.push([o,o.material,key]);
  });
  function dress(s) {
    const clean=outfit(s);
    for(const [o,m,key] of cloth)if(key===clean.coat||key===clean.pants)o.material=fabric(m,key,clean.tone,id);
    for(const [name,p] of Object.entries(parts))p.visible=['Base',clean.head,clean.coat,clean.pants].includes(name);
  }
  // The file has a duplicate last frame. Sample by travel, not by monitor refresh.
  // PropertyMixer omits unchanged tracks. Undo post-animation IK before sampling,
  // otherwise the 2 mm floor allowance accumulates when stationary.
  const pelvis=bone('Pelvis'),pelvisY=pelvis.getWorldPosition(new T.Vector3()).y;
  const upper=['Spine','Head','UpperArmL','UpperArmR','ForearmL','ForearmR'].map(bone);
  const restPose=[...legs.flatMap(l=>[l.hip,l.knee,l.foot]),...upper].map(b=>[b,b.quaternion.clone()]);
  const sampled=restPose.map(([b,q])=>[b,q.clone()]);
  function posture(squat,air,lean){
    const [back,head,left,right,el,er]=upper;
    const tilt=.41*squat+.13*air+lean;
    back.rotateX(tilt);head.rotateX(-.8*tilt);
    for(const arm of [left,right])arm.rotateX(-.7*squat-.45*air);
    for(const fore of [el,er])fore.rotateX(-.64*squat-.72*air);
    left.rotateZ(-.25*air);right.rotateZ(.25*air);
  }
  let book;
  function reading(){
    if(!book){
      book=new T.Group();root.add(book);
      const geometry=new T.BoxGeometry();
      const cover=new T.MeshStandardMaterial({color:0x317375});
      const paper=new T.MeshStandardMaterial({color:0xfff4d8});
      for(const side of [-1,1]){
        const page=new T.Group();book.add(page);
        page.rotation.y=side*.21;
        for(const [mat,y,z,w,h,d] of [[cover,0,0,.176,.245,.009],[paper,0,-.011,.17,.236,.015]]){
          const mesh=new T.Mesh(geometry,mat);
          mesh.scale.set(w,h,d);mesh.position.set(side*.088,y,z);page.add(mesh);
        }
      }
    }
    book.visible=true;book.rotation.x=.54;
    book.position.set(0,id==='A'?1.15:1.10,.38);
    upper[1].rotateX(.26);
    // Solve the two arms to the bottom corners of the open book.
    const pos=b=>b.getWorldPosition(new T.Vector3());
    function aim(parent,child,target){
      const p=pos(parent);
      const q=new T.Quaternion().setFromUnitVectors(pos(child).sub(p).normalize(),target.clone().sub(p).normalize());
      q.multiply(parent.getWorldQuaternion(new T.Quaternion()));
      parent.quaternion.copy(parent.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));
    }
    for(const side of [1,-1]){
      const tag=side===1?'L':'R',arm=bone('UpperArm'+tag),el=bone('Forearm'+tag),hand=bone('Hand'+tag);
      const target=book.localToWorld(new T.Vector3(side*.166,-.081,-.046));
      const p=pos(arm),axis=target.clone().sub(p),d=axis.length();axis.normalize();
      const a=p.distanceTo(pos(el)),b=pos(el).distanceTo(pos(hand)),l=(a*a-b*b+d*d)/(2*d);
      const pole=new T.Vector3(side*.4,-1,0).applyQuaternion(root.quaternion);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      aim(arm,el,p.addScaledVector(axis,l).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-l*l))));
      aim(el,hand,target);
    }
    root.updateMatrixWorld(true);
  }
  function resetClass(){
    if(book)book.visible=false;
    body.position.set(0,0,0);
    for(const leg of legs)leg.shadow.visible=true;
    for(const [b,q] of restPose)b.quaternion.copy(q);
    for(const [b,q] of sampled)q.copy(b.quaternion);
  }
  function sit(variant=0,t=0){
    for(const a of clips.values())if(a.isRunning())a.stop();
    current=null;
    for(const [b,q] of restPose)b.quaternion.copy(q);
    // Lower pelvis cleanly onto classroom stool top (0.437 m), thighs forward (+Z), shins vertical down.
    body.position.set(0,-(pelvisY-.505),-.025);
    const [legL,legR]=legs;
    legL.hip.rotateX(-1.46);legL.hip.rotateZ(.06);legL.knee.rotateX(1.48);
    legR.hip.rotateX(-1.46);legR.hip.rotateZ(-.06);legR.knee.rotateX(1.48);
    for(const l of legs)l.shadow.visible=false;
    const [back,head,left,right,el,er]=upper;
    const breathe=Math.sin(t*1.6+variant*1.7);
    if(variant===4){
      // Noon nap on desk (午休趴桌小憩)
      back.rotateX(.56+.015*breathe);
      head.rotateX(.42);head.rotateY(.28);
      left.rotateX(-1.12);left.rotateZ(-.22);el.rotateX(-1.08);el.rotateZ(.48);
      right.rotateX(-1.12);right.rotateZ(.22);er.rotateX(-1.08);er.rotateZ(-.48);
    }else if(variant===1){
      // Writing / taking notes in notebook
      const write=Math.sin(t*6.2+variant);
      back.rotateX(.18+.01*breathe);
      head.rotateX(.26);head.rotateY(-.05+.04*Math.sin(t*.8));
      left.rotateX(-.78);left.rotateZ(-.10);el.rotateX(-.82);el.rotateZ(.28);
      right.rotateX(-.82+.03*write);right.rotateZ(.12);er.rotateX(-.88+.06*write);er.rotateZ(-.26);
    }else if(variant===2){
      // Alternating glance between textbook and front blackboard/screen
      const glance=Math.sin(t*.55+variant*2.1);
      back.rotateX(.12+.01*breathe);
      head.rotateX(.08+.16*glance);head.rotateY(.09*Math.sin(t*.38+variant));
      left.rotateX(-.74);left.rotateZ(-.08);el.rotateX(-.78);el.rotateZ(.20);
      right.rotateX(-.74);right.rotateZ(.08);er.rotateX(-.78);er.rotateZ(-.20);
    }else if(variant===3){
      // Attentive slight head tilt, right arm bent higher near desk
      back.rotateX(.08+.012*breathe);
      head.rotateX(-.06);head.rotateZ(.09*Math.sin(t*.45+variant));head.rotateY(.10*Math.cos(t*.35+variant));
      left.rotateX(-.68);left.rotateZ(-.06);el.rotateX(-.74);el.rotateZ(.18);
      right.rotateX(-.92);right.rotateZ(.14);er.rotateX(-1.05);er.rotateZ(-.22);
    }else{
      // Upright attentive listening toward front blackboard & electronic screen
      back.rotateX(.05+.012*breathe);
      head.rotateX(-.08+.03*Math.sin(t*.7+variant));head.rotateY(.12*Math.sin(t*.42+variant*1.3));
      left.rotateX(-.70);left.rotateZ(-.06);el.rotateX(-.76);el.rotateZ(.16);
      right.rotateX(-.70);right.rotateZ(.06);er.rotateX(-.76);er.rotateZ(-.16);
    }
    root.updateMatrixWorld(true);
  }
  function exercise(t=0,offset=0){
    for(const a of clips.values())if(a.isRunning())a.stop();
    current=null;
    for(const [b,q] of restPose)b.quaternion.copy(q);
    body.position.set(0,0,0);
    for(const l of legs){l.shadow.visible=true;l.shadow.position.set(l===legs[0]?.09:-.09,.004,0);l.shadow.material.opacity=.55}
    const beat=(t*2.1+offset)%8;
    const [back,head,left,right,el,er]=upper;
    if(beat<4){
      // Synchronized overhead stretch (伸展运动)
      const s=Math.max(0,Math.sin(beat*Math.PI*.5));
      back.rotateX(-.08*s);head.rotateX(-.10*s);
      left.rotateX(-2.45*s);left.rotateZ(-.32*s);el.rotateX(-.22*s);
      right.rotateX(-2.45*s);right.rotateZ(.32*s);er.rotateX(-.22*s);
    }else{
      // Side expansion / chest stretch (扩胸运动)
      const s=Math.max(0,Math.sin((beat-4)*Math.PI*.5));
      back.rotateX(-.05*s);
      left.rotateX(-1.35*s);left.rotateZ(-.85*s);el.rotateX(-.45*(1-s));
      right.rotateX(-1.35*s);right.rotateZ(.85*s);er.rotateX(-.45*(1-s));
    }
    root.updateMatrixWorld(true);
  }
  function gesture(name,t=0){
    if(!name)return;
    const [back,head,left,right,el,er]=upper;
    const w=Math.sin(t*5.4);
    if(name==='tilt'){
      head.rotateZ(.15);head.rotateY(-.12);head.rotateX(-.06);
      right.rotateX(-.22);er.rotateX(-.55);
    }else if(name==='wave'){
      head.rotateZ(-.14);head.rotateX(-.06);
      right.rotateX(-2.25);right.rotateZ(.46+.16*w);er.rotateX(-.68);er.rotateZ(.24*w);
      left.rotateZ(-.22);el.rotateX(-.32);
    }else if(name==='peace'){
      head.rotateZ(.16);head.rotateX(-.08);
      right.rotateX(-1.72);right.rotateZ(.28);er.rotateX(-1.38);er.rotateZ(-.18);
      left.rotateX(-.38);left.rotateZ(-.24);el.rotateX(-.85);
    }else if(name==='cheers'){
      back.rotateX(-.07);head.rotateX(-.12);
      left.rotateX(-2.32);left.rotateZ(-.42-.08*w);el.rotateX(-.42);
      right.rotateX(-2.32);right.rotateZ(.42+.08*w);er.rotateX(-.42);
    }else if(name==='cool'){
      back.rotateY(.12);head.rotateY(-.18);head.rotateX(-.08);
      left.rotateZ(-.52);left.rotateX(-.18);el.rotateX(-1.12);el.rotateZ(.58);
      right.rotateZ(.52);right.rotateX(-.18);er.rotateX(-1.12);er.rotateZ(-.58);
    }
  }
  function pose(name,cycle,dt,instant=false){
    for(const [bone,q] of sampled)bone.quaternion.copy(q);
    const next=clips.get(name);
    if(current!==next){
      next.reset().setEffectiveWeight(instant?1:0).play();current=next;
    }
    phase=cycle-Math.floor(cycle);
    for(const a of clips.values()){
      if(!a.isRunning())continue;
      const target=Number(a===next);
      let w=instant?target:T.MathUtils.lerp(a.getEffectiveWeight(),target,1-Math.exp(-26*dt));
      if(!target&&w<.002){a.stop();continue}
      a.setEffectiveWeight(w);a.time=(target?phase:(a.time+dt)/a.getClip().duration%1)*a.getClip().duration;
    }
    mixer.update(0);
    for(const [bone,q] of sampled)q.copy(bone.quaternion);
  }
  function dispose(){
    root.removeFromParent();mixer.stopAllAction();mixer.uncacheRoot(body);
    for(const palette of palettes.values())palette.dispose();
    for(const {shadow} of legs){shadow.geometry.dispose();shadow.material.dispose()}
  }
  return {id,source,root,body,legs,parts,pose,posture,sit,reading,resetClass,exercise,gesture,dress,dispose, ...cast[id]};
}
