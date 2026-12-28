import * as T from './three.module.min.js';
import {rng,uniform} from './daylight.js?v=1224';

// Lightweight GPU-driven camera-wrapped weather precipitation (rain streaks & drifting snowflakes).
// Zero per-frame CPU particle loops; automatically hides indoors and in overhead map views.
const vert=`
attribute vec4 aSeed;
uniform float uTime,uRain,uSnow,uWind;
uniform vec3 uCam;
varying vec2 vUv;
varying float vFade;
void main(){
 vUv=uv;
 float mode=step(.5,uSnow);
 vec3 span=vec3(46.,22.,46.);
 vec3 base=aSeed.xyz*span;
 float fallSpeed=mix(14.5+aSeed.w*5.5, 1.55+aSeed.w*.95, mode);
 vec3 drift=mix(vec3(1.8*uWind,-fallSpeed,.9*uWind), vec3(.65*uWind,-fallSpeed,.35*uWind), mode);
 vec3 p=base+drift*uTime;
 if(mode>.5){
  p.x+=sin(uTime*1.35+aSeed.w*19.7)*.65;
  p.z+=cos(uTime*1.12+aSeed.w*13.3)*.55;
 }
 // Wrap smoothly inside a camera-centered box
 vec3 rel=mod(p-uCam+span*.5,span)-span*.5;
 vec3 worldCenter=uCam+rel;
 // Fade particles near volume boundary & near camera lens
 float edge=1.-smoothstep(.72,1.,max(abs(rel.x)/(span.x*.5),abs(rel.z)/(span.z*.5)));
 float vEdge=1.-smoothstep(.75,1.,abs(rel.y)/(span.y*.5));
 float dist=length(rel);
 vFade=edge*vEdge*smoothstep(.9,2.6,dist);
 // Camera-facing cylindrical billboard (vertical streak for rain, soft flake for snow)
 vec3 toCam=normalize(vec3(uCam.x-worldCenter.x,0.,uCam.z-worldCenter.z)+vec3(1e-4,0.,0.));
 vec3 right=normalize(cross(vec3(0.,1.,0.),toCam));
 vec3 up=mix(normalize(vec3(-.11*uWind,1.,-.05*uWind)), vec3(0.,1.,0.), mode);
 vec2 sz=mix(vec2(.014,.56+aSeed.w*.34), vec2(.065+aSeed.w*.055,.065+aSeed.w*.055), mode);
 vec3 wp=worldCenter+right*(position.x*sz.x)+up*(position.y*sz.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;

const frag=`
uniform float uRain,uSnow,uNight,uEvening;
varying vec2 vUv;
varying float vFade;
void main(){
 vec2 c=vUv*2.-1.;
 float alpha=0.;
 vec3 col=vec3(1.);
 if(uSnow>.5){
  float r=dot(c,c);
  alpha=exp(-r*3.6)*.84*uSnow*vFade;
  col=mix(vec3(.95,.97,1.),vec3(.78,.85,.96),uNight);
 }else if(uRain>.5){
  float streak=(1.-c.x*c.x)*(1.-smoothstep(.0,1.,abs(c.y)));
  alpha=max(0.,streak)*.36*uRain*vFade;
  col=mix(vec3(.82,.89,.96),vec3(.96,.84,.72),uEvening*.55);
  col=mix(col,vec3(.52,.62,.76),uNight);
 }
 if(alpha<.01)discard;
 gl_FragColor=vec4(col,alpha);
}`;

export function precipitation(scene,day,tier){
 const count=tier.lite?1400:tier.leaves>=32?3800:2400;
 const rand=rng(20261224);
 const seeds=new Float32Array(count*4);
 for(let i=0;i<count*4;i++)seeds[i]=rand();
 const geo=new T.PlaneGeometry(1,1);
 geo.setAttribute('aSeed',new T.InstancedBufferAttribute(seeds,4));
 const uCam=uniform(new T.Vector3());
 const mat=new T.ShaderMaterial({
  vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{
   uTime:day.clock,uRain:day.rain,uSnow:day.snow,uWind:day.wind,
   uNight:day.night,uEvening:day.evening,uCam
  }
 });
 const mesh=new T.InstancedMesh(geo,mat,count);
 mesh.name='校园天气粒子';mesh.frustumCulled=false;mesh.renderOrder=250;mesh.userData.noProbe=true;
 mesh.visible=false;
 scene.add(mesh);

 return function update(camera,hidden){
  const active=(day.rain.value>.05||day.snow.value>.05)&&!hidden&&!camera.isOrthographicCamera&&camera.position.y<120;
  mesh.visible=active;
  if(active)uCam.value.copy(camera.position);
  return active;
 };
}
