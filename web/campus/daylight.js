import * as T from './three.module.min.js';
export function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export const uniform=value=>({value});
export const weathers={clear:'晴朗',overcast:'微阴',rain:'细雨',snow:'初雪'};

const skyVertex=`varying vec3 ray;
void main(){ray=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}`;

// Physical Rayleigh/Mie scattering + multi-layer volumetric-feel clouds + dynamic overcast/rain/snow mood.
const skyFragment=`uniform sampler2D noiseTex;uniform vec3 solar;uniform float evening,night,overcast,time;
varying vec3 ray;
float n(vec2 p){return texture2D(noiseTex,p*.00390625).r;}
float cloud(vec2 p){float h=.0;float w=.5;for(int i=0;i<6;i++){h+=w*n(p);p=mat2(1.73,-1.04,1.04,1.73)*p+vec2(9.4,1.8);w*=.51;}return h;}
void main(){
 vec3 d=normalize(ray);float alt=max(d.y,.001);float mu=clamp(dot(solar,d),-1.,1.);
 float mass=inversesqrt(alt*alt+.009);vec3 beta=vec3(.052,.103,.206);vec3 transmit=exp(-beta*mass);
 float rayleigh=.75*(1.+mu*mu);float g=.78;float mie=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
 vec3 zenith=mix(vec3(.042,.156,.361),vec3(.065,.15,.32),evening);
 vec3 haze=mix(vec3(.85,1.06,1.32),vec3(1.48,.716,.461),evening);
 vec3 warm=mix(vec3(1.25,1.2,1.04),vec3(1.55,.78,.38),evening);
 vec3 sky=zenith+(1.-transmit)*vec3(.50,.61,.73)*rayleigh;
 sky=mix(haze,sky,smoothstep(-.068,.46,alt));
 sky+=warm*(.019*mie+.13*pow(max(mu,.0),6.))*(1.-.78*overcast);
 vec2 drift=vec2(time*.014,time*.008);
 vec2 p=mat2(1.61,-.63,.63,1.61)*d.xz/(.29+alt)+vec2(3.4,.35)+drift;
 vec2 shear=vec2(n(p*1.38+4.8),n(p*1.13));
 float high=cloud(p*vec2(1.72,2.73)+1.34*shear);
 float low=cloud(p*vec2(1.91,3.2)+1.75*shear+15.7+drift*.6);
 float loCut=mix(.503,.28,overcast),hiCut=mix(.781,.66,overcast);
 float vapor=(mix(.43,.78,overcast)*smoothstep(loCut,hiCut,high)+mix(.24,.56,overcast)*smoothstep(loCut+.05,hiCut-.02,low))*smoothstep(.014,.18,alt);
 float silver=pow(max(mu,0.),8.)*.35*(1.-.65*overcast);
 vec3 cirrus=mix(vec3(1.75,1.86,1.92),vec3(1.76,1.08,.87),evening)*(.61+.55*high+silver);
 vec3 stormCloud=mix(vec3(.72,.78,.85),vec3(.78,.62,.54),evening)*(.66+.42*high);
 cirrus=mix(cirrus,stormCloud,overcast);
 sky=mix(sky,cirrus,min(.96,vapor));
 sky+=warm*(.5*pow(max(mu,0.),160.)+12.*smoothstep(.999931,.99997,mu))*(1.-.92*overcast);
 // Blend overcast mist softly into the upper sky and horizon
 vec3 mistSky=mix(vec3(.64,.71,.79),vec3(.68,.54,.49),evening);
 sky=mix(sky,mistSky,overcast*.48*(1.-.35*alt));
 sky=mix(mix(haze*.64,mistSky*.82,overcast),sky,smoothstep(-.13,.0,d.y));
 if(night>.5){
  float star=pow(n(floor(d.xz/(.48+alt)*420.)),55.)*smoothstep(.02,.52,alt)*(1.-.9*overcast);
  sky=mix(vec3(.064,.091,.155),vec3(.006,.014,.041),smoothstep(.0,.54,alt));
  sky=mix(sky,vec3(.08,.105,.145),overcast*.55);
  sky+=.33*star+(.063+.05*overcast)*vapor+vec3(.6,.72,1.)*(.03*pow(max(mu,0.),18.)+1.8*smoothstep(.99986,.99994,mu))*(1.-.85*overcast);
 }
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function daylight(renderer,scene,sun,hemi,fog,tier,clock){
 const rand=rng(62939);
 const tex=new T.DataTexture(Uint8Array.from({length:65536},()=>255*rand()),256,256,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 const solar=uniform(new T.Vector3()),evening=uniform(0),night=uniform(0);
 const overcast=uniform(0),wind=uniform(1),snow=uniform(0),wet=uniform(0),rain=uniform(0);
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
  vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,
  uniforms:{solar,evening,night,overcast,time:clock,noiseTex:uniform(tex)}
 }));
 sky.frustumCulled=false;sky.name='云层与日轮';sky.renderOrder=300;scene.add(sky);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.shadow.mapSize.setScalar(tier.shadow);sun.shadow.normalBias=.027;sun.shadow.bias=-.000083;
 const canHDR=renderer.extensions.has('EXT_color_buffer_float');
 const probe=new T.WebGLCubeRenderTarget(tier.probe,{type:canHDR?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 // Skip allocating the unused secondary courtyard CubeRT in lite mode to save GPU VRAM.
 const court=tier.lite?probe:new T.WebGLCubeRenderTarget(Math.min(256,tier.probe),{type:canHDR?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const courtyard=tier.lite?null:new T.CubeCamera(.9,340,court);
 if(courtyard)courtyard.position.set(68.4,15.9,207.6);
 const capture=new T.CubeCamera(.7,840,probe);capture.position.set(127.63,18.7,48.71);
 const pmrem=new T.PMREMGenerator(renderer);let ambient=null;

 function apply(dusk,dark=false,weatherMode='clear'){
  const isOver=weatherMode==='overcast',isRain=weatherMode==='rain',isSnow=weatherMode==='snow';
  night.value=+dark;
  evening.value=+dusk;
  overcast.value=isRain?.88:isSnow?.78:isOver?.68:0;
  rain.value=+isRain;
  snow.value=+isSnow;
  wet.value=isRain?1:isOver?.22:0;
  wind.value=isRain?2.25:isSnow?1.55:isOver?1.3:1.0;

  solar.value.set(...(dusk?[-.858,.256,.461]:[.74,.89,-.48])).normalize();
  const sunScale=isRain?.34:isSnow?.48:isOver?.56:1.0;
  sun.color.set(isSnow?0xeaf3ff:isRain?0xcfdcf0:dusk?0xffc68a:0xfff4e3);
  sun.intensity=(dusk?3.9:3.24)*sunScale;
  hemi.color.set(isSnow?0xdce8f8:isRain?0xa8bad0:dusk?0xb6ccf9:0xd5e7ff);
  hemi.groundColor.set(isSnow?0xdce4ee:isRain?0x8a959f:dusk?0xf4c39c:0xe5d3b6);
  hemi.intensity=(dusk?.58:.72)*(isRain?1.22:isSnow?1.34:isOver?1.15:1);
  fog.color.set(isSnow?0xd5e0ec:isRain?0x9fb0c2:isOver?0xbecbd8:dusk?0xf3c2ac:0xc5dff2);
  renderer.toneMappingExposure=(dusk?.89:.94)*(isRain?.92:isSnow?.96:1);

  if(dark){
   solar.value.set(-.4,.48,.76).normalize();sun.color.set(0x9bbcff);sun.intensity=.42*(isRain?.55:1);
   hemi.color.set(isSnow?0xc0d2f0:0xb2caff);hemi.groundColor.set(isSnow?0x8c98b5:0x7a86a9);hemi.intensity=isSnow?.48:.38;
   fog.color.set(isSnow?0x465573:isRain?0x2e3b55:0x38476c);renderer.toneMappingExposure=.79;
  }

  if(tier.lite){
   const dome=new T.Scene(),sphere=sky.clone();sphere.visible=true;dome.add(sphere);
   capture.update(renderer,dome);
   const env=pmrem.fromCubemap(probe.texture);scene.environment=env.texture;
   scene.environmentIntensity=dark?.28:dusk?.38:.42;ambient?.dispose();ambient=env;
   renderer.shadowMap.needsUpdate=true;return;
  }
  const oldSky=sky.visible;sky.visible=true;const oldFog=scene.fog;scene.fog=fog;
  const hidden=scene.children.filter(o=>o.visible&&(o.userData.noProbe||o.name.startsWith('screen')||o.isInstancedMesh&&o.count===0));
  hidden.forEach(o=>o.visible=false);const prev=scene.environment;scene.environment=null;
  sun.position.set(128,10,49).addScaledVector(solar.value,226);sun.target.position.set(128,10,49);
  try{capture.update(renderer,scene);courtyard?.update(renderer,scene)}finally{hidden.forEach(o=>o.visible=true);scene.environment=prev;sky.visible=oldSky;scene.fog=oldFog}
  const dome=new T.Scene();const sphere=sky.clone();sphere.visible=true;dome.add(sphere);
  const env=pmrem.fromScene(dome,0,.1,400);scene.environment=env.texture;scene.environmentIntensity=dark?.28:dusk?.38:.42;ambient?.dispose();ambient=env;renderer.shadowMap.needsUpdate=true;
 }
 return {apply,court,solar,evening,night,overcast,wind,snow,wet,rain,probe:uniform(probe.texture),clock,sky};
}
