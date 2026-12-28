import { Vector3 as V, Quaternion as Q, MathUtils } from '../three.module.min.js';
const {clamp,lerp}=MathUtils;
const smooth=t=>t*t*(3-2*t), wrap=t=>t-Math.floor(t);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pos=o=>o.getWorldPosition(new V());
export { flights } from './treads.js';
function align(bone,child,end){
  const origin=pos(bone),before=pos(child).sub(origin).normalize(),after=end.clone().sub(origin).normalize();
  const rot=new Q().setFromUnitVectors(before,after).multiply(bone.getWorldQuaternion(new Q()));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new Q()).invert().multiply(rot));
  bone.updateWorldMatrix(false,true);
}
// Solve the actual lower limb, not the entire body, when one shoe is a step higher.
function bend(leg,end,forward,flat){
  const {hip,knee,foot,a,b}=leg,h=pos(hip),v=end.clone().sub(h),d=Math.max(.001,v.length());v.divideScalar(d);
  const along=(a*a-b*b+d*d)/(2*d),across=Math.sqrt(Math.max(0,a*a-along*along));
  const pole=forward.clone().addScaledVector(v,-forward.dot(v)).normalize();
  const joint=h.addScaledVector(v,along).addScaledVector(pole,across);
  align(hip,knee,joint);align(knee,foot,end);
  foot.quaternion.copy(knee.getWorldQuaternion(new Q()).invert().multiply(flat));
  foot.updateWorldMatrix(false,true);
}
const ease=t=>smooth(clamp(t,0,1));
// Clearance is measured at the edges as well as the ankle. A sole crosses the
// first riser before its centre does, and the heel leaves the last one late.
function supportAt(sole,fwd,side,scale,altitude,ref){
  let top=-Infinity;
  for(const a of [-.083,.054,.195])for(const b of [-.055,.055]){
    const y=altitude(sole.x+scale*(a*fwd.x+b*side.x),sole.z+scale*(a*fwd.z+b*side.z),ref);
    if(Math.abs(y-ref)<.445)top=Math.max(top,y);
  }
  return Number.isFinite(top)?top:ref;
}
export function gait(actor,altitude,treads){
  const {root,body,legs}=actor,scale=actor.height/1.72;
  const pelvis=body.getObjectByName('Pelvis'),hipHeight=pos(pelvis).y;
  let phase=.25,yaw=0,last=null,turn=0,heading=0,idle=0,wasMoving=false;
  let settle=1,rest=[],previous=[],lastRun=null;
  const support=[0,0];
  function reset(){last=null;previous=[];lastRun=null;wasMoving=false;settle=1}
  function update(p,look,dt,running=false,motion={}){
    const dx=last?p.x-last.x:0,dz=last?p.z-last.z:0,dist=Math.hypot(dx,dz),warp=!last||dist>2.1;
    const moving=!warp&&dist>1e-5,target=moving?Math.atan2(dx,-dz):look;
    if(warp){reset();heading=yaw=look;phase=.25;turn=0}
    const spin=angle(look-heading);heading=look;
    if(Math.abs(spin)>.001||(!moving&&Math.abs(angle(target-yaw))>.05))turn=.16;else turn=Math.max(0,turn-dt);
    yaw+=clamp(angle(target-yaw),-dt*11,dt*11);
    const stair=treads(p),air=motion.air||0,squat=motion.squat||0;
    const forward=new V(Math.sin(yaw),0,-Math.cos(yaw)),side=new V(-Math.cos(yaw),0,-Math.sin(yaw));
    const along=stair?stair.axis[0]*forward.x+stair.axis[1]*forward.z:0;
    const across=stair&&moving?(dx*stair.axis[0]+dz*stair.axis[1])/dist:0;
    const climb=stair&&Math.abs(across)>.42,dir=Math.sign(across);
    const name=moving?(climb?(dir>0?'Up':'Down'):(running?'Jog':'Walk')):turn?'Turn':'Idle';
    const stride=(running?1.39:1.1)*scale*(1-.29*squat);
    idle+=dt;
    if(climb)phase=wrap(dir*stair.u*.5);
    else if(moving)phase=wrap((wasMoving?phase:.25)+dist/stride);
    else if(turn)phase=wrap(phase+Math.abs(spin)/2.2+dt*.3);
    else phase=wrap(idle/3);
    if(!moving&&wasMoving){rest=previous;settle=0}
    if(!moving)settle=Math.min(1,settle+dt/.19);
    root.position.copy(p);root.rotation.y=Math.PI-yaw;body.position.set(0,0,-.115*squat*scale);
    actor.pose(air?'Idle':name,phase,dt,warp);
    actor.posture(squat,air,climb&&dir>0?.085:0);
    root.updateMatrixWorld(true);
    // Follow a continuous grade while the unloaded foot swings. Transfer the
    // weight early uphill and late downhill, then extend over the planted shoe.
    // Use the measured riser, not a fixed crouch deducted on every staircase.
    const inset=stair?ease(Math.min(stair.u+1.48,stair.n+1.48-stair.u)/.95):0;
    const offset=motion.offset||0,drop=(.345*squat+.105*air)*scale;
    let lower=offset-drop;
    if(climb){
      const {floor,i,u}=stair,t=u-i;
      const prev=floor(i-1),here=floor(i);
      const push=Math.sin(t*Math.PI)**2;
      const transfer=lerp(prev,here,t+.215*push);
      // Remove the in-place animation's vertical bob. Keep a soft knee as
      // each ankle reaches the back of its support interval.
      lower+=inset*(hipHeight+transfer-pos(pelvis).y-((dir>0?.012:.002)-.012*push)*scale);
    }else if(moving)lower-=.023*scale*(1+Math.cos(phase*4*Math.PI));
    else if(stair)lower+=inset*(hipHeight+p.y-pos(pelvis).y-.012*scale);
    const targets=legs.map((leg,i)=>{
      const h=pos(leg.hip),cyc=wrap(phase+i*.5),s=clamp(cyc*2-1,0,1);
      const lateral=(i?-1:1)*(actor.id==='A'?.097:.085)*(1+squat*.29);
      const sole=p.clone().addScaledVector(side,lateral);
      let ref=p.y,arc=0,plant=null;
      if(climb){
        const {u,w,axis,floor}=stair;
        const k=dir>0?Math.floor(u):Math.ceil(u)-1;
        const planted=cyc<.5,from=planted?k:k-dir,to=planted?k:k+dir;
        const center=lerp(from,to,ease((s-.15)/.7))+.5;
        const path=clamp((center-u)*w,-.47,.47);
        // Keep the footprint centred even at an oblique approach. The ankle is
        // behind the centre of the sneaker, not at the middle of the tread.
        const lateralShift=lateral*(side.x*axis[0]+side.z*axis[1]);
        const adjust=lerp(0,path-lateralShift-.054*scale*along,inset);
        sole.x+=adjust*axis[0];sole.z+=adjust*axis[1];
        if(planted&&inset===1&&!air){
          plant=k;
          const prev=previous[i];
          if(lastRun===stair.run&&prev?.plant===k&&Math.abs(along)>.65&&Math.hypot(prev.sole.x-sole.x,prev.sole.z-sole.z)<.34){
            sole.x=prev.sole.x;sole.z=prev.sole.z;
          }
        }
        ref=floor(Math.floor(center));
        if(!planted){
          // Rise first on ascent, extend over the lip first on descent. The
          // swing clears both nosings without snapping up at the support probe.
          const a=floor(from),b=floor(to),mid=floor(k);
          const t=dir>0?s:1-s,low=Math.min(a,b),high=Math.max(a,b);
          arc=lerp(low,mid,ease(t/.21))+(high-mid)*ease((t-.19)/.46)
            +Math.sin(Math.PI*s)**2*.077*scale-ref;
        }
      }else if(moving){
        // During stance the ankle travels backwards exactly as fast as the root.
        const shift=cyc<.5?.25-cyc:smooth(s)-.25-s*.5;
        sole.addScaledVector(forward,shift*stride);
        arc=Math.sin(s*Math.PI)**2*(running?.14:.085)*scale;
      }else if(stair){
        const [ax,az]=stair.axis;
        const d=(stair.i+.5-stair.u)*stair.w-.054*scale*along;
        const move=(d-lateral*(side.x*ax+side.z*az))*inset*ease(Math.abs(along)/.7);
        sole.x+=move*ax;sole.z+=move*az;
      }else if(turn)arc=.032*Math.max(0,Math.sin(cyc*Math.PI*2));
      if(!moving&&settle<1){
        const r=rest[i],t=smooth(settle);
        sole.x=lerp(r.sole.x,sole.x,t);sole.z=lerp(r.sole.z,sole.z,t);
        arc=r.lift*(1-t);
      }
      if(air){
        const tuck=p.clone().addScaledVector(side,lateral).addScaledVector(forward,i?-.13:.17);
        sole.lerp(tuck,air);arc*=1-air;
      }
      const floor=supportAt(sole,forward,side,scale,altitude,ref);
      const lift=Math.max(0,arc+(climb?ref-floor:0))+offset+air*(i?.163:.082)*scale;
      sole.y=floor+leg.ankle+lift+.002;
      const reach=Math.sqrt(Math.max(0,(leg.a+leg.b-(climb?.004:.001)*scale)**2-(sole.x-h.x)**2-(sole.z-h.z)**2));
      lower=Math.min(lower,sole.y+reach-h.y);
      return {sole,floor,lift,plant};
    });
    body.position.y=lower;body.updateMatrixWorld(true);
    for(const [i,l] of legs.entries()){
      const {sole,floor,lift}=targets[i];
      bend(l,sole,forward,root.quaternion.clone().multiply(l.level));
      const spot=sole.clone().addScaledVector(forward,.046);spot.y=floor+.004;
      l.shadow.position.copy(root.worldToLocal(spot));l.shadow.material.opacity=clamp(1-lift*4,.19,1);
      l.shadow.scale.y=stair?Math.min(1,stair.w/.39):1;
      support[i]=pos(l.foot).y-l.ankle-floor;
    }
    last=p.clone();wasMoving=moving;previous=targets;lastRun=stair?.run;
    const action=air?'Jump':squat>.5?(moving?'CrouchWalk':'Crouch'):name;
    return {action,phase,support,turning:turn>0||Math.abs(angle(target-yaw))>.002||(!moving&&settle<1),yaw};
  }
  return {update,reset};
}
