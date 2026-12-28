import {locator,shareOnMap} from './locator.js?v=1225fix';
import {setupFullscreen} from './fullscreen.js?v=1225land';
import {furnish} from './classroom-props.js?v=1228photo';
import {createCCD} from './ccd.js?v=1225hud';
import {pointing} from './point.js';
import {indoorLight,classroomFinish,transoms} from './classroom.js?v=platform2';
import {buildAccess} from './access.js?v=1225rooms';
import {buildClassroomPortals} from './classroom-portals.js?v=1225rooms';
import {buildClassroomVariant,CLASSROOM_VARIANTS} from './students/classroom-variants.js?v=1228photo';
import {label} from './interface.js?v=1225hud';
import {prepare} from './performance.js?v=stream2';
import {partitionStaticSteps} from './visibility.js?v=stream3';
import {createWorldStreamer} from './world-stream.js?v=stream3';
import {account,mapPeople} from './commons.js?v=client1';
import {school} from './students/classroom-cast.js?v=1228fast';
import {cast,packLook} from './students/rig.js?v=1225sky';
import {gameClock} from './world-time.js?v=1224g';
import {crowd} from './peers.js?v=client1';
import {openContact} from '../youfang.js?v=1225c';
import {chaseCamera} from './students/camera.js';
import {obstructionSteps} from './motion.js?v=adapt1';
import {guidedPath} from './students/guide.js';
import {mobility,walkSpeed} from './students/mobility.js';
import {venues} from './students/venues.js?v=entry24';
import {interior as buildInterior} from './students/interiors.js?v=1225b';
import {levels} from './quality.js?v=1228fast';
import {daylight,uniform,weathers} from './daylight.js?v=1224';
import {curtain,materials,screenCard,syncWeather} from './surface.js?v=real24';
import {galleryFinish} from './gallery.js?v=class24';
import {basin} from './water.js?v=1224e';
import {grove} from './grove.js?v=1228fast';
import {precipitation} from './weather.js?v=1224';
import {walking,corridorObstacles} from './ground.js?v=1225fix';
import {examSign} from './sign.js';
import {buildLandmarks} from './stele.js?v=1228photo';
import {createHudController} from './hud.js?v=1225land';
import * as T from './three.module.min.js';

const $=id=>document.getElementById(id), canvas=$('view'),pi=Math.PI,rad=pi/180,V=T.Vector3;
let timer;function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3600)}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>Math.round(x*100)/100,mod=x=>(x%360+360)%360;
const isTouchInput=()=>document.body.dataset.inputMode==='touch';
let dusk=false,play='lobby',look,updatePeers;
function download(files,lite,progress){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./load-map.js?v=1228fast',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{
   if(data.status){progress(data.status);return}
   worker.terminate();if(data.error)reject(Error(data.error));else resolve(data);
  };
  worker.onerror=()=>{worker.terminate();reject(Error('地图解码失败'))};
  worker.postMessage({files,lite});
 });
}
export async function build(grade,lighting,progress,classroomMode='portal'){
 const tier=levels[grade]||levels[0],compact=grade<3,lite=Boolean(tier.lite),ultraLite=Boolean(tier.ultraLite),hasShadow=tier.shadow>0;
 const files=compact?["model-8edda208913b98f4.bin", "model-4aaac6c82f5bd18a.bin", "model-335a769be59a9b08.bin", "model-f9dbc33519b3b7b7.bin"]:["model-6350ec89b134507c.bin", "model-d645eacba047746a.bin", "model-41261b7ea20b7266.bin", "model-9eaea4a348937f65.bin", "model-69049d25bdc3826e.bin"];
 const [nav,payload]=await Promise.all([
  fetch('./nav.json?v=1222').then(r=>{if(!r.ok)throw Error('导航载入失败');return r.json()}),
  download(files,lite,progress)
 ]);
 const {gltf,arrays,images}=payload;
 const renderer=new T.WebGLRenderer({canvas,antialias:!lite,alpha:false,powerPreference:ultraLite?'low-power':lite?'default':'high-performance'});
 const imageCount=gltf.images.length,uvMeshCount=gltf.meshes.filter(o=>o.primitives[0].attributes.TEXCOORD_0!==undefined).length;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.12,ultraLite?900:1350),ortho=new T.OrthographicCamera(-1,1,1,-1,1,2500);
 const hemi=new T.HemisphereLight(0xfffdf3,0xc4d3da,1.77),sun=new T.DirectionalLight(0xfff6e9,2.02);
 scene.add(hemi,sun,sun.target);renderer.shadowMap.enabled=hasShadow;sun.castShadow=hasShadow;if(hasShadow){renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;sun.shadow.mapSize.setScalar(tier.shadow);sun.shadow.bias=-.00009;sun.shadow.normalBias=.036}
 progress('准备建筑、植被与光照…');
 await new Promise(r=>setTimeout(r,0));
 const mats=await materials(gltf,images,tier,nav),meshes=[],signs=[],red=new T.MeshStandardMaterial({name:'侧屏字',flatShading:true,roughness:.39,metalness:.28,color:0xc3392e,emissive:0x490b08,side:T.DoubleSide});
 for(const mat of mats)if(mat.name.startsWith('room-'))classroomFinish(mat,nav.rooms);
 const screenSide=new Map(),cache=new Map();
 const dropCpu=function(){this.array=null};
 images.length=0;
 function attribute(id,releaseCpu=false){
  const a=gltf.accessors[id],n={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[a.type];
  const ba=new T.BufferAttribute(arrays[id],n,arrays[id] instanceof Int8Array || !!a.normalized);
  if(releaseCpu)ba.onUpload(dropCpu);
  return ba;
 }
 function* geometrySteps(){
 for(const [idx,m] of gltf.meshes.entries()){
  yield;
  const p=m.primitives[0],g=new T.BufferGeometry();
  g.setAttribute('position',attribute(p.attributes.POSITION));
  g.setAttribute('color',attribute(p.attributes.COLOR_0,true));
  g.setIndex(attribute(p.indices));
  if(p.attributes.NORMAL!==undefined){
   g.setAttribute('normal',attribute(p.attributes.NORMAL,true));
   g.setAttribute('uv',attribute(p.attributes.TEXCOORD_0));
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  const many=m.name.startsWith('screen'),mat=many?red:mats[p.material],instances=many?gltf.nodes.filter(n=>n.mesh===idx):null,obj=many?new T.InstancedMesh(g,mat,instances.length):new T.Mesh(g,mat);
  if(many){
   // Repeated relief on the library only: retain the relief geometry at eye distance and its
   // actual front faces at a distance. No change to any building or any of the engraved gate.
   const transforms=instances.map(n=>new T.Matrix4().fromArray(n.matrix));transforms.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();screenSide.set(obj,transforms[0].elements[12]<127.63?'left':'right');
   const card=screenCard(g,red,cache);obj.geometry=card.plane;obj.material=card.material;
   if(!compact){
    const relief=new T.InstancedMesh(g,mat,instances.length);relief.frustumCulled=false;relief.castShadow=false;relief.count=0;relief.userData.noProbe=true;scene.add(relief);
    signs.push({relief,obj,transforms,centers:transforms.map(m=>g.boundingSphere.center.clone().applyMatrix4(m))});
   }
  }
  const noShadow=many||mat.name.endsWith('glass')||mat.name==='curtain'||/^(plaza-street|plaza-inlay|asphalt-|granite-(横向|透水|双侧|外道|花岗岩路牙)|turf-(91ab7a|87a46a|草地)|gilt|grooves|corridor-bin-latch|room-rubber)/.test(mat.name)||(lite&&mat.name==='metal-rail');
  obj.castShadow=!noShadow;obj.receiveShadow=true;obj.name=m.name;scene.add(obj);meshes.push(obj);
 }
 }
 await prepare(geometrySteps());
 arrays.length=0;
 progress(classroomMode==='open'?'正在开凿并加载全开放实景教室与走廊…':'铺设楼前台阶、走廊与教室光圈…');
 const access=buildAccess(scene,meshes,nav,classroomMode);
 const classroomPortals=buildClassroomPortals(scene,nav,access.doorPortals,classroomMode);
 document.body.dataset.classroomMode=classroomMode;
 const player=new T.Group();scene.add(player);
 const fog=new T.FogExp2(0xdcebf0,.00148);const keys=new Set(),touch=new Map();let joy=[0,0],stickID,drag,pinch;
 let mode='fly',map=false,first=false,heading=0,pitch=0,speeds={fly:2,walk:2},zoom=1,focus=[-21,40],pin,dirty=true,moving=false,lastShadow='',lastInfo='';
 let lastCssW=0,lastCssH=0,reviewIndex=-1,plan=false,frameNo=-1;
 const pos=new V(),rates=[.25,.5,1,1.5,2,3,5,8],places=nav.places,ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0);
 const showProps=furnish(T,scene,nav.rooms,lite);
 const rooms=indoorLight(T,scene,sun,hemi,Object.values(nav.rooms));
 const clock=uniform(0),day=daylight(renderer,scene,sun,hemi,fog,tier,clock);
 const polishedFloor=galleryFinish(renderer,scene,meshes,nav,tier);
 const glazing=curtain(scene,meshes,day),lod=grove(scene,nav,day,tier,mats),water=basin(renderer,scene,meshes,day,nav,tier),precip=precipitation(scene,day,tier);
 const sides=[meshes.find(o=>o.name==='local:backing'),meshes.find(o=>o.name==='local:carmine')];
 // Split each screen's indices once without detaching the frame or the glazing underneath it.
 for(const obj of sides){const g=obj.geometry,original=g.index.array,pts=g.attributes.position,ids=[[],[]];for(let k=0;k<original.length;k+=3)ids[Number(pts.getX(original[k])>127.63)].push(original[k],original[k+1],original[k+2]);obj.userData.parts=ids.map(x=>new T.BufferAttribute(new Uint32Array(x),1));obj.userData.whole=g.index;obj.userData.empty=new T.BufferAttribute(new Uint32Array(),1)}
 let refresh=true,animated=false,painted=0;
 let weatherKind=lighting.weather||'clear';
 const status=()=>{canvas.dataset.quality=tier.name;canvas.dataset.materials=mats.length;canvas.dataset.images=imageCount;canvas.dataset.uv=uvMeshCount;canvas.dataset.trees=nav.grove.length;canvas.dataset.weather=weatherKind;
 };
 function weather(phase='day',nextWeather=weatherKind){
  weatherKind=Object.hasOwn(weathers,nextWeather)?nextWeather:'clear';
  const dark=phase==='night';
  dusk=phase==='dusk';
  status();canvas.dataset.light=phase;
  for(const m of mats)if(/^(lights-hall|interior|title|gilt)/.test(m.name))m.emissiveIntensity=dark?2.4:dusk?1.5:1;
  day.apply(dusk,dark,weatherKind);syncWeather(mats,day);rooms.remember();
  for(const m of mats)if(m.userData.windowLight)m.userData.windowLight.value=dark?.09:dusk?.92:1.5;
  for(const m of mats)if(m.name==='room-tubes')m.emissive.setScalar(dark?1.18:dusk?.88:.5);
  dirty=refresh=true;lastShadow='';
 }
 $('quality').textContent=grade?'切换流畅模式':'切换标准模式';
 $('quality').onclick=e=>{e.preventDefault();$('tier').children[grade?0:1].click()};
 const windows=transoms(meshes,()=>{lastShadow='';dirty=true});
 let space=null,returnFromClass=null;
 const currentRoom=()=>!space&&!map&&rooms.at(pos.x,pos.y,pos.z)?.room;
 $('options').onclick=()=>{
  hud.closeMoreMenu();hud.releaseLock();
  resetInput();const room=currentRoom();$('roomSettings').hidden=play!=='online'||!room;
  $('sashes').hidden=!!room?.corner;
  if(room)$('sashes').textContent=windows.isOpen(room)?'关上高窗':'打开高窗';
  $('lightPanel').showModal();
 };
 if($('menuOptions'))$('menuOptions').onclick=()=>$('options').onclick();
 if($('scheduleChip'))$('scheduleChip').onclick=()=>$('options').onclick();
 $('sashes').onclick=()=>{
  const room=currentRoom();if(play!=='online'||!room)return;
  const opened=windows.toggle(room);$('lightPanel').close();
  lastShadow='';dirty=refresh=true;toast(opened?'高窗已打开':'高窗已关上');
 };
 const roomModeWrap=$('classroomModeSetting');
 if(roomModeWrap){
  for(const btn of roomModeWrap.querySelectorAll('button[data-val]')){
   btn.ariaPressed=String(btn.dataset.val===classroomMode);
   btn.onclick=()=>{
    const nextMode=btn.dataset.val==='open'?'open':'portal';
    if(nextMode===classroomMode){$('lightPanel').close();return}
    try{localStorage.setItem('xc:classroomMode:v1',nextMode)}catch{}
    leaveSpace();
    const url=new URL(location.href);url.searchParams.delete('rooms');
    if(play!=='lobby'&&!plan){try{sessionStorage.setItem('xc/lake/return',JSON.stringify([url.href,mode,map,first,heading,pitch,pos.toArray(),cam.zoom,focus,zoom,pin,play,look,play==='online'?account:null,Date.now(),students.getNpcTone()]))}catch{}}
    location.assign(url.href);
   };
  }
  const desc=$('classroomModeDesc');
  if(desc){
   desc.textContent=classroomMode==='open'
    ?'当前：全教室直进开放（已加载多栋教学楼直进实景教室，资源开销较高；手机或低配设备如卡顿可切回「光圈交互」）。'
    :'当前：光圈交互（全校教室均开放，走到教室门口光圈处按 E 或点击切换场景进入，随机呈现 5 套差异化教室实景，不能直接穿门但运行流畅）。';
  }
 }
 for(const [i,button] of [...$('tier').children].entries()){button.onclick=()=>{
  if(i===grade){$('lightPanel').close();return}leaveSpace();const url=new URL(location.href);url.searchParams.delete('lite');url.searchParams.set('q',i);
  if(play!=='lobby'&&!plan){try{sessionStorage.setItem('xc/lake/return',JSON.stringify([url.href,mode,map,first,heading,pitch,pos.toArray(),cam.zoom,focus,zoom,pin,play,look,play==='online'?account:null,Date.now(),students.getNpcTone()]))}catch{}}location.assign(url.href)
 }}
 for(const id of ['left','right','fine','wide'])$(id).onchange=()=>{
  const l=$('left').checked,r=$('right').checked;for(const o of sides){const d=o.userData;o.geometry.setIndex(l&&r?d.whole:l?d.parts[0]:r?d.parts[1]:d.empty)}
  for(const id of ['fine','wide'])glazing[id].visible=$(id).checked;
  dirty=refresh=true;lastShadow='';
 };
 const dialogs=()=>document.querySelector('dialog[open]');
 function inside(x,z,poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,c]=poly[i],[u,v]=poly[j];if((c>z)!==(v>z)&&x<(u-a)*(z-c)/(v-c)+a)b=!b;
 }return b}
 const {altitude,valid,beamAt}=walking(nav,inside);
 const corridorBlocked=corridorObstacles(meshes,nav,altitude);
 progress('准备行走路线…');
 await new Promise(r=>setTimeout(r,0));
 const clearance=await prepare(obstructionSteps(meshes)),ascend=$('ascend');
 progress('优化建筑视野分块与着色器…');
 await new Promise(r=>setTimeout(r,0));
 const {pickTargets}=await prepare(partitionStaticSteps(scene,meshes,lite?95:125));
 const streamer=createWorldStreamer(nav,pickTargets,canvas);
 const landmarks=buildLandmarks(scene,tier,()=>{dirty=refresh=true;lastShadow=''});
 pickTargets.push(...landmarks.meshes);
 const chase=chaseCamera(clearance,valid,beamAt);
 const playerAltitude=(x,z,ref)=>space?(space.altitude?space.altitude(x,z,ref):0):altitude(x,z,ref);
 const students=school(scene,player,nav,playerAltitude,valid,canvas,()=>{dirty=refresh=true;lastShadow=''},tier.maxNpc??60);
 let eyeHeight=cast.A.eye,descending=false,stairTilt=0,orbit=0;
 $('returnLobby').onclick=()=>{
   history.replaceState(null,'',location.pathname+location.search);
   location.reload();
 };
 let stair=null,route=null,smoothY=null,activeUntil=0,advance=()=>{};
 const level=$('destinationFloor'),door=$('door'),sites=venues(nav),moves=mobility();
 const floorName=()=>level.selectedOptions[0].textContent;
 function showGuide(){
  level.hidden=!!route||descending||!stair;ascend.hidden=!stair;
  ascend.textContent=route?'停止带路':descending?'沿原路下一楼':'沿楼梯上'+floorName();
  dirty=true;
 }
 level.onchange=showGuide;
 function stopGuide(){descending=false;stair=route=null;level.value='2';showGuide()}
 function leaveSpace(){
  if(!space)return;
  scene.add(player);space.dispose();heading=space.heading;pitch=space.pitch;first=space.first;
  space=null;orbit=stairTilt=0;smoothY=null;students.reset();moves.reset();controls();
  dirty=refresh=true;lastShadow='';
 }
 function enterSite(site){
  if(play!=='online'&&site.kind!=='dorm'&&site.kind!=='food'&&!site.real)return;
  $('drawer').close();leaveSpace();
  if(site.real){
   const back=mode==='walk'&&!map?{point:pos.clone(),heading,pitch,first}:null;
   enterRoom(site.real);returnFromClass=back;return;
  }
  if(map||mode!=='walk')setMode('walk',map?pin:null);
  stopGuide();leaveStudy();students.reset();moves.reset();lens(1);
  const built=buildInterior(site,()=>{dirty=true});
  space={...built,heading,pitch,first,at:new V(...(built.spawn||[0,0,2.58]))};
  space.scene.add(player);heading=orbit=stairTilt=0;pitch=-5;first=site.kind==='dorm';smoothY=null;controls();
  toast(site.kind==='dorm'?built.name+' · 101–106 室开放漫游，按 E 返回校园':site.kind==='food'?built.name+' · 三层全开放，左右楼梯上下楼，按 E 返回校园':site.name+' · 室内样板');
 }
 for(const site of sites.places){
  const el=document.createElement('button');el.textContent=site.name;el.onclick=()=>enterSite(site);$('venues').append(el);
 }
 function enterDorm(){
  const dorm=sites.places.find(s=>s.kind==='dorm')||{name:'高三 · 学生宿舍',kind:'dorm'};
  enterSite(dorm);
 }
 function enterCanteen(gradeKey='senior'){
  const prefix=gradeKey==='first'?'高一':gradeKey==='second'?'高二':'高三';
  const food=sites.places.find(s=>s.kind==='food'&&s.name.startsWith(prefix))||sites.places.find(s=>s.kind==='food')||{name:prefix+' · 食堂',kind:'food'};
  enterSite(food);
 }
 if($('dormVisit'))$('dormVisit').onclick=()=>{enterDorm();history.replaceState(null,'','#dorm-1f')};
 for(const el of document.querySelectorAll('[data-canteen]')){
  el.onclick=()=>{enterCanteen(el.dataset.canteen);history.replaceState(null,'','#canteen-'+el.dataset.canteen)};
 }
 let lastClassroomVariant=-1;
 function pickRandomVariant(){
  const n=CLASSROOM_VARIANTS.length;
  let idx=Math.floor(Math.random()*n);
  if(n>1&&idx===lastClassroomVariant)idx=(idx+1+Math.floor(Math.random()*(n-1)))%n;
  lastClassroomVariant=idx;
  return idx;
 }
 function enterClassroomPortal(portal,forcedVariant=null){
  $('drawer').close();leaveSpace();
  if(map||mode!=='walk')setMode('walk',map?pin:null);
  stopGuide();leaveStudy();students.reset();moves.reset();lens(1);
  const vIdx=Number.isInteger(forcedVariant)?forcedVariant:pickRandomVariant();
  const built=buildClassroomVariant({
   variantIndex:vIdx,
   roomTitle:portal.roomTitle||portal.displayName||'高三(1)班',
   onReady:()=>{dirty=true},
  });
  space={...built,isClassroomPortal:true,heading,pitch,first,at:new V(...built.spawn)};
  space.scene.add(player);heading=0;orbit=stairTilt=0;pitch=-4;first=true;smoothY=null;controls();
  toast(`已进入 ${portal.displayName||portal.roomTitle} · 示例格局 ${built.variantIndex+1}/5（${built.variantName}）· 按 E 返回走廊`);
 }
 function useDoor(){
  if(space){leaveSpace();$('toast').hidden=true;return}
  if(returnFromClass&&currentRoom()){
   const back=returnFromClass;setMode('walk',[back.point.x,back.point.z]);
   pos.copy(back.point);heading=back.heading;pitch=back.pitch;first=back.first;controls();return;
  }
  const portal=!space&&!stair?classroomPortals.near(pos):null;
  if(portal){enterClassroomPortal(portal);return}
  const site=sites.near(pos);if(site&&!stair&&(play==='online'||site.kind==='dorm'||site.kind==='food'||site.real))enterSite(site);
 }
 door.onclick=useDoor;
 function act(jump){
  if(mode!=='walk'||map||dialogs())return;
  if(!space&&beamAt(pos.x,pos.z,pos.y)&&(jump||moves.crouched)){
   toast('先蹲着走出白梁，再起身');return;
  }
  takeControl();if(jump)moves.jump();else moves.toggle();dirty=true;
 }
 // Bind touch-critical jump & crouch on pointerdown so left-thumb joystick + right-thumb jump work concurrently on iOS/Android.
 const bindAction=(el,jump)=>{
  if(!el)return;
  let lastDown=0;
  el.addEventListener('pointerdown',e=>{
   if(e.button>0)return;
   e.preventDefault();e.stopPropagation();
   lastDown=performance.now();
   act(jump);
   if(e.pointerType==='touch'&&navigator.vibrate)try{navigator.vibrate(8)}catch{}
  },{passive:false});
  el.addEventListener('click',e=>{
   if(performance.now()-lastDown<420)return;
   act(jump);
   el.blur?.();
  });
 };
 bindAction($('leap'),true);
 bindAction($('squat'),false);
 function ceiling(){
  if(space)return .56;
  const start=new V(pos.x,pos.y+eyeHeight+.14,pos.z);
  return clearance(start,new V(0,.56,0),.065);
 }
 function takeControl(lookOnly=false){
  if(stair&&(!lookOnly||route))stopGuide();
  if(reviewIndex>=0)leaveStudy();
  activeUntil=performance.now()+260;
 }
 function fly(dx,dy,dz){
  const target=new V(clamp(pos.x+dx,-409,369),clamp(pos.y+dy,1.7,445),clamp(pos.z+dz,-349,419));
  const terrain=z=>z>267?Math.max(.52,nav.H-(z-267)*(nav.H-.52)/96):nav.H;
  target.y=Math.max(target.y,terrain(target.z)+.86);
  const delta=target.sub(pos),amount=clearance(pos,delta);
  if(amount>0)pos.addScaledVector(delta,amount/delta.length());
  dirty=true;
 }
 function landing(x,z){
  const clear=(x,z)=>valid(x,z)&&[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>valid(x+a*1.2,z+b*1.2));
  if(clear(x,z))return [x,z];
  for(let r=1.1;r<=55;r+=1.1)for(let j=0;j<24;j++){const a=x+r*Math.sin(j*pi/12),b=z+r*Math.cos(j*pi/12);if(clear(a,b))return [a,b]}
  return places[1][1]
 }
 const diningCenters=places.slice(3,6).map(([name,,to])=>{
  const [,center]=nav.labels.filter(([n])=>n.includes("食堂")).sort((a,b)=>Math.hypot(a[1][0]-to[0],a[1][1]-to[1])-Math.hypot(b[1][0]-to[0],b[1][1]-to[1]))[0];
  return [name,center,nav.solid.find(poly=>inside(...center,poly))];
 });
 function nearest(x,z){
  for(const door of access.doors)if(door.contains(x,z))return door.id===0?'高三 · 男生宿舍入口':'高三 · 女生宿舍入口';
  for(const room of access.washrooms){
   if(!inside(x,z,room.footprint))continue;
   const [u,v]=room.fr.local(x,z);
   if(v>room.v)return u<room.u?'男卫生间':'女卫生间';
  }
  if(mode==='walk'&&beamAt(x,z,pos.y))return '办公楼 · 梁下通道';
  if(x>101&&x<106&&z>243.1&&z<246.94&&pos.y<10.9)return '北楼 · 电话墙';
  const f=nav.galleryFrame,dx=x-f.origin[0],dz=z-f.origin[1],u=dx*f.u[0]+dz*f.u[1],v=dx*f.v[0]+dz*f.v[1];
  if(u>-10&&u<11&&v>66.37&&v<76.85)return u>4.6?'南楼 · 会议室梯':'会议室 · 南二楼通口';
  if(u>-4&&u<11&&v>0&&v<7.2)return u>4.6?'南楼 · 长廊梯':'南楼 · 长廊转角';
  if(u>0&&u<4.49&&v>-9.48&&v<66.37)return '南楼 · 教室长廊';
  const hit=rooms.at(x,pos.y,z);if(hit)return hit.room.name;
  if(mode==='walk'&&Math.abs(pos.y-nav.rooms.north.height)<.1&&x>101.17&&x<105.61&&z>198&&z<237)return '北楼 · 二层长廊';
  if(mode==='walk'&&x>104.5&&x<110.5&&z>236.65&&z<242.2)return '北楼 · 第二梯';
  const hall=diningCenters.find(([,,poly])=>poly&&inside(x,z,poly));if(hall)return hall[0];return places.reduce((best,p)=>Math.hypot(p[1][0]-x,p[1][1]-z)<Math.hypot(best[1][0]-x,best[1][1]-z)?p:best)[0]}
 const tags=[];function tag(text,x,z,y,cls,action){const el=document.createElement(action?'button':'span');el.className='tag '+cls;el.textContent=text;if(action)el.onclick=action;el.hidden=true;$('labelLayer').append(el);tags.push({el,x,z,y,cls});return tags.at(-1)}
 for(const [i,name,x,z] of [[10,'高一小区',-205,-126],[6,'高二小区',226,214],[0,'高三小区',57,209],[7,'图书馆',128,45],[8,'正门',137,339],[9,'大操场',29,-89],[11,'小操场',-152,-253]])tag(name,x,z,16,'major',()=>select(x,z));
 for(const [name,[x,z],y] of nav.labels)tag(name.split(' ·')[0],x,z,y,'minor',()=>select(x,z));
 for(const i of [0,1,2,4,8,9,14,17]){const [road,pts]=nav.roads[i],[x,z]=pts[Math.floor(pts.length/2)];tag(road.split(' ·')[0],x,z,.5,'road')}
 const marker=tag('当前位置',0,0,0,'mark');
 function drawLabels(){const shown=[];for(const {el,x,z,y,cls} of [marker,...tags.slice(0,-1)]){el.hidden=true;if(!map||cls==='minor'&&zoom<2.15||cls==='road'&&zoom<1.5||cls==='major'&&zoom>=2.15&&!['图书馆','大操场','小操场','正门'].includes(el.textContent))continue;const v=new V(x,y,z).project(ortho),u=(v.x+1)*innerWidth/2,t=(1-v.y)*innerHeight/2;if(u<34||u>innerWidth-34||t<(innerWidth<=720&&innerHeight>innerWidth?148:83)||t>innerHeight-(innerWidth<=720&&innerHeight>innerWidth?130:74))continue;if(cls==='major'&&!marker.el.hidden&&Math.abs(shown[0][0]-u)<(innerWidth<600?51:75)&&Math.abs(shown[0][1]-t)<35){el.hidden=false;el.style.left=u+'px';el.style.top=(t-35)+'px';shown.push([u,t-35]);continue}if(cls!=='mark'&&shown.some(([a,b])=>Math.abs(a-u)<(innerWidth<600?50:82)&&Math.abs(b-t)<37))continue;shown.push([u,t]);el.hidden=false;el.style.left=u+'px';el.style.top=t+'px'}}
 function resetInput(){moving=false;dirty=true;keys.clear();touch.clear();joy=[0,0];$('stick').firstChild.style.transform='';drag=null;pinch=null;stickID=null}
 function controls(){resetInput();for(const k of ['walk','fly','map'])$(k).ariaPressed=String(map?k==='map':mode===k);dirty=true;document.body.classList.toggle('mapping',map);for(const k of ['fly','walk','map'])$(k).classList.toggle('chosen',map?k==='map':k===mode);
  $('moves').hidden=$('pov').hidden=map||mode==='fly';
  $('pov').title=first?'当前：第一人称 · 点此切第三人称 (V)':'当前：第三人称 · 点此切第一人称 (V)';
  $('pov').ariaPressed=String(first);
  $('flight').hidden=map||mode!=='fly';$('maprow').hidden=!map;
  $('map').ariaLabel=map?'收起地图':'校园地图';
  $('map').title=map?'收起地图 · M':'校园地图 · M';
  $('slower').ariaLabel=map?'缩小地图':'减速';$('faster').ariaLabel=map?'放大地图':'加速';
  $('speedLabel').textContent=map?'地图缩放':(mode==='fly'?'飞行速度':'行走速度');
  $('rate').textContent=(map?round(zoom):rates[speeds[mode]])+'×';
  hud.renderKeyGuide(map?'map':mode);
  if(!map)$('labelLayer').replaceChildren(...tags.map(({el})=>{el.hidden=true;return el}));
 }
 function setMode(want,at=null){leaveSpace();if(!at&&!map&&want===mode)return;chase.reset();returnFromClass=null;stopGuide();students.reset();moves.reset();stairTilt=orbit=0;smoothY=null;if(at||want==='walk')leaveStudy();plan=false;const old=mode;map=false;mode=want;lens(1);
  if(at){pos.x=at[0];pos.z=at[1]}
  if(want==='walk'){
   const footY=pos.y-eyeHeight,onLevel=!at&&old==='fly'&&valid(pos.x,pos.z,footY)&&Math.abs(altitude(pos.x,pos.z,footY)-footY)<.46;
   const [x,z]=onLevel?[pos.x,pos.z]:landing(pos.x,pos.z);if(Math.hypot(x-pos.x,z-pos.z)>1.1)toast('已落在附近可行走的地面');pos.set(x,altitude(x,z,onLevel?footY:Infinity),z);pitch=first?0:-8}
  else if(old==='walk'||at){pos.y=at?41:pos.y+eyeHeight;pitch=at?-48:clamp(pitch,-60,60)}
  controls();
 }
 function visit(i){leaveStudy();const [name,[x,z],[a,b]]=places[i];$('drawer').close();setMode(mode,[x,z]);heading=mod(Math.atan2(a-x,z-b)/rad);if(mode==='fly'){if(cam.aspect<.95)lens(.67);pos.y=[12.8,9.2,8.5,7.5,7.5,7.5,17,12,4.7,36,20,29,59,32,22,1.75,6.8][i]+(i===8?0:nav.H);pitch=[-6,0,1,2,2,2,-16,-1,1,-25,-15,-25,-18,-21,-13,5,8][i]}else pitch=i===8?0:i===2?14:2;toast(name+' · '+(mode==='fly'?'悬停中':first?'第一人称':'第三人称'))}
 function select(x,z){if(!inside(x,z,nav.boundary)){toast('请点选校园范围内的位置');return}pin=[x,z];marker.x=x;marker.z=z;marker.y=0;marker.el.textContent='已标记';$('where').textContent=nearest(x,z)+'附近';dirty=true}
 const paintMap=locator(nav,inside,mapMode);
 function mapMode(){if(!map){focus=[-21,40];zoom=1;map=true;pin=[pos.x,pos.z];Object.assign(marker,{x:pos.x,z:pos.z,y:0});marker.el.textContent='当前位置'}else map=false;controls()}
 function pov(){orbit=0;first=!first;if(mode!=='walk'||map)setMode('walk');else controls();toast(first?'第一人称':'第三人称')}
 function scale(dir){if(map)zoom=clamp(zoom*Math.pow(1.33,dir),1,18);else speeds[mode]=clamp(speeds[mode]+dir,0,rates.length-1);dirty=true;$('rate').textContent=(map?round(zoom):rates[speeds[mode]])+'×'}
 function home(){leaveSpace();mode='fly';speeds.fly=2;study(0);$('toast').hidden=true}
 $('home').onclick=()=>{$('lightPanel').close();home()};$('fly').onclick=()=>setMode('fly',map?pin:null);$('walk').onclick=()=>setMode('walk',map?pin:null);$('pov').onclick=pov;$('map').onclick=mapMode;
 $('pinWalk').onclick=()=>setMode('walk',pin);$('pinFly').onclick=()=>{setMode('fly',pin);pitch=-85};$('faster').onclick=()=>scale(1);$('slower').onclick=()=>scale(-1);$('compass').onclick=()=>{if(map){zoom=1;focus=[-21,40];controls()}else{heading=0;dirty=true}};
 for(const [i,p] of places.entries()){const el=document.createElement('button');el.textContent=p[0];el.onclick=()=>visit(i);$('dest').append(el)}
 $('places').onclick=()=>{resetInput();$('drawer').showModal()};

 function lens(scale){cam.zoom=clamp(scale,.61,6);cam.updateProjectionMatrix();dirty=true}
 function snapshot(){leaveSpace();resetInput();const [x,z]=map?pin:[pos.x,pos.z];const v=[map?'fly':mode==='fly'?'fly':first?'eye':'walk',round(x),map?70:round(pos.y),round(z),round(heading),map?-89:round(pitch),map?1:round(cam.zoom)];
  openContact({at:nearest(x,z)+'附近',code:'XC19:'+v.join(','),restore});
 }
 const mark=pointing({player,camera:cam,canvas,renderer,toast,rev:nav.rev,context(){
  if(map||plan){toast('请先切回漫游或自由飞行，再标记具体位置');return null}
  resetInput();
  const kind=mode==='fly'?'fly':first?'eye':'walk',walk=JSON.parse(canvas.dataset.walk||'null');
  const at=kind==='fly'?cam.position.clone():walk?new V(...walk.slice(0,3)):(space?.at||pos).clone();
  const view=space?null:'XC19:'+[kind,...at.toArray().map(round),round(heading),round(pitch),round(cam.zoom)].join(',');
  return {kind,at,view,yaw:walk?.[4]??heading*rad,scene:space?.scene||scene,
   targets:space?space.scene.children:pickTargets,inside:space?.name,place:space?.name||nearest(at.x,at.z)};
 }});
 $('report').onclick=$('pinNote').onclick=()=>{hud.closeMoreMenu();snapshot()};
 $('moreReport').onclick=()=>{$('lightPanel').close();snapshot()};
 if($('menuPointHere'))$('menuPointHere').onclick=()=>{hud.closeMoreMenu();mark()};
 let clean=false,fade;
 function reveal(){
  clearTimeout(fade);$('resume').classList.remove('fade');
  if(clean)fade=setTimeout(()=>$('resume').classList.add('fade'),2800);
 }
 function setClean(next){
  if(next===clean)return;
  if(next&&map)mapMode();
  resetInput();clean=next;dirty=true;document.body.classList.toggle('clean',clean);
  $('resume').hidden=!clean;
  if(clean)reveal();
  hud.onExternalImmersiveChange(clean);
  (clean?canvas:$('pure')).focus();
 }
 const fs=setupFullscreen({
  onToggleImmersive:setClean,
  onResize:()=>resize(),
  toast,
 });
 const hud=createHudController({
  toast,
  enterImmersive:()=>fs.enter(true),
  exitImmersive:()=>fs.exit(),
  onLayoutChange:()=>{dirty=true;resize()},
 });
 function toggleClean(wantNative=true){
  hud.closeMoreMenu();
  if(clean)fs.exit();
  else fs.enter(wantNative);
 }
 $('pure').onclick=()=>toggleClean(true);
 if($('menuPure'))$('menuPure').onclick=()=>toggleClean(true);
 if($('menuLandscape'))$('menuLandscape').onclick=()=>{hud.closeMoreMenu();fs.toggleLandscape()};
 if($('landscapeBtn'))$('landscapeBtn').onclick=()=>{$('lightPanel').close();fs.toggleLandscape()};
 if($('resumeLandscape'))$('resumeLandscape').onclick=()=>fs.toggleLandscape();
 $('resume').onclick=()=>fs.exit();
 canvas.addEventListener('pointerdown',()=>{if(clean)reveal()});
 canvas.addEventListener('pointermove',e=>{if(clean&&e.pointerType==='mouse'&&!e.buttons)reveal()});

 function restore(val){
  if(val.startsWith('XCPOINT:')){
   try{const m=JSON.parse(val.slice(8));if(m.format!=='XCYG/point/1'||typeof m.view!=='string')return false;val=m.view}catch{return false}
  }
  const [kind,...rest]=val.slice(5).split(','),[x,y,z,a,b,fov]=rest.map(Number);
  if(!val.startsWith('XC19:')||!['walk','eye','fly'].includes(kind)||rest.length!==6||rest.some(i=>!i.trim()||!Number.isFinite(+i))||x< -410||x>370||z< -350||z>420||y<0||y>450||a<0||a>360||b< -89||b>85||fov<.6||fov>6)return false;
  const insideClass=rooms.at(x,y,z);
  if(kind!=='fly'&&insideClass&&!valid(x,z,y))return false;
  first=kind==='eye';setMode(kind==='fly'?'fly':'walk',[x,z]);
  if(kind==='fly')pos.y=Math.max(1.7,y);
  else if(valid(x,z,y))pos.set(x,altitude(x,z,y),z);
  leaveStudy();heading=mod(a);pitch=b;lens(fov);toast('已回到记录的位置');return true;
 }
 document.addEventListener('yf:pause',resetInput);
 const ccd=createCCD({
  getPlace:()=>space?space.name:reviewIndex>=0?items[reviewIndex].title:nearest(pos.x,pos.z),
  canSelfie:()=>!map&&mode==='walk',
  switchToWalkForSelfie:()=>{if(map)mapMode();if(mode!=='walk')setMode('walk');},
  setZoom:z=>{if(!map)lens(z)},
  onOpen:()=>{if(map)mapMode();if(clean)toggleClean();resetInput();dirty=true},
  onClose:()=>{dirty=true},
  onChange:()=>{dirty=true},
  capture:()=>{draw();return canvas},
 });
 $('ccdBtn').onclick=()=>ccd.toggle();
 let bagModule;
 async function openBag(){
  if(play==='lobby'||dialogs())return;
  resetInput();
  try{
   bagModule??=await import('./students/wardrobe.js?v=1225rooms');
   bagModule.openBackpack({
    look,
    npcTone:students.getNpcTone(),
    mode:play,
    async onDress(next){
     const applied=await students.reDress(next);
     look=Object.freeze(applied);
     eyeHeight=cast[look.who].eye;
     dirty=refresh=true;
     toast('已换上新校服');
    },
    async onNpcTone(nextTone){
     const applied=await students.setNpcTone(nextTone);
     dirty=refresh=true;
     toast('已重新加载校园 NPC 校服');
     return applied;
    },
   });
  }catch(e){console.error(e);toast('背包暂时无法打开，请重试')}
 }
 if($('bagBtn'))$('bagBtn').onclick=openBag;
 addEventListener('blur',resetInput);addEventListener('keydown',e=>{if(play==='lobby'||dialogs()||e.altKey||e.ctrlKey||e.metaKey)return;if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;const k=e.code;if(e.target===level&&e.code.startsWith('Arrow'))return;if(ccd.onKey(e))return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();if(e.repeat)return;
  advance();
  if(!map&&mode==='walk'){
   if(k==='Space'||k==='KeyX'){act(k==='Space');return}
   if(k==='KeyE'||k==='Escape'&&space){useDoor();return}
  }
  if(k==='KeyR'&&!first&&!map&&mode==='walk'){orbit=orbit?0:pi;dirty=true;return}
  if(k==='KeyL'&&!map&&!isTouchInput()){hud.togglePointerLock();return}
  if(k==='KeyH'||clean&&k==='Escape'){toggleClean();return}if(clean&&k==='KeyM')toggleClean();
  if(k==='Escape'&&!map&&stair){stopGuide();return}if(k==='KeyB'){openBag();return}if(k==='KeyG'){mark();return}if(k==='KeyP'){ccd.toggle();return}if(k==='Digit0'||k==='Numpad0'){if(map){zoom=1;focus=[-21,40];controls()}else lens(1);return}if(k==='KeyM'||k==='Escape'&&map)mapMode();else if(k==='KeyF')setMode(mode==='fly'?'walk':'fly',map?pin:null);else if(k==='KeyV')pov();else if(k==='Equal'||k==='NumpadAdd')scale(1);else if(k==='Minus'||k==='NumpadSubtract')scale(-1);else keys.add(k)});addEventListener('keyup',e=>{if(keys.has(e.code)){advance();keys.delete(e.code)}});
 function mapPoint(x,y){ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),ortho);return ray.ray.intersectPlane(plane,new V())}
 const gap=()=>{const [a,b]=[...touch.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.onpointerdown=e=>{try{canvas.setPointerCapture(e.pointerId)}catch{}touch.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,total:0,pan:e.button===2||e.button===1};if(touch.size===2){pinch=gap();drag.total=100}};
 canvas.onpointermove=e=>{
  if(hud.pointerLocked&&!map&&!dialogs()){
   const dx=e.movementX||0,dy=e.movementY||0;
   if(dx||dy){
    takeControl(true);plan=false;
    heading=mod(heading+dx*.16/cam.zoom);
    pitch=clamp(pitch-dy*.14/cam.zoom,-89,85);
    dirty=true;
   }
   return;
  }
  if(!drag||!touch.has(e.pointerId))return;touch.set(e.pointerId,[e.clientX,e.clientY]);if(touch.size>1){const d=gap();if(pinch>0&&d>0){if(map)scale(Math.log(d/pinch)/Math.log(1.33));else lens(cam.zoom*d/pinch)}pinch=d;return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.total+=Math.abs(dx)+Math.abs(dy);
  if(!map&&(dx||dy)&&!drag.pan)takeControl(true);
  if(ccd.selfie){ccd.dragSelfie(dx,dy);dirty=true;return}
  if(drag.pan&&!map&&mode==='walk'&&!first){orbit+=dx*.006;pitch=clamp(pitch-dy*.13,-65,45);dirty=true;return}
  if(drag.pan&&!map&&mode==='fly'){const t=(.012+.00115*pos.y)/cam.zoom;fly(-dx*t*Math.cos(heading*rad),dy*t,-dx*t*Math.sin(heading*rad));return}
  if(map){const a=mapPoint(0,0),b=mapPoint(dx,dy);focus[0]=clamp(focus[0]+a.x-b.x,-390,345);focus[1]=clamp(focus[1]+a.z-b.z,-320,404)}else{plan=false;heading=mod(heading+dx*(isTouchInput()?.27:.19)/cam.zoom);pitch=clamp(pitch-dy*(isTouchInput()?.22:.17)/cam.zoom,-89,85)}dirty=true};
 canvas.onpointerup=e=>{if(map&&drag?.total<6){const v=mapPoint(e.clientX,e.clientY);select(v.x,v.z)}touch.delete(e.pointerId);if(!touch.size){drag=null;pinch=null}else if(touch.size===1){const [x,y]=[...touch.values()][0];drag={x,y,total:100,pan:false};pinch=null}};
 canvas.onpointercancel=e=>{touch.delete(e.pointerId);if(!touch.size){drag=null;pinch=null}};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.ondblclick=e=>{if(map||mode!=='fly'||e.button!==0||plan)return;ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam);const hit=ray.intersectObjects(pickTargets.filter(o=>o.visible&&!o.name.startsWith('screen')),false)[0];if(!hit)return;const dir=hit.point.clone().sub(pos).normalize();heading=mod(Math.atan2(dir.x,-dir.z)/rad);pitch=clamp(Math.asin(dir.y)/rad,-89,85);takeControl();dir.multiplyScalar(Math.max(0,hit.distance-Math.max(3.5,hit.distance*.31)));fly(dir.x,dir.y,dir.z)};
 canvas.onwheel=e=>{e.preventDefault();if(!map){lens(cam.zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-150,150)*(e.ctrlKey?.02:.0023)));return}const a=map&&mapPoint(e.clientX,e.clientY);scale(e.deltaY<0?1:-1);if(map&&zoom===1)focus=[-21,40];else if(map){mapCamera();const b=mapPoint(e.clientX,e.clientY);focus[0]+=a.x-b.x;focus[1]+=a.z-b.z}};
 for(const [id,k] of [['up','KeyE'],['down','KeyQ']]){const el=$(id);el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);advance();keys.add(k)};el.onlostpointercapture=()=>{advance();keys.delete(k)}}
 const stick=$('stick');
 stick.onpointerdown=e=>{e.preventDefault();e.stopPropagation();stickID=e.pointerId;stick.classList.add('active');try{stick.setPointerCapture(stickID)}catch{}stick.onpointermove(e)};
 stick.onpointermove=e=>{if(stickID!==e.pointerId)return;advance();let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,maxR=Math.max(24,r.width*.31),m=Math.max(maxR,Math.hypot(x,z));const force=Math.max(0,(Math.hypot(x,z)/m-.1)/.9);joy=force?[x/Math.hypot(x,z)*force,-z/Math.hypot(x,z)*force]:[0,0];stick.firstChild.style.transform=`translate(${joy[0]*maxR}px,${-joy[1]*maxR}px)`};
 const clearStick=()=>{advance();joy=[0,0];stickID=null;stick.classList.remove('active');stick.firstChild.style.transform=''};
 stick.onlostpointercapture=clearStick;
 stick.onpointercancel=e=>{if(stickID===e.pointerId)clearStick()};
 const has=(...list)=>+list.some(k=>keys.has(k));
 // The navigation point can touch the far side of a wall. Reserve shoulder
 // room only when both navigation and a solid face block the next few cm.
 // Do not expand desk/door polygons or change authored guide waypoints.
 const shoulder=new V(),probe=new V();
 function againstWall(x,z,at,squat){
  const dx=Math.sign(x-at.x)*.32,dz=Math.sign(z-at.z)*.32;
  if((!dx&&!dz)||valid(x+dx,z+dz,at.y,squat))return false;
  shoulder.set(x,at.y+1.17-.31*squat,z);probe.set(dx,0,dz);
  return clearance(shoulder,probe,0)<.31;
 }
 // Roll over small steps but never snap to a different storey. Resolve axes separately to slide along walls.
 function walk(dx,dz){
  const at=space?.at||pos,fromX=at.x,fromZ=at.z,steps=Math.ceil(Math.hypot(dx,dz)/.075);
  const approaching=!space&&students.treads(at);
  for(let n=0;n<steps;n++){
   for(const axis of [0,1]){
    const x=at.x+(axis?0:dx/steps),z=at.z+(axis?dz/steps:0);
    if(space){
     if(space.valid(x,z,at.y)){
      const y=space.altitude?space.altitude(x,z,at.y):0;
      if(Math.abs(y-at.y)<.72)at.set(x,y,z);
     }
     continue;
    }
    const squat=moves.crouched&&!moves.state.offset?moves.state.squat:0;
    if(!landmarks.blocked(x,z)&&valid(x,z,at.y,squat)&&(route||(!corridorBlocked(x,z,at,approaching)&&!againstWall(x,z,at,squat)))){
     const y=altitude(x,z,at.y);
     if(Math.abs(y-at.y)<.46 && (!beamAt(x,z,y)||valid(x,z,y,squat)))at.set(x,y,z);
    }
   }
   // Even at 8× with Shift, brake at the first tread rather than skipping it.
   if(!space&&!approaching&&students.treads(at))break;
  }
  return Math.hypot(at.x-fromX,at.z-fromZ);
 }
 ascend.onclick=()=>{
  if(route){stopGuide();return}
  if(!stair)return;
  const path=guidedPath(nav,stair,Number(level.value));
  orbit=0;route=(descending?path.reverse():path).slice(1);showGuide();$('toast').hidden=true;
 };
 function follow(dt){
  const [x,z]=route[0],dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
  const target=mod(Math.atan2(dx,-dz)/rad),turn=mod(target-heading+180)-180;
  heading=mod(heading+clamp(turn,-155*dt,155*dt));pitch=-4;
  if(Math.abs(turn)>1){moving=false;return}
  const step=Math.min(1,dt*walkSpeed(students.treads(pos),1,false,moves.crouched)/d);
  if(d>.002&&dt&&!walk(dx*step,dz*step)){stopGuide();toast('请沿台阶继续行走');return}
  if(Math.hypot(x-pos.x,z-pos.z)<.002){
   route.shift();if(!route.length){
    descending=!descending;route=null;pitch=-4;showGuide();
    toast(descending?'已到'+floorName()+'长廊':'已到一楼');
   }
  }
 }
 function tick(dt){
  if(play==='lobby'||map||dialogs())return;
  if(mode==='walk'){
   const run=!space&&students.treads(pos);
   // A restored position under a beam must not reset to a standing pose.
   if(!space&&beamAt(pos.x,pos.z,pos.y)&&!moves.crouched){moves.reset();moves.toggle();moves.tick(.21,ceiling)}
   if(moves.tick(dt,ceiling))dirty=true;
   const facing=run?run.axis[0]*Math.sin(heading*rad)-run.axis[1]*Math.cos(heading*rad):0;
   const lookDown=first&&facing<-.58?.36:0;
   if(Math.abs(stairTilt-lookDown)>.001){stairTilt+=(lookDown-stairTilt)*(1-Math.exp(-dt*9));dirty=true}
   const floor=space?(space.altitude?space.at.y:0):run?run.level:pos.y;
   if(smoothY===null||Math.abs(floor-smoothY)>1)smoothY=floor;
   if(smoothY!==floor){smoothY+=(floor-smoothY)*(1-Math.exp(-dt*22));if(Math.abs(smoothY-floor)<.002)smoothY=floor;dirty=true}
  }
  const turn=has('ArrowRight')-has('ArrowLeft');
  const side=has('KeyD')-has('KeyA')+joy[0],fw=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')+joy[1],up=mode==='fly'?has('KeyE','Space')-has('KeyQ'):0;
  if(turn||fw||side||up){if(!drag?.pan)orbit=0;takeControl()}
  else if(route){activeUntil=performance.now()+260;dirty=moving=true;follow(dt);return}
  if(turn){heading=mod(heading+turn*85*dt);dirty=true}
  if(!fw&&!side&&!up){if(moving){moving=false;dirty=true}return}
  moving=dirty=true;
  const boost=has('ShiftLeft','ShiftRight'),rate=rates[speeds[mode]];
  const speed=mode==='fly'?12*rate*(boost?2:1):walkSpeed(!space&&students.treads(pos),rate,boost,moves.crouched);
  const ds=dt*speed/Math.max(1,Math.hypot(fw,side,up)),a=heading*rad;
  const dx=ds*(Math.sin(a)*fw+Math.cos(a)*side),dz=ds*(-Math.cos(a)*fw+Math.sin(a)*side);
  if(mode==='fly')fly(dx,ds*up,dz);
  else moving=walk(dx,dz)>.00001;
 }
 function mapCamera(){const units=Math.max(805/Math.max(200,innerWidth-40),780/Math.max(140,innerHeight-(innerWidth<740?305:238)))/zoom;
  ortho.left=-innerWidth*units/2;ortho.right=-ortho.left;ortho.top=innerHeight*units/2;ortho.bottom=-ortho.top;ortho.position.set(focus[0],1100,focus[1]+.01);ortho.lookAt(focus[0],0,focus[1]);ortho.updateProjectionMatrix();ortho.updateMatrixWorld()}
 function draw(){dirty=false;
  const cw=canvas.clientWidth,ch=canvas.clientHeight;
  if(cw>0&&ch>0&&(Math.abs(cam.aspect-cw/ch)>.008||Math.abs(lastCssW-cw)>1||Math.abs(lastCssH-ch)>1))resize();
  let field=60;
  const at=space?.at||pos,walkingNow=!map&&mode==='walk';
  const nearPortal=walkingNow&&!space&&!stair?classroomPortals.near(pos):null;
  const nearSite=walkingNow&&!space&&!stair&&!nearPortal&&sites.near(pos);
  const site=nearSite&&(play==='online'||nearSite.kind==='dorm'||nearSite.kind==='food'||nearSite.real)?nearSite:null;
  if(returnFromClass&&!currentRoom())returnFromClass=null;
  door.hidden=!space&&!nearPortal&&!site&&!returnFromClass;
  if(!door.hidden){
   const txt=space?(space.isClassroomPortal?'返回走廊':'返回校园'):returnFromClass?'返回校园':nearPortal?'进入 '+nearPortal.displayName+'（光圈）':'进入'+site.name;
   const dt=$('doorText');
   if(dt){if(dt.textContent!==txt)dt.textContent=txt}
   else door.textContent='E · '+txt;
  }
  if(canvas.dataset.interior!==(space?.name||''))canvas.dataset.interior=space?.name||'';
  const jStr=moves.state.offset.toFixed(3),sStr=moves.state.squat.toFixed(3);
  if(canvas.dataset.jump!==jStr)canvas.dataset.jump=jStr;
  if(canvas.dataset.squat!==sStr)canvas.dataset.squat=sStr;
  if($('squat').ariaPressed!==String(moves.crouched)){
   $('squat').ariaPressed=String(moves.crouched);
   $('squat').title=moves.crouched?'起身 · X':'蹲下 · X';
   $('squat').ariaLabel=moves.crouched?'起身':'蹲下';
  }
  const fast=!route&&!moves.crouched&&(has('ShiftLeft','ShiftRight')||rates[speeds.walk]>=2);
  const actionMoving=students.move(at,heading*rad,walkingNow,fast,moves.state,ccd.pose);
  if(actionMoving)dirty=true;
  player.visible=walkingNow&&(!first||ccd.selfie);
  if(!player.visible)chase.reset();
  if(map){
   mapCamera();
   paintMap(pos,heading,mode,space?.name,'',mapPeople,focus,(ortho.right-ortho.left)/innerWidth);
   drawLabels();$("needle").style.transform="none";animated=false;painted=performance.now();return;
  }else{
   let yaw=heading*rad,tilt=clamp(pitch*rad-(first&&walkingNow?stairTilt:0),-1.54,1.49),selfieAim=false;
   if(ccd.selfie&&walkingNow){
    const sa=heading*rad+ccd.selfieOrbit;
    const headY=(smoothY??at.y)+eyeHeight-.08+moves.state.offset-.41*moves.state.squat;
    const origin=new V(at.x,headY,at.z);
    const dir=new V(Math.sin(sa),Math.sin(ccd.selfieTilt)*.55,-Math.cos(sa)).normalize();
    const dist=space?1.95:Math.min(2.15,Math.max(.76,clearance(origin,dir,0)-.16));
    cam.position.copy(origin).addScaledVector(dir,dist);
    cam.lookAt(at.x,headY-.16,at.z);
    field=54;selfieAim=true;
   }else if(mode==='fly')cam.position.copy(pos);
   else if(first){
    const lift=moves.state.offset-.41*moves.state.squat;
    cam.position.set(at.x,(smoothY??at.y)+eyeHeight+lift,at.z);
   }else{
    const steps=!space&&students.treads(pos);
    const shot=chase.update(cam,at,space,steps,smoothY??at.y,yaw+orbit,pitch*rad,eyeHeight,moves.state,performance.now());
    ({yaw,tilt,field}=shot);
    if(shot.settling)dirty=true;
   }
   if(cam.fov!==field){cam.fov=field;cam.updateProjectionMatrix()}
   if(!selfieAim)cam.rotation.set(tilt,-yaw,0,'YXZ');
   cam.updateMatrixWorld();$('needle').style.transform=`rotate(${-heading}deg)`;$('alt').textContent=Math.round(pos.y)+' m';
   const n=space?(space.title?space.title(at.y):space.name):reviewIndex>=0?items[reviewIndex].title:nearest(pos.x,pos.z);paintMap(pos,heading,mode,space?.name,n,mapPeople);if(n!==lastInfo||$('where').textContent!==n){$('where').textContent=n;lastInfo=n}
  }
  if(space){
   space.beforeRender?.(renderer,cam,player,at);
   canvas.dataset.body=String(player.visible);canvas.dataset.classmates='0';
   canvas.dataset.pose=JSON.stringify([...cam.position.toArray(),...cam.quaternion.toArray(),cam.zoom,cam.aspect]);
   animated=!!space.isClassroomPortal;renderer.render(space.scene,cam);painted=performance.now();return;
  }
  const interior=!map&&!plan&&rooms.at(pos.x,pos.y,pos.z), room=interior?.room;
  const clockState=gameClock();
  canvas.dataset.gameTime=clockState.label;canvas.dataset.period=clockState.slot.id;
  const center=i=>room.origin[i]+room.width*.5*room.left[i]+room.depth*.5*room.forward[i];
  const sx=room?center(0):Math.round(pos.x/28)*28,sz=room?center(1):Math.round(pos.z/28)*28,far=pos.y>75,span=room?9.7:far?215:pos.y<29&&pos.z>175&&pos.z<268?43:78;
  scene.fog=map||plan?null:fog;day.sky.visible=!(plan||map);
  const weatherFog=weatherKind==='rain'?1.85:weatherKind==='snow'?2.05:weatherKind==='overcast'?1.35:1;
  fog.density=(dusk?.00312:.00238)*weatherFog*Math.min(1,100/Math.max(pos.y,1));
  for(const mesh of meshes){mesh.visible=!mesh.name.startsWith('screen')||(!map&&$(screenSide.get(mesh)).checked&&Math.hypot(pos.x-128,pos.z-49,pos.y)<250)}
  for(const {relief,obj,transforms,centers} of signs){let near=0,farCount=0;relief.visible=obj.visible;
   if(!obj.visible)continue;for(let i=0;i<centers.length;i++){if(cam.position.distanceTo(centers[i])<9*Math.min(cam.zoom,2))relief.setMatrixAt(near++,transforms[i]);else obj.setMatrixAt(farCount++,transforms[i]);}
   relief.count=near;obj.count=farCount;obj.instanceMatrix.needsUpdate=true;relief.instanceMatrix.needsUpdate=true;
  }
  const shadowKey=[sx,sz,map,span].join();
  if(shadowKey!==lastShadow){const direction=rooms.update(interior,canvas.dataset.light,day.solar.value);
   if(hasShadow){
    sun.shadow.intensity=map?0:1;
    sun.target.position.set(sx,room?room.height+1.5:9,sz);sun.position.copy(sun.target.position).addScaledVector(direction,226);Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:room?214:.5,far:room?239:480});sun.shadow.camera.updateProjectionMatrix();
    const texel=span*2/tier.shadow;
    sun.shadow.bias=room?-.00043:-Math.min(.00105,(dusk?2.72:1.26)*texel/480);
    sun.shadow.normalBias=room?.009:Math.min(.145,.018+texel*.53);renderer.shadowMap.needsUpdate=true;
   }}lastShadow=shadowKey;
  if(plan&&!map&&mode==='fly'){
   const width=2*pos.y*Math.tan(pi/6)*cam.aspect/cam.zoom;
   Object.assign(ortho,{left:-width/2,right:width/2,top:width/(2*cam.aspect),bottom:-width/(2*cam.aspect)});
   ortho.position.set(pos.x,1000,pos.z);ortho.rotation.set(-pi/2,0,0);ortho.updateProjectionMatrix();ortho.updateMatrixWorld();
  }
  const active=map||plan?ortho:cam;const now=performance.now();clock.value=now*.001;
  const predicted=streamer.update(active,map||plan,now);
  showProps(pos,map||plan,canvas.dataset.light,clockState,predicted);
  landmarks.update(active);lod(active,map||plan);
  const inZone=!map&&!plan&&Math.hypot(pos.x-127.63,pos.z-48.71,pos.y-12)<175;
  animated=inZone&&water.render(active,now,refresh);if(!inZone)water.render(ortho,now,false);
  if(precip(active,map||plan||!!interior))animated=true;
  if(!lite&&inZone&&!animated) animated=nav.grove.some(([x,y,z])=>Math.hypot(pos.x-x,pos.z-z,pos.y-y)<32);
  if(students.show(active,map||plan))animated=true;
  if(classroomPortals.update(pos,now,map||plan||!!space))animated=true;
  if(interior)animated=true;
  canvas.dataset.body=String(player.visible);
  updatePeers?.(active,map||plan,clean);polishedFloor(active,now,refresh);refresh=false;renderer.render(scene,active);painted=performance.now();canvas.dataset.reflections=water.captures;canvas.dataset.calls=renderer.info.render.calls;canvas.dataset.faces=renderer.info.render.triangles;
  canvas.dataset.pose=JSON.stringify([...active.position.toArray(),...active.quaternion.toArray(),active.zoom,active.aspect]);
 }
 // Plan review: turn toward the entrance, looking straight down onto the real roof, not a reference image.
 function diningAbove(i){
  leaveStudy();const [,from,to]=places[i],d=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const [,[x,z]]=diningCenters[i-3];
  $('drawer').close();setMode('fly');heading=mod(Math.atan2(to[0]-from[0],from[1]-to[1])/rad);pitch=-89;
  const height=Math.max(86,55/cam.aspect);pos.set(x-(to[0]-from[0])*height*.01745/d,Math.min(440,height),z-(to[1]-from[1])*height*.01745/d);dirty=true;toast(places[i][0]+' · 正门在画面下方');
 }
 for(const i of [3,4,5]){const el=document.createElement('button');el.textContent=places[i][0]+'俯视';el.onclick=()=>diningAbove(i);$('dest').append(el)}
  // Campus camera presets.
 const items=[];
 function leaveStudy(){if(location.hash.startsWith('#pic'))history.replaceState(null,'',location.pathname+location.search);plan=false;reviewIndex=-1;frameNo=-1;$('study').hidden=true;document.body.classList.remove('study');dirty=true}
 function study(i){
  const e=items[i];if(!e)return;frameNo=e.frame;
  const [title,[x,z,y],[a,b,h],lensMM,orthoScale]=nav.views[frameNo-56];
  $('drawer').close();stopGuide();setMode('fly');map=false;controls();reviewIndex=i;document.body.classList.add('study');$('study').hidden=false;
  const dist=Math.hypot(a-x,b-z);plan=!!orthoScale;
  pos.set(x,y,z);heading=plan?0:mod(Math.atan2(a-x,z-b)/rad);pitch=plan?-89:Math.atan2(h-y,dist)/rad;
  // The Blender lens is specified across a 36 mm horizontal gate.
  lens(Math.max(.61,Math.min(1.65,cam.aspect)*Math.tan(pi/6)*lensMM/18));
  $('imgCaption').textContent=e.title;
  $('imgIndex').textContent=(i<6?'湖心图书馆　·　':'高三与路网　·　')+(i+1)+' / '+items.length;
  if(location.hash!=='#pic'+e.key)history.replaceState(null,'','#pic'+e.key);
  $('toast').hidden=true;dirty=true;
 }
 function cycle(dir){study((reviewIndex+dir+items.length)%items.length)}
 $('prevImg').onclick=()=>cycle(-1);$('nextImg').onclick=()=>cycle(1);$('focusImg').onclick=()=>study(reviewIndex);
 $('exitStudy').onclick=()=>{leaveStudy();history.replaceState(null,'',location.pathname+location.search)};
 for(const [title,frame] of nav.extras)items.push({key:'v'+frame,title,frame,ids:[]});
 for(const [i,e] of items.entries()){
  const btn=document.createElement('button');btn.textContent=e.title;
  btn.onclick=()=>study(i);$(e.frame>=62?'courtViews':'lakeViews').append(btn);
 }
 addEventListener('keydown',ev=>{if(dialogs()||reviewIndex<0)return;if(ev.code==='BracketLeft')cycle(-1);if(ev.code==='BracketRight')cycle(1)});
 examSign(T,scene,nav.sign,()=>{dirty=true});
 function hall(){
  leaveSpace();$('drawer').close();$('lightPanel').close();first=false;setMode('walk',[102.25,218.45]);
  pos.set(103.35,nav.rooms.north.height,218.45);heading=180;pitch=-4;
  $('toast').hidden=true;dirty=true;
 }
 function visitHall(){hall();history.replaceState(null,'','#hall-north')}
 $('hallStart').onclick=$('hallVisit').onclick=visitHall;
 $('stairsDown').onclick=()=>{startStairs('north',true);history.replaceState(null,'','#down-north')};
 function enterRoom(id){
  leaveSpace();const r=nav.rooms[id];if(!r)return;
  if(classroomMode==='portal'){
   const [x,z]=r.origin.map((a,k)=>a+(r.wall-1.35)*r.left[k]+r.doors[0]*r.forward[k]);
   const [tx,tz]=r.origin.map((a,k)=>a+r.wall*r.left[k]+r.doors[0]*r.forward[k]);
   $('drawer').close();first=false;setMode('walk',[x,z]);pos.set(x,r.height,z);smoothY=null;
   heading=mod(Math.atan2(tx-x,z-tz)/rad);pitch=-5;dirty=true;
   enterClassroomPortal({roomTitle:r.name,displayName:r.name});
   return;
  }
  const shut=r.closed.every(Boolean);
  const [x,z]=shut?r.origin.map((a,k)=>a+(r.wall-1.62)*r.left[k]+r.doors[0]*r.forward[k]):r.spawn;
  const [tx,tz]=shut?r.origin.map((a,k)=>a+r.wall*r.left[k]+r.doors[0]*r.forward[k]):r.look;
  $('drawer').close();first=true;setMode('walk',[x,z]);pos.set(x,r.height,z);smoothY=null;
  heading=mod(Math.atan2(tx-x,z-tz)/rad);pitch=-5;dirty=true;
  if(cam.aspect<.95)lens(.72);
  if(shut)toast('这间教室前后门都关着，可以沿走廊看看。');else $('toast').hidden=true;
 }
 for(const el of document.querySelectorAll('[data-room]'))el.onclick=()=>{enterRoom(el.dataset.room);history.replaceState(null,'','#room-'+el.dataset.room)};
 function startStairs(id,down=false){
  const n=id==='north',southern=id==='south'||id==='meeting';first=false;$('drawer').close();const [x,z]=nav.stairRoutes[id].at(down?-1:0);setMode('walk',[x,z]);pos.set(x,down?nav.rooms.north.height:altitude(x,z),z);heading=southern?240.71:n?90:180;pitch=n||southern?-4:1;
  if(down){descending=true;stair=id;showGuide();ascend.textContent='沿楼梯下一楼';$('toast').hidden=true;dirty=true;return}
  stair=id;showGuide();
  toast(southern?'靠右上楼，半层平台向左折返':n?'直行上楼，半层平台右转折返':id.endsWith('left')?'从格栅旁进，右转沿外梯上楼，再向内折返':'走到里侧，向左上楼，到半层平台折回外侧');dirty=true;
 }
 for(const el of document.querySelectorAll('[data-stair]'))el.onclick=()=>{startStairs(el.dataset.stair);history.replaceState(null,'','#walk-'+el.dataset.stair)};
 function gallerySpot(id){
  const [x,z,y,tx,tz]=nav.gallerySpots[id];
  $('drawer').close();first=true;setMode('walk',[x,z]);pos.set(x,y,z);smoothY=null;
  heading=mod(Math.atan2(tx-x,z-tz)/rad);pitch=id==='phone'?-12:id==='beam'?-9:id==='boys'||id==='girls'?1:-3;dirty=true;
  if(id==='corner')lens(.635);
  if(id==='beam')toast(isTouchInput()?'点右下角蹲下键后向前走，穿过白梁':'按 X 蹲下，按 W 穿过白梁');
  else $('toast').hidden=true;
 }
 for(const el of document.querySelectorAll('[data-spot]'))el.onclick=()=>{gallerySpot(el.dataset.spot);history.replaceState(null,'','#spot-'+el.dataset.spot)};
 // Only authored campus destinations, never arbitrary coordinates or dorm interiors.
 const outdoorStarts={'start-first':10,'start-second':6,'start-senior':0,'start-library':7,'start-track':9,'start-gate':8};
 function openView(){const key=location.hash.slice(1);
  const vm=key.match(/^classroom-v([1-5])$/);
  if(vm){
   hall();
   enterClassroomPortal({roomTitle:`高三(${vm[1]})班`,displayName:`高三北楼 · 示例教室 ${vm[1]}`},Number(vm[1])-1);
   return;
  }
  if(key==='dorm-1f'||key==='dorm-senior'){enterDorm();return}
  const cm=key.match(/^canteen(?:-(senior|second|first))?(?:-([123])f)?$/);
  if(cm){
   enterCanteen(cm[1]||'senior');
   const fl=cm[2]?Number(cm[2])-1:0;
   if(fl>0&&space)space.at.set(0,fl*4.2,10.0);
   return;
  }
  if(Object.hasOwn(outdoorStarts,key)){
   first=false;mode='walk';visit(outdoorStarts[key]);dirty=true;return;
  }
  if(key.startsWith('spot-')&&Object.hasOwn(nav.gallerySpots,key.slice(5)))return gallerySpot(key.slice(5));const pic=items.findIndex(e=>'pic'+e.key===key);if(key==='hall-north')hall();else if(key==='down-north')startStairs('north',true);else if(/^room-(north|south|corner)$/.test(key))enterRoom(key.slice(5));else if(pic>=0)study(pic);else if(/^walk-(left|right|north|south|meeting|wen-left|wen-right)$/.test(key))startStairs(key.slice(5));else if(key==='gate3')visit(12);else if(key==='map')mapMode();else if(/^dining[123]$/.test(key))visit(6-Number(key.at(-1)));else if(/^roof[123]$/.test(key))diningAbove(6-Number(key.at(-1)));else home()}
 addEventListener('hashchange',()=>{if(play!=='lobby')openView()});
 function resize(){
  const w=Math.max(1,Math.round(canvas.clientWidth||window.visualViewport?.width||innerWidth));
  const h=Math.max(1,Math.round(canvas.clientHeight||window.visualViewport?.height||innerHeight));
  lastCssW=w;lastCssH=h;
  const oldAspect=cam.aspect;
  const pr=Math.max(1,Math.min(devicePixelRatio||1,tier.dpr,Math.sqrt((tier.pixels||Infinity)/(w*h))));
  renderer.setPixelRatio(1);
  renderer.setSize(w,h,false);
  renderer.setDrawingBufferSize(w,h,pr);
  cam.aspect=w/h;
  if(reviewIndex>=0&&oldAspect!==cam.aspect&&!map){
   const standard=aspect=>Math.max(.61,Math.min(1.65,aspect)*Math.tan(pi/6)*nav.views[frameNo-56][3]/18);
   if(Math.abs(cam.zoom-standard(oldAspect))<.01)cam.zoom=standard(cam.aspect);
  }
  cam.updateProjectionMatrix();dirty=true;
  if($('pointing').open)renderer.render(space?.scene||scene,cam);
 }
 addEventListener('resize',resize);
 addEventListener('orientationchange',()=>{resize();setTimeout(resize,80);setTimeout(resize,260);setTimeout(resize,560)});
 if(screen.orientation?.addEventListener)screen.orientation.addEventListener('change',()=>{resize();setTimeout(resize,80);setTimeout(resize,260);setTimeout(resize,560)});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>resize()).observe(canvas);
 resize();
 // Pre-compile WebGL shaders on standard/high tiers; skip blocking compile on ultraLite for instant entry.
 if(!ultraLite){if(renderer.compileAsync)await renderer.compileAsync(scene,cam);else renderer.compile(scene,cam)}
 let before=performance.now();
 async function begin(choice,uniform,resume,npcTone){
  if(play!=='lobby'||!['solo','online'].includes(choice))return;
  if(choice==='online'&&!account)throw Error('Please sign in first');
  await students.dress(uniform,npcTone);
  play=document.body.dataset.play=choice;look=uniform;eyeHeight=cast[look.who].eye;
  $('lobby').hidden=true;
  lighting.change=(ph,wx)=>weather(ph,wx);
  lighting.onTick=()=>{dirty=true};
  weather(lighting.phase,lighting.weather);lens(1);resetInput();
  if(location.hash==='#dorm-1f'||location.hash==='#dorm-senior'||/^#classroom-v[1-5]$/.test(location.hash)||/^#canteen(?:-(?:senior|second|first))?(?:-[123]f)?$/.test(location.hash)||(location.hash.startsWith('#spot-')&&Object.hasOwn(access.spots,location.hash.slice(6)))||Object.hasOwn(outdoorStarts,location.hash.slice(1))||/^#(spot-(beam|corner|link|gallery|phone)|hall-north|down-north|pic(?:[0-9]{2}|v[0-9]{2})|room-(?:north|south|corner)|walk-(?:left|right|north|south|meeting|wen-left|wen-right)|gate3|map|dining[123]|roof[123])$/.test(location.hash)){openView();if(location.hash==='#map'){pos.set(135.9,78,330);pitch=-36}}else hall();
  if(resume){
   const [,md,mp,fp,hd,pt,xyz,zm,fc,mz,pn]=resume;
   if(!location.hash.startsWith('#pic'))leaveStudy();if(stair&&(!location.hash.startsWith('#walk-')||pos.distanceTo(new V(...xyz))>.1||md!=='walk'))stopGuide();mode=md;map=mp;first=fp;heading=hd;pitch=pt;pos.fromArray(xyz);focus=fc;pin=pn;zoom=mz;if(pin)Object.assign(marker,{x:pin[0],z:pin[1]});lens(zm);controls()
  }
  if(resume&&mode==='walk'){
   const r=currentRoom();
   if(r&&(r.closed.every(Boolean)||!valid(pos.x,pos.z,pos.y)))enterRoom(Object.keys(nav.rooms).find(k=>nav.rooms[k]===r));
  }
  before=performance.now();tick(0);draw();
  if(play==='online'){
   updatePeers=crowd(scene,students.peer,altitude,()=>space?null:{x:round(pos.x),y:round(pos.y),z:round(pos.z),yaw:round(heading),kind:mode,color:0,fit:packLook(look),onMap:shareOnMap(account)},()=>{dirty=true});
  }
 }
 addEventListener('pageshow',e=>{if(e.persisted&&play==='online')location.reload()});
 // Integrate up to each input edge, so a short tap between two expensive frames is not lost.
 advance=()=>{const now=performance.now(),dt=clamp((now-before)/1000,0,.15);before=now;if(dt)tick(dt)};
 document.addEventListener('visibilitychange',()=>{before=performance.now();resetInput()});
 function frame(now){
  if(play==='lobby'||document.hidden||dialogs()){
   // Keep movement time paused even if the browser stops scheduling frames.
   before=now;requestAnimationFrame(frame);return;
  }
  advance();
  if(dirty||(animated&&now-painted>=1000/tier.hz))draw();
  requestAnimationFrame(frame);
 }requestAnimationFrame(frame);
 return begin;
}
