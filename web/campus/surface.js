import * as T from './three.module.min.js';
import {rng,uniform} from './daylight.js?v=1224';
function detailNoise(){
 const n=256,data=new Uint8Array(n*n*4),rand=rng(90421);
 // Periodic value noise helper for seamless tiling across world meters.
 const g1=new Float32Array(16*16),g2=new Float32Array(64*64);
 for(let i=0;i<g1.length;i++)g1[i]=rand();
 for(let i=0;i<g2.length;i++)g2[i]=rand();
 const sample=(grid,size,u,v)=>{
  const x=u*size,y=v*size,x0=Math.floor(x)%size,y0=Math.floor(y)%size;
  const x1=(x0+1)%size,y1=(y0+1)%size,fx=x-Math.floor(x),fy=y-Math.floor(y);
  const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const a=grid[y0*size+x0],b=grid[y0*size+x1],c=grid[y1*size+x0],d=grid[y1*size+x1];
  return (a*(1-sx)+b*sx)*(1-sy)+(c*(1-sx)+d*sx)*sy;
 };
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=(y*n+x)*4;
  // R: fine granite/mineral speckle; G: organic mid-scale mottling; B: subtle hairline/weathering streak
  const fine=rand()*.55+sample(g2,64,u,v)*.45;
  const mottle=sample(g1,16,u,v)*.62+sample(g2,64,u,v)*.38;
  const streak=sample(g1,16,u*2%1,v*.5)*.55+sample(g2,64,u,v*2%1)*.45;
  data[i]=Math.round(fine*255);
  data[i+1]=Math.round(mottle*255);
  data[i+2]=Math.round(streak*255);
  data[i+3]=255;
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}

// Embedded images use UV0 and glTF's top-left origin. Decode once for albedo, normals and packed ORM.
export async function materials(gltf,images,tier,nav){
 const contact=contactField(nav,tier);
 const detail=detailNoise();
 const uWet=uniform(0),uSnow=uniform(0);
 const maps=await Promise.all(gltf.textures.map(async t=>{
  const im=gltf.images[t.source],bytes=images[im.bufferView];
  const bitmap=await createImageBitmap(new Blob([bytes],{type:im.mimeType}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const x=new T.Texture(bitmap);x.name=im.name;x.flipY=false;x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=tier.aniso;x.needsUpdate=true;return x;
 }));
 const use=d=>d?maps[d.index]:null;
 const mats=gltf.materials.map((rec,j)=>{
  const p=rec.pbrMetallicRoughness,[r,g,b,a]=p.baseColorFactor||[1,1,1,1],albedo=use(p.baseColorTexture),orm=use(p.metallicRoughnessTexture);
  if(albedo)albedo.colorSpace=T.SRGBColorSpace;
  const opt={name:rec.name,color:new T.Color(r,g,b),vertexColors:true,roughness:p.roughnessFactor,metalness:p.metallicFactor,normalMap:use(rec.normalTexture),map:albedo,aoMap:use(rec.occlusionTexture),roughnessMap:orm,metalnessMap:orm,transparent:rec.alphaMode==='BLEND',opacity:a,side:rec.doubleSided?T.DoubleSide:T.FrontSide,flatShading:j===0};
  // Far & Main Gate vertex-colored geometry: inject world-space PBR surface realism (stone pavers,
  // granite monolith, red brick, planter turf, glass bridge reflections, tree contact AO & weather)
  // while preserving crisp crimson calligraphy and golden plaques.
  if(!j){
   const farMat=new T.MeshStandardMaterial(opt);
   farMat.customProgramCacheKey=()=>'gate-real24';
   farMat.userData.wet=uWet;farMat.userData.snow=uSnow;
   farMat.userData.probe={value:null};farMat.userData.night={value:0};
   farMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 xcWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nxcWorld=position;');
    s.uniforms.xcContact={value:contact};
    s.uniforms.xcDetail={value:detail};
    s.uniforms.xcWet=uWet;
    s.uniforms.xcSnow=uSnow;
    s.uniforms.xcProbe=farMat.userData.probe;
    s.uniforms.xcNight=farMat.userData.night;
    s.fragmentShader='uniform sampler2D xcContact,xcDetail;uniform samplerCube xcProbe;uniform float xcWet,xcSnow,xcNight;varying vec3 xcWorld;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 xcWN=normalize(cross(dFdx(xcWorld),dFdy(xcWorld)));
      float xcUp=smoothstep(.60,.88,abs(xcWN.y))*step(0.,xcWN.y+.001);
      float xcVert=1.-abs(xcWN.y);
      float xcDist=length(cameraPosition-xcWorld);
      float xcNear=1.-smoothstep(45.,145.,xcDist);
      vec3 vc=diffuseColor.rgb;
      float xcRedSign=step(.15,vc.r)*step(vc.g*2.8+.035,vc.r)*step(vc.b*2.8+.035,vc.r)*(1.-step(.11,vc.g));
      float xcGold=step(.38,vc.r)*step(.16,vc.g)*step(vc.b*1.85,vc.r)*step(vc.b,.34);
      float xcGlass=xcVert*step(.075,vc.b)*smoothstep(.035,.13,vc.b-vc.r)*smoothstep(.008,.085,vc.b-vc.g*.84);
      float xcGrass=smoothstep(.010,.042,vc.g-max(vc.r,vc.b))*(1.-xcGlass);
      float xcBrick=xcVert*smoothstep(.035,.11,vc.r-vc.g)*step(.014,vc.g)*(1.-xcRedSign)*(1.-xcGold);
      float xcStone=clamp(1.-xcRedSign-xcGold-xcGlass-xcGrass-xcBrick,0.,1.);
      vec3 detF=texture2D(xcDetail,xcWorld.xz*.42).rgb;
      vec3 detM=texture2D(xcDetail,xcWorld.xz*.078+vec2(.17,.31)).rgb;
      vec3 detW=texture2D(xcDetail,vec2((xcWorld.x+xcWorld.z)*.28,xcWorld.y*.22)).rgb;
      // 1. Stone plaza paving & stairs: granite speckle, subtle ashlar paver tone, fwidth-AA joints & wear
      if(xcStone*xcUp>.02){
       vec2 tileUv=xcWorld.xz/vec2(1.2,0.6);
       vec2 tileId=floor(tileUv);
       float tileRnd=fract(sin(dot(tileId,vec2(127.1,311.7)))*43758.5453);
       vec2 fw=fwidth(tileUv);
       vec2 distEdge=.5-abs(fract(tileUv)-.5);
       float aaLine=1.-smoothstep(0.,max(fw.x,.012)*1.55,distEdge.x)*smoothstep(0.,max(fw.y,.012)*1.55,distEdge.y);
       float seam=aaLine*(1.-smoothstep(.12,.34,max(fw.x,fw.y)))*xcNear;
       float grain=.925+.105*detF.r+.055*(detM.g-.5)+.042*(tileRnd-.5);
       float wear=1.-.04*smoothstep(.35,.78,detM.b)*xcNear;
       diffuseColor.rgb*=mix(1.,grain*wear*(1.-.075*seam),xcStone*xcUp);
      }
      // 2. Vertical stone walls & entrance monument: fine granite speckle + subtle base weathering
      if(xcStone*xcVert>.02){
       float baseSplash=(1.-smoothstep(0.,.75,min(abs(xcWorld.y-1.15),abs(xcWorld.y-8.16))))*.16;
       float stoneTex=.92+.11*detW.r+.06*(detW.g-.5)-baseSplash;
       diffuseColor.rgb*=mix(1.,stoneTex,xcStone*xcVert);
      }
      // 3. Planter grass & shrubs: multi-frequency organic turf + dry grass & soil undertones
      if(xcGrass>.02){
       vec3 gFine=texture2D(xcDetail,xcWorld.xz*1.15).rgb;
       float dry=smoothstep(.44,.76,detM.g*.62+gFine.r*.38);
       vec3 grassTint=mix(vec3(.76,.88,.72),vec3(1.18,1.08,.76),dry)*(.78+.38*gFine.g);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*grassTint,xcGrass);
      }
      // 4. Red brick upper facades: fired-clay batching, fwidth-AA running-bond mortar & eave shade
      if(xcBrick>.02){
       float row=floor(xcWorld.y*13.5);
       vec2 bUv=vec2((xcWorld.x+xcWorld.z)*3.8+.5*mod(row,2.),xcWorld.y*13.5);
       float bSeed=fract(sin(dot(floor(bUv),vec2(41.7,289.3)))*19731.1);
       vec2 bfw=fwidth(bUv);
       vec2 bd=.5-abs(fract(bUv)-.5);
       float bLine=1.-smoothstep(0.,max(bfw.x,.04)*1.3,bd.x)*smoothstep(0.,max(bfw.y,.05)*1.3,bd.y);
       float mortar=bLine*(1.-smoothstep(.16,.42,max(bfw.x,bfw.y)))*xcNear;
       float eave=smoothstep(2.6,3.35,mod(xcWorld.y-8.16,3.5));
       vec3 brickCol=diffuseColor.rgb*(.89+.15*bSeed+.06*(detW.r-.5))*(1.-.14*eave);
       brickCol=mix(brickCol,vec3(.24,.23,.21),mortar*.22);
       diffuseColor.rgb=mix(diffuseColor.rgb,brickCol,xcBrick);
      }
      // 5. Ground contact AO (tree canopy shade + building base occlusion) & weather response
      vec2 st=(xcWorld.xz+vec2(400.,355.))*.00125;
      float hGround=1.-smoothstep(8.75,10.6,xcWorld.y);
      float occ=texture2D(xcContact,st).r;
      diffuseColor.rgb*=mix(vec3(1.),vec3(occ,occ*.94+.06,occ*.87+.13),hGround*(1.-xcRedSign-xcGold)*.86);
      if(xcWet>.01)diffuseColor.rgb*=mix(1.,.74,xcWet*(.4+.6*xcUp)*(1.-xcGlass));
      if(xcSnow>.01){
       float drift=detM.g*.65+detF.r*.35;
       float cover=xcUp*smoothstep(.18,.68,drift+.38)*xcSnow*(1.-xcRedSign-xcGold);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.94,.98),cover*.78);
      }`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.82,xcStone*xcUp);
      roughnessFactor=mix(roughnessFactor,.12,xcGlass);
      roughnessFactor=mix(roughnessFactor,.32,xcGold);
      roughnessFactor=mix(roughnessFactor,.26,xcWet*xcUp*(1.-xcGrass));`)
     .replace('#include <opaque_fragment>',`
      if(xcGlass>.05){
       vec3 vRay=normalize(xcWorld-cameraPosition);
       vec3 refl=reflect(vRay,xcWN);
       float fres=pow(1.-abs(dot(vRay,xcWN)),3.2);
       vec2 pUv=vec2(abs(xcWN.x)>.7?xcWorld.z:xcWorld.x,xcWorld.y-8.16);
       float pane=fract(sin(dot(floor(pUv/vec2(2.2,3.4)),vec2(17.2,71.5)))*1294.3);
       float blind=smoothstep(2.15-.65*pane,2.20-.65*pane,mod(pUv.y,3.4))*step(.58,pane);
       vec3 envCol=textureCube(xcProbe,normalize(refl+vec3(.004*pane,.016*pane,0.))).rgb;
       if(!(dot(envCol,envCol)<80.))envCol=vec3(.12,.22,.34);
       vec3 glassLit=mix(outgoingLight*(.46+.36*pane)+vec3(.03,.06,.09),vec3(.22,.20,.16),blind*.42);
       glassLit+=envCol*vec3(.34,.44,.52)*(.48+.38*fres)*(1.-.45*blind)+vec3(.09,.13,.17)*fres;
       glassLit+=xcNight*step(.55,pane)*vec3(.52,.28,.12)*(.65+.35*pane)*(1.-.55*blind);
       outgoingLight=mix(outgoingLight,glassLit,xcGlass);
      }
      #include <opaque_fragment>`);
   };
   return farMat;
  }
  const m=rec.name==='curtain'?new T.MeshPhysicalMaterial({...opt,depthWrite:false,ior:1.51,clearcoat:.52,clearcoatRoughness:.085}):new T.MeshStandardMaterial(opt);
  // Fragment coordinates stay in metres. Two non-aligned frequencies prevent tiling on broad lawns.
  const turf=rec.name.startsWith('turf-'),road=/^(asphalt|plaza-street|granite-透水|plaza-inlay|plaza-db|granite-横向)/.test(rec.name);
  const stone=/^(granite-post|granite-base|granite-tread|plaza-gallery|stucco-lime|masonry-red|fins)/.test(rec.name);
  if(turf||road||stone){
   const code=turf?`
    vec2 p=xcWorld.xz;
    vec3 soilA=texture2D(map,p*.0341).rgb,soilB=texture2D(map,mat2(.72,-.69,.69,.72)*p*.131).rgb;
    vec3 detT=texture2D(xcDetail,p*.28).rgb;
    float wet=smoothstep(.37,.68,soilA.g*.62+soilB.r*.38);
    float dryPatch=smoothstep(.56,.82,detT.g*.65+soilA.r*.35);
    vec3 turfTone=mix(vec3(.66,.78,.72),vec3(1.22,1.12,.88),wet)*(.68+soilB*.64);
    turfTone=mix(turfTone,vec3(1.16,1.04,.74),dryPatch*.28);
    diffuseColor.rgb*=turfTone*(.84+.32*texture2D(map,p*.83).grg);` : road?`
    vec2 p=xcWorld.xz;
    // Vary by paver instead of superposing a second brick grid, plus realistic aggregate & subtle wear.
    vec2 brick=vec2(floor(8.*vMapUv.y),floor(vMapUv.x*4.+.5*mod(floor(8.*vMapUv.y),2.)));
    float seed=fract(52.982*fract(dot(brick,vec2(.06711,.005837))));
    float aggregate=texture2D(map,mat2(.69,-.72,.72,.69)*p*1.6).r;
    vec3 detR=texture2D(xcDetail,p*.36).rgb;
    float crack=smoothstep(.88,.96,detR.b)*smoothstep(.55,.85,detR.g)*.11;
    diffuseColor.rgb*=(.845+.095*aggregate+.065*seed+.05*(detR.r-.5)-crack);` : `
    vec3 w=xcWorld;
    vec2 p=vec2(w.x+w.z,w.y);
    float patina=texture2D(map,p*vec2(.212,.042)+vec2(.21,.07)).r;
    float level=mod(w.y-8.16,3.50);
    float vertical=1.-abs(normalize(cross(dFdx(w),dFdy(w))).y);
    float shade=smoothstep(2.52,3.29,level)*vertical;
    float splash=(1.-smoothstep(0.,.68,max(0.,w.y-8.32)))*vertical;
    // Warm limewash, cool stone and fired brick batches; subtle rain tracks under eaves.
    float district=smoothstep(-95.,75.,w.x);
    float streak=texture2D(map,vec2(p.x*.73,p.y*.054)).g;
    vec3 wash=mix(vec3(.89,.99,1.04),vec3(1.065,.985,.91),district);
    wash=mix(wash,vec3(.98,1.025,.96),smoothstep(90.,195.,w.x));
    diffuseColor.rgb*=mix(vec3(1.),wash,vertical)*(1.+.14*(streak-.55)*shade);
    diffuseColor.rgb*=(.931+.09*patina)*(1.-.16*shade-.23*splash);`;
   m.customProgramCacheKey=()=>turf?'land24':road?'street24':'stone24';
   m.userData.wet=uWet;m.userData.snow=uSnow;
   m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 xcWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nxcWorld=position;');
    s.uniforms.xcContact={value:contact};
    s.uniforms.xcDetail={value:detail};
    s.uniforms.xcWet=uWet;
    s.uniforms.xcSnow=uSnow;
    const ground=`
     vec2 st=(xcWorld.xz+vec2(400.,355.))*.00125;
     float h=1.-smoothstep(8.52,10.1,xcWorld.y);
     float occ=texture2D(xcContact,st).r;
     diffuseColor.rgb*=mix(vec3(1.),vec3(occ,occ*.94+.06,occ*.87+.13),h*.88);
     vec3 wNorm=normalize(cross(dFdx(xcWorld),dFdy(xcWorld)));
     float upFace=smoothstep(.58,.86,abs(wNorm.y))*step(0.,wNorm.y+.001);
     if(xcWet>.01){
      diffuseColor.rgb*=mix(1.,${road?'.72':'.84'},xcWet*(.45+.55*upFace));
     }
     if(xcSnow>.01){
      float drift=texture2D(map,xcWorld.xz*.043).r;
      float cover=upFace*smoothstep(.16,.68,drift*.7+.48)*xcSnow;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.94,.98),cover*${turf?'.88':road?'.74':'.62'});
     }`;
    s.fragmentShader='uniform sampler2D xcContact,xcDetail;uniform float xcWet,xcSnow;varying vec3 xcWorld;\n'+s.fragmentShader
     .replace('#include <map_fragment>','#include <map_fragment>\n{'+code+ground+'}')
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,${road?'.28':'.46'},xcWet*${road?'.78':'.42'});`);
   };
  }
  if(rec.name==='plaza-gallery'||rec.name==='granite-tread'){
   const baseHook=m.onBeforeCompile;
   m.customProgramCacheKey=()=> 'stone21ceil';
   m.onBeforeCompile=s=>{
    baseHook(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 worldN=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
     if(worldN.y<-.71){diffuseColor.rgb=vec3(.59,.58,.54);normal=nonPerturbedNormal;}`);
   };
  }
  if(rec.name==='lights-hall')m.emissive.setRGB(.49,.43,.31);
  if(rec.name==='gilt')m.emissive.setRGB(.28,.138,.028);
  if(/^windows-/.test(rec.name)){
   m.customProgramCacheKey=()=> 'sash-21';m.userData.court={value:null};
   m.onBeforeCompile=s=>{
    s.uniforms.yard=m.userData.court;s.uniforms.night=m.userData.night;
    s.vertexShader='varying vec3 paneWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaneWorld=position;');
    s.fragmentShader='uniform samplerCube yard;uniform float night;varying vec3 paneWorld;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ray=normalize(paneWorld-cameraPosition),wn=inverseTransformDirection(normal,viewMatrix);
     vec3 v=reflect(ray,wn);float fresnel=pow(1.-abs(dot(ray,wn)),3.);
     vec2 uv=vec2(abs(wn.x)>.7?paneWorld.z:paneWorld.x,paneWorld.y-8.16);
     float pane=fract(sin(dot(floor(uv/vec2(2.16,3.5)),vec2(17.2,71.5)))*1294.3);
     float blind=smoothstep(2.18-.69*pane,2.22-.69*pane,mod(uv.y,3.5))*step(.61,pane);
     float sky=smoothstep(-.22,.26,v.y);
     outgoingLight=mix(outgoingLight*(.39+.42*pane)+vec3(.033,.061,.085)*sky,vec3(.23,.20,.155),blind*.47)+vec3(.10,.136,.17)*fresnel;
     vec3 bounce=textureCube(yard,normalize(v+vec3(.004*pane,.019*pane,0.))).rgb;
     if(dot(bounce,bounce)<45.)outgoingLight+=bounce*vec3(.276,.38,.43)*(.55+.14*pane+.32*fresnel)*(1.-.53*blind);
     outgoingLight+=night*step(.58,pane)*vec3(.55,.28,.115)*(.62+.35*pane)*(1.-.6*blind);
     #include <opaque_fragment>`);
   };
  }
  if(rec.emissiveFactor)m.emissive.fromArray(rec.emissiveFactor);
  if(rec.name==='title'){m.emissive.setRGB(.084,.0003,.0002)}
  if(rec.name.startsWith('windows')||rec.name==='doors')m.envMapIntensity=1.4;
  return m;
 });
 return mats;
}
export function syncWeather(mats,day){
 for(const m of mats){
  if(m.userData.wet)m.userData.wet.value=day.wet.value;
  if(m.userData.snow)m.userData.snow.value=day.snow.value;
  if(m.userData.night&&m.userData.night!==day.night)m.userData.night.value=day.night.value;
  if(m.userData.probe&&day.probe)m.userData.probe.value=day.probe.value;
 }
}
// Two independent curved films. These are distinct ornamental line motifs, NOT a claimed reading of the inscription.
function film(big){
 const c=document.createElement('canvas');c.width=1792;c.height=1408;const ctx=c.getContext('2d'),rand=rng(1812);ctx.scale(128,128);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='white';ctx.fillStyle='white';
 function stroke(d){ctx.stroke(new Path2D(d))}
 if(big){
  ctx.lineWidth=.64;
  stroke('M .8 2.2 Q 2.35 2.1 3.9 .44 M 3.1 1.2 Q 3.8 3.7 3.25 6.15 Q 2.8 6.32 1.82 5.7 M 1.38 4 Q 3.2 3.72 4.22 2.58 M 9.2 1.6 Q 11.45 1.2 11.85 .12 M 10 2.3 Q 9.3 4.55 10.6 5.55 Q 11.9 3.5 12.3 1.65 M 11.7 3.8 Q 13.42 7.35 13.62 3.8');
  ctx.lineWidth=.42;stroke('M 2 9 Q 1.4 8.2 .1 10 M 10 8.4 Q 10.35 10.1 11 11.4 M 12 8.2 Q 12.3 9.5 11.5 10.4');
 }else{
  const forms=['M-.27 -.28Q0 -.47 .27 -.28L.25 .29Q0 .41 -.25 .29Z M-.18 -.15H.18M-.15 .03Q0 -.06 .15 .03L.13 .18H-.13Z',
   'M-.23 -.19Q-.14 -.34 0 -.17Q.19 -.39 .24 -.17Q0 -.12 0 .07Q-.06 .27 -.22 .35M0 .02Q.18 .08 .25 .31',
   'M-.26 -.25Q.07 -.13 .27 -.3M-.23 -.08Q0 .03 .23 -.08M-.2 .18Q0 .07 .19 .18L.2 .33Q0 .23 -.2 .33Z',
   'M-.25 .36Q-.13 .17 -.19 -.27Q0 -.36 .22 -.25V.29M-.16 -.1H.23M-.15 .06H.21M.06 .31Q-.08 .35 -.13 .22',
   'M-.29 .1Q-.24 -.1 -.05 -.14Q-.35 -.4 -.03 -.32Q.38 -.37 .11 -.15Q.29 -.14 .27 .08Q-.01 .17 -.28 .09M-.24 .34Q0 .15 .25 .33',
   'M-.23 -.34Q-.31 .1 0 -.04Q.29 .12 .25 -.33M-.25 -.2H.24M-.19 .32V.13H.21V.32Q0 .2 -.19 .32',
   'M-.22 -.24C-.44 .18 .37 .19 .23 -.27Q0 -.43 -.22 -.24M-.15 -.13H.15M-.2 .18H.19M-.15 .31Q0 .22 .15 .31'];
  for(let y=0;y<11;y++)for(let x=0;x<14;x++){
   ctx.save();ctx.translate(x+.5,y+.5);ctx.scale(.82+rand()*.23,.84+rand()*.29);ctx.lineWidth=.022+.009*rand();ctx.globalAlpha=.62+rand()*.37;
   stroke(forms[Math.floor(rand()*forms.length)]);if(rand()<.73)stroke('M0 -.39 Q.035 -.11 0 .36');if(rand()<.39)stroke('M-.3 -.02Q-.38 .19 -.32 .28 M.32 .02Q.36 .16 .3 .31');ctx.restore();
  }
 }
 const texture=new T.CanvasTexture(c);texture.anisotropy=4;const g=new T.CylinderGeometry(25.582,25.582,15.84,14,1,true,-Math.PI/8,Math.PI/4);
 const m=new T.MeshBasicMaterial({map:texture,color:big?0x9fe8ee:0xe3eef0,transparent:true,opacity:big?.27:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.15});
 const o=new T.Mesh(g,m);o.name=big?'跨格浅青笔画 · 示意':'古文字细纹 · 示意';o.position.set(127.63,20.765,48.71);o.renderOrder=big?5:6;o.userData.noProbe=true;return o;
}
export function curtain(scene,meshes,day){
 for(const o of meshes){
  if(o.material.userData.court){o.material.userData.court.value=day.court.texture;o.material.userData.night=day.night;o.userData.noProbe=true}
  if(o.material.userData.probe){o.material.userData.probe.value=day.probe.value;o.material.userData.night=day.night}
 }
 const door=meshes.find(o=>o.name==='local:doors').material;
 door.onBeforeCompile=s=>{
  s.uniforms.campusProbe=day.probe;
  s.vertexShader='varying vec3 ws;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nws=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform samplerCube campusProbe;varying vec3 ws;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(cameraPosition-ws);vec3 ref=reflect(-v,inverseTransformDirection(normal,viewMatrix));
   vec3 env=textureCube(campusProbe,ref).rgb;if(!(dot(env,env)<200.))env=vec3(.06,.09,.12);float h=ws.y-8.54;
   float x=abs(ws.x-127.63);float u=abs(mod(x+1.191,2.382)-1.191);
   float handle=(1.-smoothstep(.018,.037,abs(u-.105)))*smoothstep(.63,.67,h)*(1.-smoothstep(1.42,1.46,h));
   float strip=1.-smoothstep(.027,.048,abs(h-2.34));
   outgoingLight=outgoingLight*.54+env*vec3(.158,.212,.264)*(.66+.37*step(2.34,h));
   outgoingLight=mix(outgoingLight,vec3(.044,.047,.048),strip);
   outgoingLight=mix(outgoingLight,vec3(.63,.53,.38),handle);
   #include <opaque_fragment>`);
 };

 const glass=meshes.find(o=>o.name==='local:curtain');glass.renderOrder=4;
 for(const o of meshes){const n=o.material.name;
  if(/^(curtain|interior|lights|title|carmine|backing|portal|doors|metal-深色金属|roof-青灰瓦|granite-石材|granite-米白线脚|lake)/.test(n))o.userData.noProbe=true;
  if(/^interior/.test(n)){let val=Number(n.slice(8));o.material.emissive.setRGB(val*.33,val*.21,val*.13)}
 }
 const m=glass.material;
 // Reflection from real surrounding buildings + sky. Slabs, inner drum, columns and lights stay behind this skin.
 m.onBeforeCompile=s=>{
  s.uniforms.campusProbe=day.probe;s.uniforms.evening=day.evening;
  s.vertexShader='varying vec3 ws;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nws=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform samplerCube campusProbe; uniform float evening; varying vec3 ws;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 view=normalize(cameraPosition-ws);vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
  vec3 curve=normalize(vec3(ws.x-127.63,0.,ws.z-48.71));n=normalize(mix(n,curve,.31));
  vec2 st=vec2(atan(curve.x,curve.z)*17.82535,(ws.y-8.525)/1.44);
  float panel=fract(sin(dot(floor(st),vec2(147.121,37.73)))*13781.53);
  n.y+=(panel-.5)*.009;vec3 reflected=textureCube(campusProbe,reflect(-view,n)).rgb;
  if(!(dot(reflected,reflected)<200.))reflected=vec3(.07,.15,.24);
  float f=pow(1.-clamp(dot(n,view),.0,1.),3.);vec2 edge=abs(fract(st)-.5);
  float rim=1.-.31*smoothstep(.432,.5,max(edge.x,edge.y));
  // Suggest the rail observed behind the curtain. No new rooms or walkable floors added.
  float level=mod(ws.y-8.48,4.032),rail=(1.-smoothstep(.024,.054,abs(level-1.08)));
  rail=max(rail,(1.-smoothstep(.009,.019,abs(fract(st.x*5.)-.5)))*step(.11,level)*step(level,1.04));
  reflected*=1.-.24*rail;
  outgoingLight=(outgoingLight*.26+reflected*vec3(.33,.57,.77)*(.59+.19*panel+.32*f))*rim;
  diffuseColor.a=clamp(opacity+.075+.31*f+.028*panel,.0,.99);
  #include <opaque_fragment>`);
 };
 const fine=film(false),wide=film(true);scene.add(fine,wide);
 return {fine,wide,glass};
}
// Side glyphs are already in the approved mesh. Bake the front triangles into a reusable
// coverage mask in local XZ; the existing thick mesh still takes over at eye distance.
export function screenCard(g,ink,cache){
 const pos=g.attributes.position.array,ids=g.index.array,{min,max}=g.boundingBox;
 const key=[ids.length,min.x,max.x,min.z,max.z,pos[8],pos[14],pos[32]].join();if(cache.has(key))return cache.get(key);
 const w=max.x-min.x,h=max.z-min.z,N=160;const c=document.createElement('canvas');c.width=c.height=N;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.beginPath();
 let count=0;
 for(let j=0;j<ids.length;j+=3){const a=3*ids[j],b=3*ids[j+1],d=3*ids[j+2];
  const ny=(pos[b+2]-pos[a+2])*(pos[d]-pos[a])-(pos[b]-pos[a])*(pos[d+2]-pos[a+2]);
  if(ny<=0||Math.abs(pos[a+1]-pos[b+1])>.00001||Math.abs(pos[d+1]-pos[b+1])>.00001)continue;
  ctx.moveTo(N*(pos[a]-min.x)/w,N*(pos[a+2]-min.z)/h);ctx.lineTo(N*(pos[b]-min.x)/w,N*(pos[b+2]-min.z)/h);ctx.lineTo(N*(pos[d]-min.x)/w,N*(pos[d+2]-min.z)/h);ctx.closePath();count++;
 }
 if(!count)throw Error('Empty relief front');ctx.fill();ctx.lineWidth=.78;ctx.strokeStyle="white";ctx.stroke();const tex=new T.CanvasTexture(c);tex.anisotropy=4;
 const plane=new T.PlaneGeometry(w,h);plane.rotateX(-Math.PI/2);plane.translate((min.x+max.x)/2,max.y,(min.z+max.z)/2);
 const material=ink.clone();material.map=tex;material.transparent=true;material.depthWrite=false;material.alphaTest=.012;material.forceSinglePass=true;material.flatShading=false;
 const card={plane,material};cache.set(key,card);return card;
}
// Sky visibility under trees, alongside real walls and next to planters. Fixed to the footprint,
// unlike the directional shadow. Compute a single-channel map once per load, not on each step.
function contactField(nav,tier){
 const n=tier.leaves>=32?2048:1024,s=n/800;
 const c=document.createElement('canvas');c.width=c.height=n;
 const a=c.getContext('2d',{willReadFrequently:true});a.fillStyle='#fff';a.fillRect(0,0,n,n);
 a.lineJoin='round';a.lineCap='round';a.setTransform(s,0,0,s,400*s,355*s);
 for(const [i,shape] of nav.solid.entries()){
  if(i>27&&i<106)continue;
  const tall=i<28||i===107;
  a.beginPath();shape.forEach(([x,z],j)=>j?a.lineTo(x,z):a.moveTo(x,z));a.closePath();
  for(const [w,f] of (tall?[[9,.046],[6,.073],[4,.083],[2.5,.114],[1.3,.18],[.63,.24]]:[[1.6,.09],[.8,.18]])){
   a.lineWidth=w;a.strokeStyle=`rgba(0,0,0,${f})`;a.stroke();
  }
 }
 for(const [x,y,z,h,r] of nav.grove){
  const radius=r*1.88,shade=a.createRadialGradient(x,z,0,x,z,radius);
  for(const [k,f] of [[0,.66],[.26,.40],[.64,.17],[1,0]])shade.addColorStop(k,`rgba(0,0,0,${f})`);
  a.fillStyle=shade;a.fillRect(x-radius,z-radius,2*radius,2*radius);
 }
 const rgba=a.getImageData(0,0,n,n).data,mask=new Uint8Array(n*n);
 for(let j=0;j<mask.length;j++)mask[j]=rgba[j*4];c.width=c.height=1;
 const result=new T.DataTexture(mask,n,n,T.RedFormat);result.magFilter=T.LinearFilter;result.minFilter=T.LinearMipmapLinearFilter;
 result.generateMipmaps=true;result.needsUpdate=true;return result;
}
