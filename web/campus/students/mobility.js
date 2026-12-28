// Keep the navigation height independent from the jump arc: a jump never
// selects an upstairs slab, jumps through a wall or changes the saved floor.
export function mobility(){
  let crouched=false,weight=0,velocity=0,landing=0;
  const state={offset:0,air:0,squat:0};
  return {
    state,
    get crouched(){return crouched},
    reset(){crouched=false;weight=velocity=landing=state.offset=state.air=state.squat=0},
    toggle(){if(!velocity&&!state.offset)crouched=!crouched},
    jump(){
      if(velocity||state.offset||landing)return;
      crouched=false;velocity=3.72;
    },
    tick(dt,ceiling){
      if(!velocity&&!state.offset&&!landing&&weight===+crouched&&state.squat===weight)return false;
      const step=dt*5;
      weight=crouched?Math.min(1,weight+step):Math.max(0,weight-step);
      if(velocity||state.offset){
        const cap=ceiling();
        state.offset+=velocity*dt-6.4*dt*dt;velocity-=12.8*dt;
        if(state.offset>cap){state.offset=cap;velocity=Math.min(velocity,0)}
        if(state.offset<=0){state.offset=velocity=0;landing=.18}
      }
      state.air=Math.sin(Math.min(1,state.offset/.54)*Math.PI/2);
      state.squat=weight*weight*(3-2*weight)+.21*Math.sin(Math.PI*landing/.18);
      landing=Math.max(0,landing-dt);
      return true;
    }
  };
}

// Normal walk speed covers 2.45 treads/second. Cap boost on approach as well
// as on the run, even when a slow device is drawing only a few frames/s.
export function walkSpeed(run,rate,fast,crouched){
  if(run)return Math.min(1.44,run.w*(crouched?1.5:Math.min(3.45,rate*(fast?3.25:2.45))));
  return crouched?.84:1.54*rate*(fast?2:1);
}
