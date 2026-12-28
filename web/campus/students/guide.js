// Preserve the authored entrance and exit; repeat only the switchback, not
// the approach through the ground-floor facade. Every waypoint is walked.
export function guidedPath(nav,id,level){
  const path=nav.stairRoutes[id];
  const loop=id==='north'?[[104.4,238.03],...path.slice(1,3),[104.4,240.82]]:path.slice(1,5);
  return [path[0],...Array.from({length:level-1},()=>loop).flat(),...path.slice(id==='north'?3:5)];
}
