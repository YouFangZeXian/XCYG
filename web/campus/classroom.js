// Axes are authored in each wing's frame so classroom left always means the window side.
export function locate(rooms, x, z) {
  for (const room of rooms) {
    const dx = x - room.origin[0], dz = z - room.origin[1];
    const u = dx * room.left[0] + dz * room.left[1];
    const v = dx * room.forward[0] + dz * room.forward[1];
    if (u >= 0 && v >= 0 && u <= room.width && v <= room.depth) return { room, u, v };
  }
}

// The shadow texel footprint used for the whole court is larger than a desk leg.
// Restrict the frustum indoors; the same real mullions, blades, desks and curtains cast all shadows.
export function indoorLight(T, scene, sun, hemi, rooms) {
  const fill = new T.PointLight(0xffebcc, 0, 14, 1.45);
  scene.add(fill);
  let outside;
  function remember() {
    outside = [sun.color.clone(), sun.intensity, hemi.intensity, scene.environmentIntensity];
  }
  function update(at, phase, globalDirection) {
    const room = at?.room;
    const [color, direct, ambient, env] = outside;
    sun.color.copy(color); sun.intensity = direct; hemi.intensity = ambient;
    scene.environmentIntensity = env; fill.intensity = 0;
    if (!room) return globalDirection;
    const { origin, left, forward, width, wall, depth, height } = room;
    const center = i => origin[i] + (width + wall) * .5 * left[i] + depth * .5 * forward[i];
    const night = phase === 'night', dusk = phase === 'dusk';
    fill.position.set(center(0), height + 2.28, center(1));
    fill.intensity = night ? 4.2 : dusk ? 1.85 : 0;
    fill.color.set(night ? 0xffebcc : 0xffa64d);
    hemi.intensity = night ? .82 : dusk ? .48 : .78;
    scene.environmentIntensity = night ? .08 : dusk ? .12 : .21;
    if (night) return globalDirection;
    // Art-directed golden sunset in the local frame matching Photo 8 (warm amber shafts + deep shadow contrast).
    const slope = dusk ? .195 : .46, offset = dusk ? .38 : .24;
    sun.color.set(dusk ? 0xffa64c : 0xfff3de); sun.intensity = dusk ? 15.2 : 6.1;
    return new T.Vector3(left[0] - offset * forward[0], slope, left[1] - offset * forward[1]).normalize();
  }
  return { remember, update, at: (x, y, z) => {
    const hit = locate(rooms, x, z);
    if (hit && hit.u >= hit.room.wall - .09 && y >= hit.room.height - .15 && y < hit.room.height + 3.25) return hit;
  } };
}

// The campus's outdoor environment probe cannot see inside the school. Approximate diffuse
// window bounce and project the two actual apertures into the varnish in room coordinates.
// No additional reflection passes; direct sun and all cast shadows still use the shadow map.
export function classroomFinish(material, {north, south}) {
  const type = material.name.slice(5);
  // A small run of off-white stair wainscot shares the tile material outside either room.
  if (type.endsWith('glass')) material.depthWrite = false;
  if (type === 'steel') material.roughness = .39;
  if (type === 'matte') material.color.set(0x586573);
  if (type === 'slate') material.color.set(0x363c3c);
  if (material.normalMap) material.normalScale.setScalar(.21);
  const opening = {value: 1};
  material.userData.windowLight = opening;
  const frame = r => [...r.origin, ...r.left].map(x => x.toFixed(7)).join(',');
  const size = r => [r.width, r.depth, r.wall, r.height].map(x => x.toFixed(5)).join(',');
  const polished = ['honey', 'tile', 'terrazzo', 'matte', 'steel', 'skirt', 'door-wood'].includes(type);
  const grain = ['honey', 'lectern', 'wood-trim'].includes(type);
  const ground = type === 'terrazzo';
  material.customProgramCacheKey = () => 'room-' + type;
  material.onBeforeCompile = shader => {
    shader.uniforms.windowLight = opening;
    shader.vertexShader = 'varying vec3 roomWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nroomWorld = position;');
    shader.fragmentShader = 'varying vec3 roomWorld; uniform float windowLight;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if (roomWorld.x < 40. || roomWorld.x > 101.) {
      bool north = roomWorld.x > ${(north.origin[0]*.5+south.origin[0]*.5).toFixed(4)};
      vec4 frame = north ? vec4(${frame(north)}) : vec4(${frame(south)});
      vec4 sizeM = north ? vec4(${size(north)}) : vec4(${size(south)});
      vec2 leftM = frame.zw, frontM = vec2(-leftM.y,leftM.x);
      float u = dot(roomWorld.xz-frame.xy,leftM), v = dot(roomWorld.xz-frame.xy,frontM);
      float h = roomWorld.y-sizeM.w, widthM = sizeM.x-.36-sizeM.z;
      float dx = max(0.,sizeM.x-u), dv = abs(v-sizeM.y*.5);
      float sideDistance = abs(dv-sizeM.y*.25);
      vec3 wn = inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      vec3 ray = normalize(roomWorld-cameraPosition);
      float sky = max(0.,1.-.46*dot(wn.xz,leftM)+.34*wn.y);
      float falloff = (.09+.76*exp(-.37*dx))*(1.-.42*smoothstep(1.15,2.45,sideDistance));
      float corner = min(min(abs(u-sizeM.z),abs(dx-.36)),min(abs(v-.16),abs(sizeM.y-v-.16)));
      float occlusion = 1.-.19*exp(-5.*corner)-.19*exp(-6.*abs(h-3.19))-.23*exp(-5.*abs(h));
      if(abs(wn.y)>.87) occlusion+=.185*exp(-6.*abs(h-3.19))+.22*exp(-5.*abs(h));
      if(abs(wn.y)<.6) occlusion+=.17*exp(-5.*corner);
      // Indirect skylight + rich warm amber bounce from sunlit desktops & book mountains onto shaded walls/ceiling.
      float duskTone = smoothstep(1.3, .75, windowLight) * step(.15, windowLight);
      vec3 skyTint = mix(vec3(.88,.92,1.), vec3(1.,.78,.54), duskTone);
      vec3 bounceTint = mix(vec3(1.,.82,.60), vec3(1.,.68,.36), duskTone);
      outgoingLight += diffuseColor.rgb*(windowLight*falloff*sky*skyTint+
        (.07+.15*max(0.,-wn.y))*bounceTint*min(1.2,windowLight+.25));
      ${grain ? `float freq = (v+u*.034+h)*249.;
        float wood = sin(freq + 1.5*sin(u*2.+v*5.))+sin(freq*.432+cos(v*23.));
        outgoingLight *= .995+.029*wood/(1.+fwidth(freq));` : ''}
      ${polished ? `vec3 r = reflect(ray,wn);
        float dr = dot(leftM,r.xz), t = dx/max(.0001,dr);
        float ry = h+t*r.y, rv = abs(abs(v+t*dot(frontM,r.xz)-sizeM.y*.5)-sizeM.y*.25);
        float edge = max(abs(ry-1.79)-.845,rv-sizeM.y*.25+.69);
        float glint = (1.-smoothstep(-.17,.26,edge))*step(.01,dr)*(.8+.2*smoothstep(.01,.13,abs(rv-sizeM.y*.141)));
        float grazing = 1.-abs(dot(wn,ray));
        outgoingLight += glint*vec3(1.,.916,.807)*windowLight*(.18+grazing*grazing)*${type==='honey'?'.79':type==='matte'?'.095':'.245'};` : ''}
      ${ground ? `float pitchM=(sizeM.y-5.68)/(north?5.:3.);
        float rowM=clamp(floor((v-1.43)/pitchM+.5),0.,north?5.:3.);
        float under=abs(v-1.43-rowM*pitchM);
        float seat=abs((u-sizeM.z)-.5*widthM);
        float groupM=min(abs(seat-widthM*.12)-.735,abs(seat-widthM*.36)-.735);
        occlusion*=.54+.46*smoothstep(-.09,.38,max(groupM,under-.35));` : ''}
      outgoingLight *= max(.38,occlusion);
      }
      #include <opaque_fragment>`);
  };
}

// The two high openings each have a fixed outer pane and an inner sliding pane.
// Only the latter is batched into room-slider*. Translate parallel to the local
// corridor: no change to height, distance from wall or normals, even on the diagonal wing.
export function transoms(meshes, invalidate) {
  const states = new Map();
  const panes = meshes.filter(m => m.material.name.startsWith('room-slider')).map(({geometry}) => {
    const {position} = geometry.attributes;
    return {geometry, position, rest: position.clone()};
  });
  function apply(room, amount) {
    const {origin:[x,z], forward:[fx,fz], depth, left, wall} = room;
    for (const {position, rest, geometry} of panes) {
      for (let i=0; i<rest.count; i++) {
        const dx=rest.getX(i)-x, dz=rest.getZ(i)-z;
        const v=dx*fx+dz*fz;
        if (v<0 || v>depth || Math.abs(dx*left[0]+dz*left[1]-wall)>.11) continue;
        const shift = (v<depth/2 ? 1 : -1)*(room.slide ?? .677)*amount;
        position.setX(i,rest.getX(i)+shift*fx);
        position.setZ(i,rest.getZ(i)+shift*fz);
      }
      position.needsUpdate=true;
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    }
    invalidate();
  }
  function toggle(room) {
    const state=states.get(room) ?? {open:false, value:0, raf:0};
    states.set(room,state);state.open=!state.open;
    cancelAnimationFrame(state.raf);
    const start=performance.now(), initial=state.value, target=Number(state.open);
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380*Math.abs(target-initial);
    function tick(now) {
      const t=duration ? Math.max(0,Math.min(1,(now-start)/duration)) : 1;
      state.value=initial+(target-initial)*t*t*(3-2*t);
      apply(room,state.value);
      if(t<1)state.raf=requestAnimationFrame(tick);
    }
    tick(start);
    return state.open;
  }
  return {toggle,isOpen: room => !!states.get(room)?.open};
}
