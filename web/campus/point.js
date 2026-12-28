import {Vector3,Quaternion,Raycaster} from './three.module.min.js';
const $=id=>document.getElementById(id);
const fixed=x=>Math.round(x*1e5)/1e5,vec=v=>v.toArray().map(fixed);
const deg=a=>fixed((a*180/Math.PI%360+360)%360);
const world=b=>b.getWorldPosition(new Vector3());

// Pose only the local actor. Never change the shared source skeleton, animation
// mixer, multiplayer state or camera while inspecting a frame.
function gesture(player,target,yaw){
  const [arm,elbow,hand]=['UpperArmR','ForearmR','HandR'].map(n=>player.getObjectByName(n));
  if(!player.visible||!arm||!elbow||!hand)return null;
  const origin=world(arm),direction=target.clone().sub(origin);
  if(direction.length()<.6||direction.dot(new Vector3(Math.sin(yaw),0,-Math.cos(yaw)))<0)return null;
  const saved=[arm,elbow].map(b=>b.quaternion.clone());
  function align(bone,child,destination){
    const from=world(bone),a=world(child).sub(from).normalize(),b=destination.clone().sub(from).normalize();
    const rotation=new Quaternion().setFromUnitVectors(a,b).multiply(bone.getWorldQuaternion(new Quaternion()));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new Quaternion()).invert().multiply(rotation));
    bone.updateWorldMatrix(false,true);
  }
  const joint=origin.clone().addScaledVector(direction.normalize(),origin.distanceTo(world(elbow)));
  joint.y-=.043;
  align(arm,elbow,joint);align(elbow,hand,target);
  return {
    ray:{origin:vec(world(hand)),direction:vec(world(hand).sub(world(elbow)).normalize())},
    reset(){arm.quaternion.copy(saved[0]);elbow.quaternion.copy(saved[1]);arm.updateWorldMatrix(false,true)}
  };
}

export function pointing({player,camera,canvas,renderer,context,toast,rev}){
  const dialog=$('pointing'),pin=$('aimPin'),note=$('pointNote'),message=$('pointInfo');
  const ray=new Raycaster();
  let state,record,pose;
  function pick(u,v){
    const {scene,targets,yaw,at,kind,place,view,inside}=state;
    pose?.reset();pose=null;
    // The game camera can orbit independently of the walking direction.
    ray.setFromCamera({x:2*u-1,y:1-2*v},camera);
    const forward=camera.getWorldDirection(new Vector3());
    ray.near=camera.near/ray.ray.direction.dot(forward);ray.far=camera.far;
    const hit=ray.intersectObjects(targets.filter(o=>o.visible&&o.isMesh&&o.material.visible),false)[0];
    const target=hit?.point||ray.ray.at(80,new Vector3());
    if(kind==='walk')pose=gesture(player,target,yaw);
    if(player.visible)renderer.render(scene,camera);
    const location=hit?{
      xyz:vec(hit.point),meters:fixed(hit.distance),mesh:hit.object.name||null,
      material:hit.object.material.name||null,instance:hit.instanceId??null
    }:null;
    record={format:'XCYG/point/1',revision:rev,place,space:inside||'campus',view,
      quality:canvas.dataset.quality,light:canvas.dataset.light,kind,
      actor:kind==='fly'?null:{xyz:vec(at),yaw:deg(yaw),forward:vec(new Vector3(Math.sin(yaw),0,-Math.cos(yaw))),squat:Number(canvas.dataset.squat)},
      camera:{xyz:vec(camera.position),quaternion:vec(camera.quaternion),forward:vec(forward),
        heading:deg(Math.atan2(forward.x,-forward.z)),pitch:fixed(Math.asin(forward.y)*180/Math.PI),
        fov:fixed(camera.fov),zoom:fixed(camera.zoom),aspect:fixed(camera.aspect)},
      aim:{screen:[fixed(u),fixed(v)],direction:vec(ray.ray.direction),hit:location},hand:pose?.ray||null};
    canvas.dataset.point=JSON.stringify(record);
    pin.style.left=u*100+'%';pin.style.top=v*100+'%';pin.classList.toggle('miss',!hit);
    message.textContent=place+'　'+(hit?`距镜头 ${hit.distance.toFixed(1)} 米`:'未碰到建筑或地面 · 仅记录方向');
    $('manualPoint').hidden=true;
  }
  function open(){
    if(dialog.open)return;
    state=context();if(!state)return;
    note.value='';$('manualPoint').hidden=true;
    dialog.showModal();$('aimSurface').focus({preventScroll:true});pick(.5,.5);
  }
  const data=()=>({...record,created:new Date().toISOString(),note:note.value.trim()});
  function save(){
    if(!dialog.open||!record)return;
    const a=document.createElement('a');
    a.download=`XCYG-point-${Date.now()}.json`;
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data(),null,2)],{type:'application/json'}));
    dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    dialog.close();toast('已请求下载标记 · 可在浏览器下载记录中查看');
  }
  $('copyPoint').onclick=async()=>{
    const value='XCPOINT:'+JSON.stringify(data());
    try{await navigator.clipboard.writeText(value);message.textContent='已复制标记，可直接粘贴到聊天里'}
    catch{const area=$('manualPoint');area.hidden=false;area.value=value;area.focus();area.select();message.textContent='请手动复制下方标记'}
  };
  $('aimSurface').onclick=e=>{
    const r=canvas.getBoundingClientRect();pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  };
  $('pointHere').onclick=open;$('savePoint').onclick=save;
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='KeyG'&&e.target!==note&&e.target!==$('manualPoint')){e.preventDefault();save()}
    if(e.key==='Enter'&&e.target===note){e.preventDefault();save()}
  });
  dialog.onclose=()=>{
    pose?.reset();pose=state=record=null;delete canvas.dataset.point;note.value='';$('manualPoint').value='';
  };
  return open;
}
