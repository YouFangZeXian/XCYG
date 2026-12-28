import { Vector3 } from '../three.module.min.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const deg=180/Math.PI;

// Only the third-person walking camera owns this state. Never move the player,
// change the direction of input or switch POV to resolve a blocked sightline.
export function chaseCamera(clearance,valid,beamAt){
  const pivot=new Vector3(),delta=new Vector3();
  let last=null,yaw,reach,height,lens,flight;
  function reset(){last=null}
  function update(cam,at,room,steps,floor,heading,pitch,eye,motion,now){
    const fresh=last===null||last.room!==room;
    const dt=fresh?0:clamp((now-last.time)*.001,0,.1);
    // A short look-ahead also covers strafing across the end of a handrail.
    const ahead=dt>0?Math.min(6,.22/dt):0;
    const vx=ahead?clamp((at.x-last.x)*ahead,-.35,.35):0;
    const vz=ahead?clamp((at.z-last.z)*ahead,-.35,.35):0;
    last={room,time:now,x:at.x,z:at.z};
    let settling=false;
    function ease(from,to,speed,cap=Infinity){
      if(fresh||Math.abs(to-from)<.001)return to;
      settling=true;
      return from+clamp((to-from)*(1-Math.exp(-dt*speed)),-cap*dt,cap*dt);
    }
    const {squat,offset}=motion;
    let beam=!room&&beamAt(at.x,at.z,at.y);
    const base=steps?steps.level:floor;
    flight=ease(flight,steps?1:0,8);
    const distance=(cam.aspect<.85?3.25:2.95)-.39*flight;
    // Probe the swept boom, not just the endpoint. Indoor sets have their own
    // local collision coordinates. Only search adjacent azimuths if boxed in.
    function span(a,limit,x0=at.x,z0=at.z){
      const dx=-Math.sin(a),dz=Math.cos(a);
      const free=(t,w=0)=>{
        const x=x0+dx*t+dz*w,z=z0+dz*t-dx*w;
        return room?room.valid(x,z,at.y):valid(x,z,at.y,squat);
      };
      // Give the near plane width. A single ray parallel to a wall can be
      // technically clear while half the screen is buried in a window frame.
      for(let t=.15;t<limit+.35;t+=.15){
        const w=Math.min(.25,.25*t);
        if(!free(t)||!free(t,w)||!free(t,-w))return clamp(t-.35,0,limit);
      }
      return limit;
    }
    // A slight oblique view separates the shoes on a flight. The penalty for
    // crossing shoulders keeps the same side through a switchback or wall turn.
    const desired=heading+.29*flight;
    const roomFor=2, minArm=1.16;
    const backing=vz*Math.cos(desired)-vx*Math.sin(desired)>.06;
    let target=desired;
    if(span(desired,roomFor)<roomFor){
      let best=Infinity;
      function consider(a){
        const roomNow=span(a,roomFor);
        const future=backing?span(a,roomFor,at.x+vx,at.z+vz):roomNow;
        const short=roomFor-Math.min(roomNow,future);
        const score=short*short*2.4+Math.abs(turn(a-desired))+(fresh?0:.32*Math.abs(turn(a-yaw)));
        if(score<best){best=score;target=a}
      }
      consider(desired);
      if(!fresh)consider(yaw);
      for(let i=0;i<24;i++)consider(i*Math.PI/12);
    }
    if(fresh)yaw=target;
    let arc=turn(target-yaw);
    // Going around the open side is preferable to rotating through a wall.
    if(Math.abs(arc)>1.6&&span(yaw+arc/2,.85)<.75&&span(yaw+arc/2+Math.PI,.85)>.8)
      arc-=Math.sign(arc)*2*Math.PI;
    // Pull in before sweeping past a corner. If the next angle would lose
    // metres in one frame, rotate only as far as the shortening arm permits.
    let next=ease(yaw,yaw+arc,12,3.25),sweep=distance;
    if(!fresh&&reach>minArm&&Math.abs(next-yaw)>.001&&span(next,reach)<reach-4*dt){
      sweep=reach-4*dt;
      let lo=yaw,hi=next;
      for(let i=0;i<4;i++){
        const mid=(lo+hi)/2;
        if(span(mid,sweep)<sweep)hi=mid;else lo=mid;
      }
      next=lo;
    }
    // When backing into a wall prioritise sliding over pulling all the way in.
    if(!fresh&&span(next,minArm)<.98&&span(target,minArm)>=1.1)
      next=yaw+clamp(arc,-4*dt,4*dt);
    yaw=next;
    const dx=-Math.sin(yaw),dz=Math.cos(yaw);
    const slope=steps?-(steps.axis[0]*dx+steps.axis[1]*dz)*flight:0;
    const lift=.52*offset-.31*squat;
    // Follow the continuous stair grade, not the discrete tread collisions.
    // Raise the camera looking downhill; keep it under the next run uphill.
    const rise=1.93-2.55*Math.sin(pitch)-slope*(slope>0 ? .39 : 1);
    // Keep ducking until the lens, not just the student, clears a lintel.
    if(!room&&squat>.5)for(let t=.2;!beam&&t<distance+.2;t+=.2)
      beam=beamAt(at.x+dx*t,at.z+dz*t,at.y);
    const top=beam?beam.clearance-.18:room?3.52:3.75;
    const goal=clamp(rise+lift,.56,top);
    height=Math.min(top,ease(height,goal,10,2.2));
    const wanted=(distance+.21*Math.min(slope,0))*Math.max(.65,Math.cos(pitch));
    // A desk can block walking without blocking the view over it. Use the
    // actual sightlines below for the last metre instead of collapsing to zero.
    let limit=Math.max(room?0:minArm,Math.min(sweep,span(yaw,wanted)));
    const head=base+eye+.15+offset-.36*squat;
    const sole=base-.10+offset;
    // Constrain both ends of the shot. A line from the torso alone misses
    // low stair soffits over the head and railings between the feet and lens.
    let high=base+height;
    function trace(y,forecast=false){
      pivot.set(at.x,y,at.z);
      if(forecast){
        const {axis,run,w}=steps;
        const rise=(run.top-run.low)/(run.n*w);
        pivot.x+=vx;pivot.z+=vz;pivot.y+=(vx*axis[0]+vz*axis[1])*rise;
      }
      delta.set(dx*limit,high-y,dz*limit);
      return clearance(pivot,delta,.26)/Math.max(.0001,delta.length());
    }
    const moving=Math.hypot(vx,vz)>.02;
    let forecast=moving?span(yaw,limit,at.x+vx,at.z+vz):limit;
    if(!room){
      const crown=head-.08;
      // Anticipate the leading edge of a slab on an ascent. Start retracting
      // while there is still space to move, keeping the real hit as a hard cap.
      if(moving&&steps)forecast=Math.min(forecast,limit*trace(crown,true));
      const ratio=trace(crown);
      limit*=ratio;high=crown+(high-crown)*ratio;
      limit*=trace(sole+.35);
    }
    const aim=Math.min(limit,Math.max(minArm,forecast));
    reach=fresh||reach>limit?limit:ease(reach,aim,reach>aim?10:5.5);
    let arm=reach;
    // Check the *damped* endpoint too. On a low flight a shorter horizontal
    // offset can still be inside the corner of the slab above the lens.
    if(steps&&reach<limit){
      limit=reach;
      const safe=trace(sole+.35);
      if(safe<1){arm*=safe;high=sole+.35+(high-sole-.35)*safe}
    }
    cam.position.set(at.x+dx*arm,high,at.z+dz*arm);
    // Centre the angular extent from box lid to trailing heel, not the eye.
    // Reserve space below for the tread and the bottom overlay. Do not alter zoom.
    const upper=Math.atan2(head-high,Math.max(.05,arm+(head<high ? .2 : -.2)));
    const lower=Math.atan2(sole-high,Math.max(.05,arm-.34));
    const tilt=(upper+lower)/2-.012;
    const opening=clamp((upper-lower)*deg*1.41,60,87);
    lens=fresh||opening>lens?opening:ease(lens,opening,7);
    const guard=Math.max(flight,clamp((2.75-arm)*2,0,1));
    const fit=2*deg*Math.atan(cam.zoom*Math.tan(clamp((upper-lower)*.59,0,1.4)));
    const field=cam.zoom>1 ? lens+guard*Math.max(0,fit-lens) : lens;
    return {yaw,tilt,field,settling};
  }
  return {reset,update};
}
