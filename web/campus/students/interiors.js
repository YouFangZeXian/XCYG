import * as T from '../three.module.min.js';

// Independent playable interiors for campus buildings exported as solid shells.
// Enter/leave at a facade without turning off outside collision polygons.
function canvasTex(w,h,paint,repeat=[1,1]){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat[0],repeat[1]);map.anisotropy=4;
  return map;
}

// Planar real-time mirror (renders reflected camera with oblique near-plane clipping
// and forces the player rig visible during the mirror pass so 1st-person reflects the character).
function createMirrorSystem(){
  const rt=new T.WebGLRenderTarget(1024,1024,{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,
  });
  const mCam=new T.PerspectiveCamera();
  const mirrorVP=new T.Matrix4();
  const plane=new T.Plane();
  const clipPlane=new T.Vector4();
  const q=new T.Vector4();
  const lookTarget=new T.Vector3();
  const reflPos=new T.Vector3();
  const reflTarget=new T.Vector3();
  const reflUp=new T.Vector3();
  const camToMirror=new T.Vector3();
  const mirrors=[];

  const mirrorVert=`
    uniform mat4 mirrorVP;
    varying vec4 vMirrorCoord;
    varying vec2 vUv;
    void main(){
      vUv=uv;
      vec4 wp=modelMatrix*vec4(position,1.0);
      vMirrorCoord=mirrorVP*wp;
      gl_Position=projectionMatrix*viewMatrix*wp;
    }
  `;
  const mirrorFrag=`
    uniform sampler2D tMirror;
    uniform float uActive;
    varying vec4 vMirrorCoord;
    varying vec2 vUv;
    void main(){
      vec3 base=vec3(0.70,0.77,0.80);
      if(uActive>0.5 && vMirrorCoord.w>0.001){
        vec2 suv=vMirrorCoord.xy/vMirrorCoord.w*0.5+0.5;
        vec2 clamped=clamp(suv,vec2(0.002),vec2(0.998));
        vec3 refl=texture2D(tMirror,clamped).rgb;
        float diag=smoothstep(0.0,1.0,vUv.x*0.6+vUv.y*0.4);
        base=refl*vec3(0.96,0.985,0.995)+vec3(0.014,0.018,0.022)*diag;
      }
      float edge=smoothstep(0.0,0.025,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));
      base=mix(vec3(0.45,0.52,0.56),base,0.88+0.12*edge);
      gl_FragColor=vec4(base,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  function addMirror(scene,pos,normalVec,w,h,disposables){
    const mat=new T.ShaderMaterial({
      uniforms:{
        tMirror:{value:rt.texture},
        mirrorVP:{value:new T.Matrix4()},
        uActive:{value:0},
      },
      vertexShader:mirrorVert,
      fragmentShader:mirrorFrag,
    });
    const geo=new T.PlaneGeometry(w,h);
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(...pos);
    // PlaneGeometry faces +Z; align +Z to normalVec (+X or -X)
    if(normalVec.x>0.5)mesh.rotation.y=Math.PI/2;
    else if(normalVec.x<-0.5)mesh.rotation.y=-Math.PI/2;
    else if(normalVec.z<-0.5)mesh.rotation.y=Math.PI;
    scene.add(mesh);
    disposables.push(geo,mat);
    const entry={
      mesh,mat,
      center:new T.Vector3(...pos),
      normal:normalVec.clone().normalize(),
    };
    mirrors.push(entry);
    return entry;
  }

  function render(renderer,scene,cam,player){
    let best=null,bestDist=8.5;
    for(const m of mirrors){
      m.mat.uniforms.uActive.value=0;
      camToMirror.subVectors(cam.position,m.center);
      const front=camToMirror.dot(m.normal);
      if(front<=0.02)continue;
      const d=camToMirror.length();
      if(d<bestDist){bestDist=d;best=m}
    }
    if(!best)return;

    const n=best.normal,p0=best.center;
    const distPos=camToMirror.subVectors(cam.position,p0).dot(n);
    reflPos.copy(cam.position).addScaledVector(n,-2*distPos);

    cam.getWorldDirection(lookTarget);
    lookTarget.add(cam.position);
    const distTgt=camToMirror.subVectors(lookTarget,p0).dot(n);
    reflTarget.copy(lookTarget).addScaledVector(n,-2*distTgt);

    reflUp.set(0,1,0).applyQuaternion(cam.quaternion);
    reflUp.addScaledVector(n,-2*reflUp.dot(n)).normalize();

    mCam.position.copy(reflPos);
    mCam.up.copy(reflUp);
    mCam.lookAt(reflTarget);
    mCam.fov=cam.fov;
    mCam.aspect=cam.aspect;
    mCam.zoom=cam.zoom;
    mCam.near=0.05;
    mCam.far=40;
    mCam.updateMatrixWorld();
    mCam.updateProjectionMatrix();

    // Oblique near-plane clipping on mirror plane so walls behind the mirror never occlude the reflection.
    plane.setFromNormalAndCoplanarPoint(n,p0);
    plane.constant-=0.008;
    plane.applyMatrix4(mCam.matrixWorldInverse);
    clipPlane.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const proj=mCam.projectionMatrix;
    const e=proj.elements;
    q.x=(Math.sign(clipPlane.x)+e[8])/e[0];
    q.y=(Math.sign(clipPlane.y)+e[9])/e[5];
    q.z=-1.0;
    q.w=(1.0+e[10])/e[14];
    clipPlane.multiplyScalar(2.0/clipPlane.dot(q));
    e[2]=clipPlane.x;
    e[6]=clipPlane.y;
    e[10]=clipPlane.z+1.0;
    e[14]=clipPlane.w;
    mCam.projectionMatrixInverse.copy(proj).invert();

    mirrorVP.multiplyMatrices(proj,mCam.matrixWorldInverse);
    best.mat.uniforms.mirrorVP.value.copy(mirrorVP);
    best.mat.uniforms.uActive.value=1;

    const prevRT=renderer.getRenderTarget();
    const prevPlayerVis=player?player.visible:false;
    best.mesh.visible=false;
    if(player){
      player.visible=true;
      player.updateMatrixWorld(true);
    }
    try{
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene,mCam);
    }finally{
      renderer.setRenderTarget(prevRT);
      best.mesh.visible=true;
      if(player)player.visible=prevPlayerVis;
    }
  }

  function dispose(){rt.dispose()}
  return {addMirror,render,dispose};
}

// Open 1st-Floor XCYG Dormitory Wing (宿舍一楼: central corridor + 6 open 8-person dorm rooms 101–106).
// Past each balcony's toilet outer door lies a 1.55m × 1.65m wash vestibule with 2 left-side washbasins
// and a real-time character-reflecting mirror above them, followed by a privacy curtain doorway leading
// into the tiled inner toilet & shower room.
function buildDormFloor(name){
  const scene=new T.Scene(),boxes=[],solid=[],maps=[],disposables=[];
  const curtains=[];
  const mirrorSys=createMirrorSystem();
  scene.background=new T.Color(0xdce8f0);
  const hemi=new T.HemisphereLight(0xf6f9ff,0xc8bca8,1.62);
  const sunN=new T.DirectionalLight(0xfff5e4,1.65);sunN.position.set(1.5,5.0,-14);
  const sunS=new T.DirectionalLight(0xfff5e4,1.25);sunS.position.set(-1.5,5.0,14);
  const hallL=new T.PointLight(0xfffaf2,1.45,22,1.2);hallL.position.set(0,2.85,0);
  scene.add(hemi,sunN,sunS,hallL);

  const box=(x,y,z,w,h,d,color)=>boxes.push({x,y,z,w,h,d,color});
  const block=(x,z,w,d)=>solid.push([x-w/2-.20,z-d/2-.20,x+w/2+.20,z+d/2+.20]);
  const sharedGeos=new Map();
  const geoOf=(key,fn)=>{if(!sharedGeos.has(key)){const g=fn();sharedGeos.set(key,g);disposables.push(g)}return sharedGeos.get(key)};
  const addMesh=(geo,mat,pos,rot)=>{
    const m=new T.Mesh(geo,mat);
    if(pos)m.position.set(...pos);
    if(rot)m.rotation.set(...rot);
    scene.add(m);return m;
  };
  const trackMat=m=>{disposables.push(m);return m};

  // Walkable zones: central 1F corridor + 6 rooms (101-103 north, 104-106 south) + balcony + wash vestibule + inner toilet.
  const roomXs=[-4.90,0.0,4.90];
  const valid=(x,z)=>{
    if(Math.abs(x)<7.10&&Math.abs(z)<1.02)return !solid.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d);
    const dir=z<0?-1:1;
    const side=dir<0?1:-1; // +1 means right is +X (north wing), -1 means right is -X (south wing)
    const d=(z-dir*1.25)*dir;
    for(const rx of roomXs){
      const lx=(x-rx)*side;
      if(Math.abs(lx)>2.20)continue;
      const inHallDoor=Math.abs(lx)<0.42&&d>=-0.29&&d<=0.31;
      const inBedroom=Math.abs(lx)<2.08&&d>0.25&&d<6.62;
      const inBalDoor=Math.abs(lx)<0.42&&d>=6.55&&d<=7.05;
      // Balcony front landing (full width) + left sunlit balcony bay
      const inBalLanding=Math.abs(lx)<2.08&&d>6.98&&d<7.98;
      const inBalLeft=lx>-2.08&&lx<0.36&&d>6.98&&d<9.48;
      // Outer toilet doorway at d=8.15 (right side of balcony)
      const inToiletOuterDoor=lx>1.18&&lx<1.98&&d>=7.90&&d<=8.40;
      // 1.55m × 1.65m wash vestibule (d: 8.15..9.70), counter on left (lx: 0.68..1.18)
      const inWashZone=lx>1.28&&lx<2.14&&d>8.28&&d<9.60;
      // Inner curtain doorway at d=9.70 (pass-through privacy curtain)
      const inCurtainDoor=lx>1.24&&lx<1.98&&d>=9.48&&d<=9.95;
      // Inner toilet & shower room (d: 9.70..11.45)
      const inInnerToilet=lx>0.90&&lx<2.14&&d>9.85&&d<11.16;
      if(inHallDoor||inBedroom||inBalDoor||inBalLanding||inBalLeft||inToiletOuterDoor||inWashZone||inCurtainDoor||inInnerToilet){
        return !solid.some(([a,b,c,d2])=>x>a&&x<c&&z>b&&z<d2);
      }
    }
    return false;
  };

  // Shared procedural PBR textures
  const terrazzoMap=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle='#c4c6c4';c.fillRect(0,0,w,h);
    let s=1224;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<2600;i++){const g=Math.floor(136+r()*92);c.fillStyle=`rgb(${g},${g},${g-2})`;c.fillRect(r()*w,r()*h,2+r()*3,2+r()*3)}
    c.strokeStyle='rgba(120,124,122,0.34)';c.lineWidth=3;c.strokeRect(1,1,w-2,h-2);
  },[8,8]);
  const balTileMap=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle='#d8cbb5';c.fillRect(0,0,w,h);
    c.strokeStyle='#b4a58c';c.lineWidth=4;
    for(let i=0;i<=4;i++){const p=i*128;c.beginPath();c.moveTo(p,0);c.lineTo(p,h);c.moveTo(0,p);c.lineTo(w,p);c.stroke()}
  },[3,3]);
  const wcTileMap=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle='#e8eceb';c.fillRect(0,0,w,h);
    c.strokeStyle='#c2cccb';c.lineWidth=3;
    for(let i=0;i<=6;i++){const p=i*h/6;c.beginPath();c.moveTo(0,p);c.lineTo(w,p);c.stroke()}
    for(let j=0;j<=4;j++){const p=j*w/4;c.beginPath();c.moveTo(p,0);c.lineTo(p,h);c.stroke()}
  },[2,2]);
  const slatDoorMap=canvasTex(256,512,(c,w,h)=>{
    c.fillStyle='#ded3be';c.fillRect(0,0,w,h);
    c.strokeStyle='#b8aa91';c.lineWidth=18;c.strokeRect(9,9,w-18,h-18);
    for(let y=28;y<h-28;y+=12){
      c.fillStyle=y%24?'#d4c7b0':'#e2d8c5';c.fillRect(22,y,w-44,9);
      c.fillStyle='rgba(125,112,92,0.28)';c.fillRect(22,y+9,w-44,2);
    }
  });
  const curtainMap=canvasTex(256,512,(c,w,h)=>{
    // Pleated waterproof dorm bathroom privacy curtain (soft cool grey-blue fabric with folds & subtle geometric stripe)
    c.fillStyle='#b8c9d4';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x++){
      const wave=Math.sin(x/w*Math.PI*12)*0.5+0.5;
      const shade=Math.round(158+wave*50);
      c.fillStyle=`rgb(${shade-10},${shade+4},${shade+16})`;
      c.fillRect(x,0,1,h);
    }
    c.fillStyle='rgba(255,255,255,0.26)';
    for(const y of [42,460])c.fillRect(0,y,w,10);
    c.fillStyle='rgba(55,78,96,0.18)';
    for(let y=90;y<h-80;y+=54)c.fillRect(0,y,w,3);
  });
  const matTex=canvasTex(256,512,(c,w,h)=>{
    c.fillStyle='#c99f54';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=8){c.fillStyle=y%16?'#bd9247':'#d3ab61';c.fillRect(0,y,w,6)}
    c.strokeStyle='#8e6c32';c.lineWidth=6;c.strokeRect(3,3,w-6,h-6);
  });
  const plaidTex=canvasTex(256,256,(c,w,h)=>{
    c.fillStyle='#dce5ec';c.fillRect(0,0,w,h);
    c.fillStyle='#2a3e59';for(let i=0;i<w;i+=32)c.fillRect(i,0,10,h);
    c.fillStyle='rgba(42,62,89,0.55)';for(let j=0;j<h;j+=32)c.fillRect(0,j,w,10);
  },[2,3]);
  const stripeTex=canvasTex(256,256,(c,w,h)=>{
    c.fillStyle='#f0eadb';c.fillRect(0,0,w,h);
    c.fillStyle='#2b2622';for(let j=0;j<h;j+=28)c.fillRect(0,j,w,12);
  },[1,2]);
  maps.push(terrazzoMap,balTileMap,wcTileMap,slatDoorMap,curtainMap,matTex,plaidTex,stripeTex);

  const terrMat=trackMat(new T.MeshStandardMaterial({map:terrazzoMap,roughness:.58}));
  const balTileMat=trackMat(new T.MeshStandardMaterial({map:balTileMap,roughness:.44}));
  const wcWallMat=trackMat(new T.MeshStandardMaterial({map:wcTileMap,roughness:.36}));
  const slatMat=trackMat(new T.MeshStandardMaterial({map:slatDoorMap,roughness:.46,side:T.DoubleSide}));
  const curtainMat=trackMat(new T.MeshStandardMaterial({map:curtainMap,roughness:.84,side:T.DoubleSide}));
  const matMeshMat=trackMat(new T.MeshStandardMaterial({map:matTex,roughness:.65}));
  const plaidMat=trackMat(new T.MeshStandardMaterial({map:plaidTex,roughness:.86}));
  const stripeMat=trackMat(new T.MeshStandardMaterial({map:stripeTex,roughness:.88}));
  const frostMat=trackMat(new T.MeshStandardMaterial({color:0xf2f7fb,emissive:0xdbe9f4,emissiveIntensity:.82,roughness:.32}));
  const ceramicMat=trackMat(new T.MeshStandardMaterial({color:0xf7f8f6,roughness:.24,metalness:.05}));
  const counterMat=trackMat(new T.MeshStandardMaterial({color:0xe5e3dc,roughness:.38}));
  const chromeMat=trackMat(new T.MeshStandardMaterial({color:0xe2e7eb,metalness:.32,roughness:.24}));
  const trashMat=trackMat(new T.MeshStandardMaterial({color:0x222326,roughness:.4}));
  const plantMat=trackMat(new T.MeshStandardMaterial({color:0x2d6b34,roughness:.78}));
  const basinMats=[
    trackMat(new T.MeshStandardMaterial({color:0x2a7cd8,roughness:.28})),
    trackMat(new T.MeshStandardMaterial({color:0x2c8a72,roughness:.28})),
    trackMat(new T.MeshStandardMaterial({color:0x3386e6,roughness:.28})),
  ];

  // Pleated curtain panel geometry (with soft sine-wave folds along X)
  const makeCurtainPanelGeo=(w,h)=>{
    const g=new T.PlaneGeometry(w,h,10,4);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const px=p.getX(i),py=p.getY(i);
      const t=(px/w+0.5)*Math.PI*6;
      const hang=1-(py/h+0.5)*0.35;
      p.setZ(i,Math.sin(t)*0.028*hang);
    }
    g.computeVertexNormals();
    return g;
  };

  function roomPlaque(x,y,z,text,rotY){
    const tex=canvasTex(256,128,(c,w,h)=>{
      c.fillStyle='#1f5082';c.fillRect(0,0,w,h);
      c.strokeStyle='#dce8f4';c.lineWidth=6;c.strokeRect(6,6,w-12,h-12);
      c.fillStyle='#fff';c.font='700 62px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(text,w/2,h/2+2);
    });
    maps.push(tex);
    addMesh(geoOf('plaque',()=>new T.PlaneGeometry(.46,.22)),trackMat(new T.MeshBasicMaterial({map:tex})),[x,y,z],[0,rotY,0]);
  }

  // Whole 1F terrazzo floor + ceiling + end corridor walls with exit signs
  addMesh(geoOf('fl1f',()=>new T.PlaneGeometry(15.2,16.4).rotateX(-Math.PI/2)),terrMat,[0,0,0]);
  box(0,3.25,0,15.6,0.14,25.8,0xf4f3ef);
  const wallCol=0xf3f2ee, balWall=0xebeae4, darkAl=0x282d32;
  for(const sx of [-1,1]){
    box(sx*7.44,1.62,0,0.18,3.25,2.7,wallCol);
    box(sx*7.32,1.16,0,0.06,2.32,1.45,0x787e84);
    roomPlaque(sx*7.30,2.56,0,'一楼出口',sx>0?-Math.PI/2:Math.PI/2);
  }
  for(const hx of [-5.2,-2.6,0,2.6,5.2]){
    box(hx,3.16,0,1.2,0.05,0.16,0xdce0e2);
    box(hx,3.13,0,1.14,0.03,0.09,0xfffff5);
  }

  // Build 6 complete 8-person dorm rooms along both sides of the 1F corridor:
  // North wing (dir = -1, z < 0): 101, 102, 103
  // South wing (dir = +1, z > 0): 104, 105, 106
  const frameCol=0xa4a9ad, woodCol=0xc69f62;
  const quiltColors=[0x2c3448,0x8bbcd2,0x2c56b8,0x5a7096,0x9ac6d4,0x3858a8,0x485870,0x7da4c4];
  let qIdx=0;
  for(const [wingIdx,dir] of [-1,1].entries()){
    const side=dir<0?1:-1; // Ensures entering any room puts the toilet on the right, and inside the toilet the washbasins are on the LEFT!
    // Outer side walls extending through bedroom + balcony + toilet suite (d: 0..11.55)
    for(const sx of [-7.35,-2.45,2.45,7.35]){
      box(sx,1.62,dir*7.05,0.20,3.25,11.65,wallCol);
    }
    for(const [ri,rx] of roomXs.entries()){
      const roomNum=(wingIdx===0?101:104)+ri;
      const zDoor=dir*1.25;
      const zPart=dir*8.05; // d = 6.80
      const ptX=lx=>rx+lx*side;
      const ptZ=d=>zDoor+dir*d;

      // Corridor-side bedroom wall with open steel-grey door leaf folded inside
      for(const s of [-1,1])box(ptX(s*1.46),1.62,zDoor,1.86,3.25,0.16,wallCol);
      box(rx,2.74,zDoor,1.08,0.96,0.16,wallCol);
      for(const s of [-1,1])box(ptX(s*0.54),1.14,zDoor,0.06,2.28,0.20,darkAl);
      box(rx,2.26,zDoor,1.14,0.06,0.20,darkAl);
      box(ptX(0.50),1.12,ptZ(0.56),0.05,2.22,0.98,0x787e84);
      roomPlaque(rx,2.50,zDoor-dir*0.10,`${roomNum} 室`,dir<0?0:Math.PI);

      // Room ceiling lights (bedroom + balcony + wash vestibule + inner toilet)
      for(const [lx,d,len] of [[0,2.1,1.22],[0,4.8,1.22],[-0.5,7.9,1.05],[1.55,8.95,0.82],[1.52,10.55,0.72]]){
        box(ptX(lx),3.16,ptZ(d),0.16,0.05,len,0xdce0e2);
        box(ptX(lx),3.13,ptZ(d),0.09,0.03,len-0.06,0xfffff5);
      }

      // Balcony + toilet suite tiled floor (covers d: 6.80..11.55)
      addMesh(geoOf('balFl',()=>new T.PlaneGeometry(4.74,4.80).rotateX(-Math.PI/2)),balTileMat,[rx,0.005,ptZ(9.18)]);

      // Partition wall between bedroom and balcony (d = 6.80) with dark charcoal aluminum doorway
      for(const s of [-1,1])box(ptX(s*1.46),1.62,zPart,1.86,3.25,0.16,wallCol);
      box(rx,2.74,zPart,1.08,0.96,0.16,wallCol);
      for(const s of [-1,1])box(ptX(s*0.54),1.14,zPart,0.07,2.28,0.20,darkAl);
      box(rx,2.26,zPart,1.14,0.07,0.20,darkAl);
      box(rx,0.018,zPart,1.08,0.036,0.20,darkAl);
      box(ptX(0.76),1.32,zPart-dir*0.09,0.09,0.09,0.02,0xfafaf8);

      // LEFT BALCONY BAY (lx: -2.35..+0.62, d: 6.80..9.75): sunlit frosted glass window + railing + towels + basins
      const zBalWin=ptZ(9.75);
      box(ptX(-0.87),0.48,zBalWin,2.98,0.96,0.18,balWall);
      addMesh(geoOf('frostLeft',()=>new T.PlaneGeometry(2.86,2.22)),frostMat,[ptX(-0.87),2.06,zBalWin-dir*0.06],[0,dir<0?0:Math.PI,0]);
      for(const x of [-2.28,-1.32,-0.36,0.56])box(ptX(x),2.06,zBalWin-dir*0.10,0.055,2.22,0.06,darkAl);
      for(const y of [0.97,1.95,3.12])box(ptX(-0.87),y,zBalWin-dir*0.10,2.88,0.055,0.06,darkAl);
      addMesh(geoOf('railBarL',()=>new T.CylinderGeometry(0.018,0.018,2.80,10).rotateZ(Math.PI/2)),chromeMat,[ptX(-0.87),1.42,zBalWin-dir*0.22]);
      for(let i=-5;i<=5;i++)addMesh(geoOf('railPost',()=>new T.CylinderGeometry(0.008,0.008,0.46,6)),chromeMat,[ptX(-0.87+i*0.25),1.19,zBalWin-dir*0.22]);
      // Hanging towels on railing + 3 plastic washbasins on balcony floor
      box(ptX(-1.35),1.22,zBalWin-dir*0.26,0.24,0.42,0.025,0x2f353d);
      box(ptX(-0.85),1.24,zBalWin-dir*0.26,0.28,0.36,0.025,0xe7e4da);
      box(ptX(-0.32),1.24,zBalWin-dir*0.26,0.26,0.38,0.025,0x8ec1da);
      for(const [bi,bx] of [[-1.42],[-0.87],[-0.32]].entries()){
        addMesh(geoOf('basin',()=>new T.CylinderGeometry(0.21,0.16,0.15,16)),basinMats[bi],[ptX(bx),0.08,zBalWin-dir*0.44]);
      }
      block(ptX(-0.87),zBalWin-dir*0.36,1.58,0.40);

      // =========================================================================
      // RIGHT BALCONY → WALK-IN TOILET SUITE (lx: +0.62..+2.35, clear width 1.67m)
      //   1) Outer Toilet Door at d = 8.15 (open beige horizontal-slat door)
      //   2) Wash Vestibule (洗手区): d = 8.15..9.70 (1.55m long × 1.67m wide)
      //      - LEFT wall (lx = +0.68): TWO washbasins + REAL-TIME REFLECTIVE MIRROR!
      //   3) Inner Toilet Doorway at d = 9.70 WITH HANGING PRIVACY CURTAIN (遮挡帘子)
      //   4) Inner Toilet (里面才是厕所): d = 9.70..11.45 (squat pan, flush tank, shower, window)
      // =========================================================================

      // Partition wall separating left balcony from toilet suite (lx = +0.62, d: 8.15..11.50)
      box(ptX(0.62),1.62,ptZ(9.82),0.12,3.25,3.42,wallCol);
      // Glazed bathroom wall tile panels inside wash vestibule & inner toilet
      addMesh(geoOf('wcSideTile',()=>new T.PlaneGeometry(3.26,2.25)),wcWallMat,[ptX(0.685),1.13,ptZ(9.80)],[0,side>0?Math.PI/2:-Math.PI/2,0]);
      addMesh(geoOf('wcSideTile',()=>new T.PlaneGeometry(3.26,2.25)),wcWallMat,[ptX(2.34),1.13,ptZ(9.80)],[0,side>0?-Math.PI/2:Math.PI/2,0]);
      addMesh(geoOf('wcBackTile',()=>new T.PlaneGeometry(1.66,2.25)),wcWallMat,[ptX(1.51),1.13,ptZ(11.38)],[0,dir<0?0:Math.PI,0]);

      // Outer toilet entrance wall at d = 8.15 (door opening lx: 1.14..2.02, width 0.88m)
      const zOuterDoor=ptZ(8.15);
      box(ptX(0.88),1.62,zOuterDoor,0.52,3.25,0.12,wallCol);
      box(ptX(2.19),1.62,zOuterDoor,0.32,3.25,0.12,wallCol);
      box(ptX(1.58),2.72,zOuterDoor,0.92,1.06,0.12,wallCol);
      // Door jambs + header + open beige horizontal-slat toilet door folded neatly on the right side
      for(const jx of [1.14,2.02])box(ptX(jx),1.10,zOuterDoor,0.05,2.20,0.15,darkAl);
      box(ptX(1.58),2.20,zOuterDoor,0.94,0.05,0.15,darkAl);
      box(ptX(1.58),2.44,zOuterDoor,0.82,0.36,0.08,0xdde7ee); // transom light
      // Swung-open beige horizontal-slat door leaf inside right edge
      addMesh(geoOf('openSlatDoor',()=>new T.BoxGeometry(0.045,2.10,0.78)),slatMat,[ptX(2.04),1.06,ptZ(8.56)]);
      box(ptX(2.00),1.02,ptZ(8.86),0.04,0.03,0.12,darkAl);

      // WASH VESTIBULE (d: 8.15..9.70 = 1.55m long, lx: 0.68..2.35 = 1.67m wide)
      // LEFT SIDE (lx = 0.68..1.18): Vanity counter + TWO washbasins (d = 8.58 and d = 9.26)
      const cX=ptX(0.93), cZ=ptZ(8.92);
      // Main stone vanity slab with twin basin cutouts simulated via crisp raised ceramic bowls
      addMesh(geoOf('vanityTop',()=>new T.BoxGeometry(0.48,0.07,1.40)),counterMat,[cX,0.80,cZ]);
      addMesh(geoOf('vanityApron',()=>new T.BoxGeometry(0.44,0.14,1.38)),counterMat,[ptX(0.91),0.70,cZ]);
      addMesh(geoOf('vanityBack',()=>new T.BoxGeometry(0.03,0.14,1.40)),counterMat,[ptX(0.70),0.90,cZ]);
      // Support legs / under-counter shelf
      addMesh(geoOf('vanityShelf',()=>new T.BoxGeometry(0.38,0.03,1.34)),counterMat,[ptX(0.89),0.26,cZ]);
      for(const dz of [-0.64,0,0.64]){
        addMesh(geoOf('vanityLeg',()=>new T.BoxGeometry(0.035,0.74,0.035)),chromeMat,[ptX(1.12),0.37,cZ+dz]);
      }
      // Two washbasins on the left counter
      for(const bd of [8.58,9.26]){
        const bz=ptZ(bd);
        // White ceramic basin rim + recessed interior basin
        addMesh(geoOf('washRim',()=>new T.BoxGeometry(0.40,0.06,0.52)),ceramicMat,[ptX(0.95),0.85,bz]);
        box(ptX(0.96),0.872,bz,0.31,0.02,0.42,0xc8d2d6); // recessed bowl shade
        addMesh(geoOf('drainHole',()=>new T.CylinderGeometry(0.025,0.025,0.02,10)),chromeMat,[ptX(0.96),0.88,bz]);
        // Chrome goose-neck faucet
        addMesh(geoOf('tapStem',()=>new T.CylinderGeometry(0.014,0.017,0.19,8)),chromeMat,[ptX(0.75),0.94,bz]);
        addMesh(geoOf('tapSpout',()=>new T.BoxGeometry(0.12,0.022,0.024)),chromeMat,[ptX(0.81),1.03,bz]);
        // Under-sink drain trap pipe
        addMesh(geoOf('drainPipe',()=>new T.CylinderGeometry(0.022,0.022,0.56,8)),chromeMat,[ptX(0.92),0.44,bz]);
      }
      // Toiletries between basins (toothbrushes / soap dispenser)
      box(ptX(0.77),0.90,ptZ(8.92),0.06,0.13,0.06,0x78b2d4);
      box(ptX(0.77),0.89,ptZ(8.82),0.05,0.10,0.05,0xf7f5ef);
      // Small trash bin tucked under front of counter
      addMesh(geoOf('trash',()=>new T.CylinderGeometry(0.11,0.095,0.26,14)),trashMat,[ptX(0.96),0.13,ptZ(8.34)]);

      // REAL-TIME CHARACTER-REFLECTING MIRROR mounted on the LEFT wall above the two washbasins!
      const mirrorX=ptX(0.706), mirrorY=1.54, mirrorZ=ptZ(8.92);
      const mirrorW=1.32, mirrorH=0.96;
      // Dark aluminum mirror frame backing + 4 frame borders
      box(ptX(0.695),mirrorY,mirrorZ,0.02,mirrorH+0.06,mirrorW+0.06,0x343a40);
      // Warm vanity light bar above mirror
      box(ptX(0.73),mirrorY+mirrorH/2+0.08,mirrorZ,0.07,0.04,1.10,0xdce0e2);
      box(ptX(0.75),mirrorY+mirrorH/2+0.06,mirrorZ,0.05,0.025,1.04,0xfffdf0);
      // Planar mirror mesh (normal points +side into the wash vestibule, facing the standing player!)
      mirrorSys.addMirror(scene,[mirrorX,mirrorY,mirrorZ],new T.Vector3(side,0,0),mirrorW,mirrorH,disposables);

      // Towel hook on the right wall of the wash vestibule
      box(ptX(2.31),1.48,ptZ(9.18),0.03,0.05,0.48,0xadb5bd);
      box(ptX(2.28),1.26,ptZ(9.18),0.03,0.42,0.24,0x9ac6dc);

      // INNER TOILET DOORWAY at d = 9.70 WITH HANGING PRIVACY CURTAIN (遮挡帘子)
      const zInnerDoor=ptZ(9.70);
      box(ptX(0.88),1.62,zInnerDoor,0.52,3.25,0.12,wallCol);
      box(ptX(2.19),1.62,zInnerDoor,0.32,3.25,0.12,wallCol);
      box(ptX(1.58),2.72,zInnerDoor,0.92,1.06,0.12,wallCol);
      for(const jx of [1.13,2.03])box(ptX(jx),1.10,zInnerDoor,0.045,2.20,0.14,0x6a7278);
      box(ptX(1.58),2.20,zInnerDoor,0.94,0.045,0.14,0x6a7278);
      // Curtain rod + chrome rings + two overlapping pleated fabric panels (walk-through, parted smoothly on approach!)
      addMesh(geoOf('curtRod',()=>new T.CylinderGeometry(0.014,0.014,0.90,10).rotateZ(Math.PI/2)),chromeMat,[ptX(1.58),2.13,zInnerDoor]);
      const pGeo=geoOf('curtPanel',()=>makeCurtainPanelGeo(0.47,1.90));
      const leftPanel=addMesh(pGeo,curtainMat,[ptX(1.36),1.16,zInnerDoor]);
      const rightPanel=addMesh(pGeo,curtainMat,[ptX(1.80),1.16,zInnerDoor]);
      for(let r=0;r<7;r++){
        addMesh(geoOf('curtRing',()=>new T.TorusGeometry(0.022,0.005,6,12)),chromeMat,[ptX(1.18+r*0.13),2.13,zInnerDoor],[0,Math.PI/2,0]);
      }
      curtains.push({
        cx:ptX(1.58),cz:zInnerDoor,side,
        leftBase:ptX(1.36),rightBase:ptX(1.80),
        leftPanel,rightPanel,open:0,
      });

      // INNER TOILET & SHOWER ROOM (d: 9.70..11.45 = 1.75m long, lx: 0.68..2.35 = 1.67m wide)
      const zWcBack=ptZ(11.45);
      // Rear outer wall + frosted high ventilation window
      box(ptX(1.51),0.95,zWcBack,1.82,1.90,0.16,balWall);
      box(ptX(1.51),2.95,zWcBack,1.82,0.62,0.16,balWall);
      box(ptX(0.84),2.27,zWcBack,0.48,0.78,0.16,balWall);
      box(ptX(2.19),2.27,zWcBack,0.48,0.78,0.16,balWall);
      addMesh(geoOf('wcWin',()=>new T.PlaneGeometry(0.86,0.74)),frostMat,[ptX(1.51),2.27,zWcBack-dir*0.06],[0,dir<0?0:Math.PI,0]);
      box(ptX(1.51),1.90,zWcBack-dir*0.09,0.92,0.045,0.06,darkAl);
      box(ptX(1.51),2.64,zWcBack-dir*0.09,0.92,0.045,0.06,darkAl);
      for(const wx of [1.08,1.51,1.94])box(ptX(wx),2.27,zWcBack-dir*0.09,0.045,0.76,0.06,darkAl);

      // Raised tiled step + white ceramic squat toilet + chrome flush pipe & tank
      box(ptX(1.52),0.035,ptZ(10.82),1.58,0.07,1.16,0xd5cbc0);
      addMesh(geoOf('squatPan',()=>new T.BoxGeometry(0.56,0.04,0.64)),ceramicMat,[ptX(1.52),0.085,ptZ(10.78)]);
      box(ptX(1.52),0.106,ptZ(10.78),0.22,0.012,0.44,0x809498); // squat trench
      for(const fx of [-0.19,0.19])box(ptX(1.52+fx),0.11,ptZ(10.78),0.11,0.015,0.34,0xe0e4e2); // footrests
      // Flush cistern & pipe on rear wall
      addMesh(geoOf('cistern',()=>new T.BoxGeometry(0.42,0.36,0.18)),ceramicMat,[ptX(1.52),1.28,ptZ(11.28)]);
      addMesh(geoOf('flushPipe',()=>new T.CylinderGeometry(0.018,0.018,1.12,8)),chromeMat,[ptX(1.52),0.64,ptZ(11.24)]);
      // Toilet paper box + trash bin
      box(ptX(2.28),0.78,ptZ(10.68),0.10,0.16,0.16,0xf2f4f5);
      addMesh(geoOf('trash',()=>new T.CylinderGeometry(0.11,0.095,0.26,14)),trashMat,[ptX(2.14),0.20,ptZ(11.16)]);
      // Shower fixture on left tiled wall of inner toilet + floor drain
      addMesh(geoOf('shMixer',()=>new T.BoxGeometry(0.07,0.07,0.20)),chromeMat,[ptX(0.73),1.05,ptZ(10.18)]);
      addMesh(geoOf('shPipe',()=>new T.CylinderGeometry(0.011,0.011,1.02,8)),chromeMat,[ptX(0.73),1.56,ptZ(10.18)]);
      addMesh(geoOf('shHead',()=>new T.CylinderGeometry(0.08,0.03,0.06,12)),chromeMat,[ptX(0.84),2.05,ptZ(10.18)],[0,0,side>0?-0.45:0.45]);
      box(ptX(1.00),0.01,ptZ(10.18),0.12,0.01,0.12,0x8d99a2); // stainless floor drain

      // BEDROOM: Light-grey 3-tier metal locker cabinets near entrance
      for(const s of [-1,1]){
        const lx=ptX(s*1.90), lz=ptZ(0.74);
        box(lx,1.00,lz,0.84,2.00,0.52,0xa8adb0);
        for(const col of [-0.20,0.20])for(const row of [0.36,1.00,1.64]){
          box(lx+col,row,lz+dir*0.265,0.36,0.58,0.012,0xb5babe);
          box(lx+col+0.10,row+0.05,lz+dir*0.275,0.025,0.08,0.014,0x4c5258);
        }
        block(lx,lz,0.86,0.56);
      }

      // BEDROOM: 4 Grey Tubular Steel Double-Decker Bunk Beds (8 beds per room)
      for(const s of [-1,1]){
        const bx=ptX(s*1.79);
        for(const d of [2.36,4.58]){
          const bz=ptZ(d), bw=1.02, bd=2.04;
          for(const dx of [-bw/2,bw/2])for(const dz of [-bd/2,bd/2])box(bx+dx,1.04,bz+dz,0.045,2.08,0.045,frameCol);
          for(const dz of [-bd/2,bd/2]){
            for(const y of [0.46,0.82,1.62,2.04])box(bx,y,bz+dz,bw,0.04,0.04,frameCol);
          }
          for(const [tier,y] of [[0,0.44],[1,1.60]]){
            box(bx,y,bz,bw,0.07,bd,frameCol);
            box(bx,y+0.045,bz,bw-0.06,0.03,bd-0.08,woodCol);
            if(tier===1){
              box(bx-s*side*bw/2,y+0.32,bz,0.032,0.036,bd-0.36,frameCol);
              for(const rz of [-0.62,0,0.62])box(bx-s*side*bw/2,y+0.16,bz+rz,0.028,0.30,0.028,frameCol);
            }
            if(tier===0 && qIdx%3===0){
              addMesh(geoOf('bmat',()=>new T.PlaneGeometry(bw-0.10,bd-0.14).rotateX(-Math.PI/2)),matMeshMat,[bx,y+0.065,bz]);
            }else if(tier===0 && s===-1 && d>3){
              addMesh(geoOf('bplaid',()=>new T.PlaneGeometry(bw-0.10,bd-0.14).rotateX(-Math.PI/2)),plaidMat,[bx,y+0.065,bz]);
            }else{
              box(bx,y+0.085,bz,bw-0.10,0.06,bd-0.12,quiltColors[qIdx%quiltColors.length]);
            }
            if(tier===0 && s===-1 && d>3){
              addMesh(geoOf('bstripe',()=>new T.BoxGeometry(0.72,0.24,0.58)),stripeMat,[bx,y+0.19,bz+dir*0.25]);
            }else{
              box(bx,y+0.16,bz+dir*(tier?-0.36:0.32),0.72,0.18,0.56,quiltColors[(qIdx+2)%quiltColors.length]);
            }
            box(bx,y+0.12,bz+dir*(tier?0.72:-0.72),0.58,0.10,0.34,qIdx%2?0x9ec4d4:0xece9df);
            qIdx++;
          }
          // Wide-step ladder on aisle side
          const lx=bx-s*side*(bw/2+0.035), lz=bz+dir*(d<3?0.52:-0.52);
          for(const dz of [-0.19,0.19])box(lx,1.02,lz+dz,0.032,1.98,0.032,frameCol);
          for(let st=0;st<5;st++)box(lx,0.36+st*0.33,lz,0.075,0.022,0.38,0xdce0e2);
          block(bx,bz,bw+0.12,bd+0.06);
        }
      }

      // Potted green plant + white floor mat + blue rolling suitcase
      addMesh(geoOf('pot',()=>new T.CylinderGeometry(0.11,0.08,0.18,10)),trashMat,[ptX(-1.96),0.09,ptZ(6.32)]);
      addMesh(geoOf('leaf',()=>new T.DodecahedronGeometry(0.22,1)),plantMat,[ptX(-1.96),0.28,ptZ(6.32)]);
      box(ptX(-1.58),0.006,ptZ(6.32),0.44,0.012,0.62,0xf2f2ef);
      box(ptX(1.18),0.34,ptZ(6.02),0.30,0.62,0.44,0x2762a8);
      box(ptX(1.18),0.72,ptZ(6.02),0.04,0.18,0.16,0x2a2f36);
      block(ptX(1.18),ptZ(6.02),0.38,0.50);
    }
  }

  const geom=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:0.76});
  const mesh=new T.InstancedMesh(geom,mat,boxes.length),matrix=new T.Matrix4();
  boxes.forEach(({x,y,z,w,h,d,color},i)=>{mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(color))});
  mesh.frustumCulled=false;
  scene.add(mesh);disposables.push(geom,mat);

  function beforeRender(renderer,cam,player,at){
    // Smoothly part the nearest bathroom privacy curtain only while the player steps right through it.
    if(at){
      for(const c of curtains){
        const near=Math.hypot(at.x-c.cx,at.z-c.cz)<0.42;
        const target=near?1:0;
        c.open+=(target-c.open)*0.25;
        const shift=c.open*0.26*c.side;
        c.leftPanel.position.x=c.leftBase-shift;
        c.rightPanel.position.x=c.rightBase+shift;
        c.leftPanel.scale.x=1-c.open*0.40;
        c.rightPanel.scale.x=1-c.open*0.40;
      }
    }
    mirrorSys.render(renderer,scene,cam,player);
  }

  function dispose(){
    mirrorSys.dispose();
    for(const d of disposables)d.dispose();
    for(const m of maps)m.dispose();
  }
  return {scene,name:name+' · 一楼（101–106 室）',valid,beforeRender,dispose,spawn:[0,0,-0.35]};
}

// ============================================================================
// 3-Floor Open Campus Canteen (三层食堂)
// Sized directly to the campus aerial footprint (~38m × 36m per floor),
// featuring 3 walkable floors connected by twin wide half-turn staircases,
// standard serving windows on all 3 floors, classic Chinese school canteen
// integrated 6-seat blue fiberglass-chair dining sets neatly filling the hall,
// and prominent overhead hanging signs: 「女生区」 (left) & 「男生区」 (right).
// ============================================================================
function buildCanteen(name,poly,onUpdate){
  // Derive width × depth from the real top-down footprint when provided (clamped to realistic bounds).
  let W=38.0, D=36.0;
  if(Array.isArray(poly)&&poly.length>=4){
    const e0=Math.hypot(poly[1][0]-poly[0][0],poly[1][1]-poly[0][1]);
    const e1=Math.hypot(poly[2][0]-poly[1][0],poly[2][1]-poly[1][1]);
    const a=Math.max(e0,e1), b=Math.min(e0,e1);
    W=Math.max(36,Math.min(42,Math.round(a)));
    D=Math.max(34,Math.min(40,Math.round(b)));
  }
  const hw=W/2, hd=D/2;
  const FLOOR_H=4.20;
  const FLOORS=3;
  const cleanName=name.replace(/\s*·\s*/g,'');

  const scene=new T.Scene(),boxes=[],maps=[],disposables=[];
  const floorSolids=[[],[],[]];
  let disposed=false;
  scene.background=new T.Color(0xdce8f2);

  const hemi=new T.HemisphereLight(0xfafcff,0xc9c2b6,1.65);
  const sunA=new T.DirectionalLight(0xfff5e6,1.35);sunA.position.set(16,24,22);
  const sunB=new T.DirectionalLight(0xeef5ff,0.85);sunB.position.set(-18,16,-14);
  scene.add(hemi,sunA,sunB);

  // Procedural Canvas dish illustrations for canteen lightboxes (open-source safe, zero external photos)
  const foodMeta={
    zhupai:['香酥猪排饭','#d97b38','#f6c270','rice'],
    jipai:['脆皮鸡排饭','#d48a2c','#f7d27c','rice'],
    lurou:['秘制卤肉饭','#9c4b24','#e0a862','rice'],
    kuaican:['两荤一素快餐','#b85234','#68a357','tray'],
    xiaochao:['现炒盖浇饭','#c24a2e','#72ad54','rice'],
    chaofan:['金黄蛋炒饭','#dca132','#f5df7a','bowl'],
    chaomian:['铁板炒面','#c4692c','#e6b25c','bowl'],
    reganmian:['芝麻热干面','#b56b30','#dfa85e','bowl'],
    huimian:['羊肉烩面','#c78a42','#f2e6cf','soup'],
    mixian:['砂锅酸辣米线','#c4432a','#f0cf9e','soup'],
    malatang:['老式麻辣烫','#b83622','#e6924a','soup'],
    hulatang:['胡辣汤','#8c421c','#d48e46','soup'],
    shuijiao:['手工水饺','#d69a4a','#f6eedb','plate'],
    shuijianbao:['香酥水煎包','#c87c2e','#f2d8a6','plate'],
    diaozhabing:['香脆掉渣饼','#c46e26','#ebd08e','flat'],
    jidanbing:['鸡蛋灌饼','#d49232','#f5db82','flat'],
  };
  const foodCache=new Map();
  function makeProceduralFood(key){
    const [label,main,accent,kind]=foodMeta[key]||['校园餐食','#c87634','#f0c878','bowl'];
    const c=document.createElement('canvas');c.width=320;c.height=220;
    const g=c.getContext('2d');
    const bg=g.createLinearGradient(0,0,320,220);
    bg.addColorStop(0,'#fff3dc');bg.addColorStop(1,'#ecd2a6');
    g.fillStyle=bg;g.fillRect(0,0,320,220);
    // Warm table cloth stripes
    g.fillStyle='rgba(180,120,60,0.10)';
    for(let x=-40;x<360;x+=28){g.fillRect(x,0,12,220)}
    // Dish vessel (plate / bowl / tray)
    g.save();
    g.shadowColor='rgba(60,30,10,0.22)';g.shadowBlur=16;g.shadowOffsetY=6;
    if(kind==='tray'){
      g.fillStyle='#f8f6f0';g.fillRect(46,34,228,136);
      g.shadowColor='transparent';
      g.strokeStyle='#cbbba0';g.lineWidth=4;g.strokeRect(46,34,228,136);
      g.fillStyle='#fffdf8';g.fillRect(58,46,98,112);
      g.fillStyle=main;g.fillRect(166,46,96,52);
      g.fillStyle=accent;g.fillRect(166,106,96,52);
    }else{
      g.fillStyle='#ffffff';
      g.beginPath();g.ellipse(160,106,96,68,0,0,Math.PI*2);g.fill();
      g.shadowColor='transparent';
      g.strokeStyle='#d6c5a8';g.lineWidth=4;g.stroke();
      g.fillStyle=main;
      g.beginPath();g.ellipse(160,104,76,52,0,0,Math.PI*2);g.fill();
      g.fillStyle=accent;
      if(kind==='flat'){
        g.beginPath();g.ellipse(160,104,64,42,0.15,0,Math.PI*2);g.fill();
        g.strokeStyle=main;g.lineWidth=3;
        for(let k=-30;k<=30;k+=20){g.beginPath();g.moveTo(110,104+k*0.6);g.lineTo(210,104+k*0.6);g.stroke()}
      }else if(kind==='plate'){
        for(let p=0;p<6;p++){
          const ang=p*Math.PI/3;
          g.beginPath();g.ellipse(160+Math.cos(ang)*32,104+Math.sin(ang)*22,20,12,ang,0,Math.PI*2);g.fill();
        }
      }else{
        g.beginPath();g.ellipse(142,102,42,30,-0.2,0,Math.PI*2);g.fill();
        g.fillStyle='#5c9a46';
        for(const [gx,gy] of [[192,88],[204,104],[182,118],[156,82]]){
          g.beginPath();g.arc(gx,gy,8,0,Math.PI*2);g.fill();
        }
      }
    }
    g.restore();
    // Subtle steam wisps
    g.strokeStyle='rgba(255,255,255,0.68)';g.lineWidth=3;g.lineCap='round';
    for(const sx of [132,160,188]){
      g.beginPath();g.moveTo(sx,56);g.quadraticCurveTo(sx-8,40,sx+4,26);g.stroke();
    }
    // Clean dish name ribbon at bottom
    g.fillStyle='rgba(58,28,12,0.78)';g.fillRect(0,174,320,46);
    g.fillStyle='#fff6df';g.font='700 24px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(label,160,198);
    return c;
  }
  function loadFoodImg(key,cb){
    if(!foodCache.has(key))foodCache.set(key,makeProceduralFood(key));
    cb(foodCache.get(key));
  }

  const box=(x,y,z,w,h,d,color)=>boxes.push({x,y,z,w,h,d,color});
  const blockFloor=(f,x,z,w,d)=>floorSolids[f].push([x-w/2-.22,z-d/2-.22,x+w/2+.22,z+d/2+.22]);
  const sharedGeos=new Map();
  const geoOf=(key,fn)=>{if(!sharedGeos.has(key)){const g=fn();sharedGeos.set(key,g);disposables.push(g)}return sharedGeos.get(key)};
  const trackMat=m=>{disposables.push(m);return m};
  const addMesh=(geo,mat,pos,rot)=>{
    const m=new T.Mesh(geo,mat);
    if(pos)m.position.set(...pos);
    if(rot)m.rotation.set(...rot);
    scene.add(m);return m;
  };

  // Floor tile texture matching Style C real canteen photo: glossy light-grey large square ceramic tiles with fine subtle seams
  const tileTex=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle='#dce0e3';c.fillRect(0,0,w,h);
    let s=771;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    // Subtle cloudy polished stone/ceramic variation per 256×256 tile
    for(let ty=0;ty<2;ty++)for(let tx=0;tx<2;tx++){
      const tone=219+Math.floor(r()*7);
      c.fillStyle=`rgb(${tone},${tone+2},${tone+4})`;
      c.fillRect(tx*256+2,ty*256+2,252,252);
      for(let i=0;i<220;i++){
        const g=tone-12+Math.floor(r()*22);
        c.fillStyle=`rgba(${g},${g+1},${g+3},0.22)`;
        c.fillRect(tx*256+r()*256,ty*256+r()*256,4+r()*12,3+r()*10);
      }
    }
    // Clean delicate light-grey grout lines (large 800mm square grid)
    c.strokeStyle='rgba(155,162,168,0.42)';c.lineWidth=2;
    for(const p of [0,256,512]){
      c.beginPath();c.moveTo(p,0);c.lineTo(p,h);c.moveTo(0,p);c.lineTo(w,p);c.stroke();
    }
  },[Math.round(W/1.6),Math.round(D/1.6)]);
  // Brushed stainless steel texture for Style C canteen tabletops
  const steelTopTex=canvasTex(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#cfd5da');g.addColorStop(0.5,'#e3e8ec');g.addColorStop(1,'#c6cdd3');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    let s=902;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    for(let y=0;y<h;y+=2){
      const a=0.04+r()*0.07;
      c.fillStyle=r()>0.5?`rgba(255,255,255,${a})`:`rgba(90,100,112,${a})`;
      c.fillRect(0,y,w,1);
    }
  });
  maps.push(tileTex,steelTopTex);

  const floorMat=trackMat(new T.MeshStandardMaterial({map:tileTex,roughness:0.24,metalness:0.06}));
  const glassMat=trackMat(new T.MeshStandardMaterial({color:0xdaf0fb,emissive:0xc8e4f5,emissiveIntensity:0.55,roughness:0.18,transparent:true,opacity:0.52}));
  const stallGlassMat=trackMat(new T.MeshStandardMaterial({color:0xe8f5fb,emissive:0xd4ebf5,emissiveIntensity:0.14,roughness:0.08,metalness:0.12,transparent:true,opacity:0.28,side:T.DoubleSide}));
  const steelMat=trackMat(new T.MeshStandardMaterial({color:0xd8dfe4,metalness:0.32,roughness:0.24}));

  // Helper for crisp painted signs (double-sided when overhead hanging)
  function makeSign(x,y,z,w,h,paintFn,rotY=0,doubleSided=false){
    const cw=1024,ch=Math.max(192,Math.round(1024*h/w));
    const tex=canvasTex(cw,ch,paintFn);
    tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
    maps.push(tex);
    const mat=trackMat(new T.MeshBasicMaterial({map:tex}));
    const front=addMesh(new T.PlaneGeometry(w,h),mat,[x,y,z+(doubleSided?0.032:0)],[0,rotY,0]);
    disposables.push(front.geometry);
    if(doubleSided){
      const back=addMesh(new T.PlaneGeometry(w,h),mat,[x,y,z-0.032],[0,rotY+Math.PI,0]);
      disposables.push(back.geometry);
    }
  }

  // Twin half-turn staircase geometry (left & right front corners)
  // Connects 1F (y=0) <-> 2F (y=4.2) <-> 3F (y=8.4)
  const stairXOuter=hw-0.45;
  const stairXMid=hw-2.15;
  const stairXInner=hw-3.85;
  const stairZEntry=hd-7.6; // ~10.4
  const stairZLand=hd-2.2;  // ~15.8
  const stairZBack=hd-0.45; // ~17.55
  const stairRun=stairZLand-stairZEntry; // 5.4m

  function stairInfo(x,z,curY){
    const ax=Math.abs(x);
    if(ax<stairXInner-0.16||ax>stairXOuter+0.16||z<stairZEntry-0.16||z>stairZBack+0.16)return null;
    // Choose which flight pair (0: 1F->2F, 1: 2F->3F) matches curY
    const pair=curY>=FLOOR_H-0.55?(curY<=FLOOR_H+0.55?(ax<stairXMid?1:0):1):0;
    const base=pair*FLOOR_H;
    const t=Math.max(0,Math.min(1,(z-stairZEntry)/stairRun));
    if(z>=stairZLand){
      return {y:base+FLOOR_H*0.5,pair,zone:'landing'};
    }
    if(ax<stairXMid){
      return {y:base+FLOOR_H*0.5*t,pair,zone:'inner'};
    }
    return {y:base+FLOOR_H*0.5+FLOOR_H*0.5*(1-t),pair,zone:'outer'};
  }

  function altitude(x,z,curY=0){
    const st=stairInfo(x,z,curY);
    if(st)return st.y;
    const f=Math.max(0,Math.min(FLOORS-1,Math.round(curY/FLOOR_H)));
    return f*FLOOR_H;
  }

  function valid(x,z,curY=0){
    const ax=Math.abs(x);
    if(ax>hw-0.52||z>hd-0.52||z<-hd+3.65)return false;
    // Stairwell region
    if(ax>=stairXInner-0.12&&z>=stairZEntry-0.12){
      // Central balustrade between inner and outer flight
      if(z<stairZLand&&Math.abs(ax-stairXMid)<0.18)return false;
      // Side handrail against hall opening (cannot step sideways off stairwell!)
      if(ax<stairXInner+0.12&&z>stairZEntry+0.25)return false;
      const st=stairInfo(x,z,curY);
      if(!st)return false;
      // Block under-stair dead zone on 1F (outer flight at y=0) & top rail on 3F (inner flight at y=8.4)
      if(curY<0.7&&st.zone==='outer'&&z<stairZEntry+1.8)return false;
      if(curY>FLOOR_H*2-0.7&&st.zone==='inner'&&z<stairZEntry+1.8)return false;
      return Math.abs(st.y-curY)<0.72;
    }
    const f=Math.max(0,Math.min(FLOORS-1,Math.round(curY/FLOOR_H)));
    if(Math.abs(curY-f*FLOOR_H)>0.65)return false;
    return !floorSolids[f].some(([a,b,c,d2])=>x>a&&x<c&&z>b&&z<d2);
  }

  // Authentic Henan high-school canteen stalls across 3 floors (ALL base mains <= ¥7, rich add-ons!)
  const floorStalls=[
    // 1F: 大众快餐 / 盖浇饭 / 土家掉渣饼 / 河南早点面食
    [
      {title:'猪排鸡排盖饭',banner:'zhupai',pics:['zhupai','jipai'],bg:'#9f3024',
       items:[['猪排盖饭','7元'],['鸡排盖饭','7元'],['土豆鸡块饭','7元'],['番茄鸡蛋饭','6元']],
       addons:'加料：煎蛋+1.5  烤肠+2  里脊+2.5  青菜+1'},
      {title:'土家掉渣饼',banner:'diaozhabing',pics:['diaozhabing','jidanbing'],bg:'#a8501c',
       items:[['原味掉渣饼','5元'],['酱香掉渣饼','5元'],['鲜肉掉渣饼','6元'],['鸡蛋灌饼','4元']],
       addons:'加料：蛋+1.5 肠+2 里脊+2.5 鸡排+3 土豆丝/生菜/辣条+1'},
      {title:'大众自选快餐',banner:'kuaican',pics:['kuaican','xiaochao'],bg:'#26664b',
       items:[['一荤两素','6元'],['两荤一素','7元'],['素菜三拼','5元'],['家常大烩菜','6元']],
       addons:'加料：卤蛋+1.5  鸡腿+3  香肠+2  米饭免费续'},
      {title:'河南烩面馆',banner:'huimian',pics:['huimian','reganmian'],bg:'#1e5480',
       items:[['河南烩面','7元'],['三鲜烩面','6元'],['芝麻热干面','5元'],['手工浆面条','5元']],
       addons:'加料：卤蛋+1.5  千张/海带+1  牛肉片+3  烤肠+2'},
      {title:'家常盖浇饭',banner:'xiaochao',pics:['xiaochao','lurou'],bg:'#8f3828',
       items:[['鱼香肉丝饭','6元'],['青椒肉丝饭','7元'],['麻婆豆腐饭','6元'],['红烧卤肉饭','7元']],
       addons:'加料：荷包蛋+1.5  火腿肠+1.5  豆皮+1  加肉+2.5'},
      {title:'铁板炒面炒饭',banner:'chaomian',pics:['chaomian','chaofan'],bg:'#2c5d78',
       items:[['铁板炒面','6元'],['炒河粉/饼丝','6元'],['家常蛋炒饭','6元'],['火腿炒饭','7元']],
       addons:'加料：鸡蛋+1.5  淀粉肠+2  里脊+2.5  青菜豆芽+1'},
      {title:'河南早点胡辣汤',banner:'hulatang',pics:['hulatang','shuijianbao'],bg:'#944c22',
       items:[['牛肉胡辣汤','4元'],['豆腐脑两掺','4元'],['水煎包','1元'],['油条/菜角','1.5元']],
       addons:'加料：茶叶蛋+1.5  牛肉+2  豆浆/小米粥+1.5'},
      {title:'手工水饺馄饨',banner:'shuijiao',pics:['shuijiao','mixian'],bg:'#286a52',
       items:[['猪肉白菜饺','6元'],['韭菜鸡蛋饺','5元'],['鲜肉大馄饨','6元'],['酸汤水饺','7元']],
       addons:'加料：卤蛋+1.5  紫菜虾皮免费  香肠+2'},
      {title:'砂锅米线酸辣粉',banner:'mixian',pics:['mixian','malatang'],bg:'#a03428',
       items:[['骨汤米线','6元'],['番茄米线','6元'],['重庆酸辣粉','6元'],['三鲜粉丝汤','6元']],
       addons:'加料：煎蛋+1.5  丸子/烤肠+2  豆皮/海带/生菜+1'},
      {title:'骨汤麻辣烫',banner:'malatang',pics:['malatang','kuaican'],bg:'#20567a',
       items:[['小碗麻辣烫','6元'],['标准麻辣烫','7元'],['番茄锅底','7元'],['麻酱拌菜','6元']],
       addons:'加料：油条+1  鸡蛋+1.5  鱼丸/蟹棒+2  青菜+1'},
    ],
    // 2F: 风味盖饭 / 掉渣饼灌饼 / 特色粉面
    [
      {title:'招牌猪排盖饭',banner:'zhupai',pics:['zhupai','lurou'],bg:'#9f3024',
       items:[['香酥猪排饭','7元'],['黑椒猪排饭','7元'],['台式卤肉饭','7元'],['咖喱鸡肉饭','7元']],
       addons:'加料：溏心蛋+1.5  烤肠+2  鸡排+3  青菜+1'},
      {title:'脆皮鸡排盖饭',banner:'jipai',pics:['jipai','xiaochao'],bg:'#a8501c',
       items:[['脆皮鸡排饭','7元'],['照烧鸡排饭','7元'],['辣子鸡丁饭','7元'],['宫保鸡丁饭','6元']],
       addons:'加料：煎蛋+1.5  火腿+1.5  里脊+2.5  酸豆角免费'},
      {title:'土家酱香掉渣饼',banner:'diaozhabing',pics:['diaozhabing','jidanbing'],bg:'#26664b',
       items:[['土家掉渣饼','5元'],['香辣掉渣饼','5元'],['双蛋灌饼','5.5元'],['手抓饼','5元']],
       addons:'加料：蛋+1.5 烤肠+2 鸡柳+2.5 里脊+2.5 土豆丝/生菜/海带/辣条+1'},
      {title:'老郑州烩面',banner:'huimian',pics:['huimian','chaomian'],bg:'#1e5480',
       items:[['滋补烩面','7元'],['番茄鸡蛋面','6元'],['炸酱拌面','6元'],['大碗牛肉面','7元']],
       addons:'加料：卤蛋+1.5  豆腐丝+1  卤香干+1.5  烤肠+2'},
      {title:'武汉热干面',banner:'reganmian',pics:['reganmian','shuijiao'],bg:'#8f3828',
       items:[['原味热干面','5元'],['牛肉热干面','7元'],['酸豆角拌面','5.5元'],['红油抄手','6元']],
       addons:'加料：卤蛋+1.5  鸡柳+2.5  香肠+2  萝卜丁免费'},
      {title:'大火铁板炒面',banner:'chaomian',pics:['chaomian','chaofan'],bg:'#2c5d78',
       items:[['鸡蛋炒面','6元'],['肉丝炒面','7元'],['铁板炒河粉','6元'],['扬州炒饭','7元']],
       addons:'加料：煎蛋+1.5  火腿肠+1.5  里脊+2.5  青菜+1'},
      {title:'大众家常自选',banner:'kuaican',pics:['kuaican','xiaochao'],bg:'#286a52',
       items:[['一荤两素','6元'],['两荤一素','7元'],['土豆片炒肉','6元'],['西红柿炒蛋','5元']],
       addons:'加料：卤蛋+1.5  丸子+2  免费紫菜蛋花汤'},
      {title:'过桥砂锅米线',banner:'mixian',pics:['mixian','malatang'],bg:'#944c22',
       items:[['原味米线','6元'],['麻辣米线','6元'],['酸菜鱼米线','7元'],['金汤肥牛粉','7元']],
       addons:'加料：荷包蛋+1.5  火腿+1.5  豆皮/金针菇+1'},
      {title:'老式麻辣烫',banner:'malatang',pics:['malatang','mixian'],bg:'#a03428',
       items:[['经典骨汤烫','6元'],['浓郁麻酱拌','7元'],['酸辣粉','6元'],['土豆粉','6元']],
       addons:'加料：炸油条+1  鸡蛋+1.5  亲亲肠+2  青菜+1'},
      {title:'早点水煎包粥',banner:'shuijianbao',pics:['shuijianbao','hulatang'],bg:'#20567a',
       items:[['脆底水煎包','1元'],['牛肉胡辣汤','4元'],['八宝粥/豆浆','1.5元'],['鲜肉蒸包','1.5元']],
       addons:'加料：茶叶蛋+1.5  油条+1.5  小咸菜免费'},
    ],
    // 3F: 特色盖饭 / 饼类小吃 / 砂锅粉面
    [
      {title:'特色盖浇饭',banner:'lurou',pics:['lurou','zhupai'],bg:'#9f3024',
       items:[['卤肉盖饭','7元'],['猪排盖饭','7元'],['鸡排盖饭','7元'],['香菇滑鸡饭','7元']],
       addons:'加料：卤蛋+1.5  烤肠+2  里脊+2.5  青菜+1'},
      {title:'脆皮掉渣饼',banner:'diaozhabing',pics:['diaozhabing','jidanbing'],bg:'#a8501c',
       items:[['酥脆掉渣饼','5元'],['肉末掉渣饼','6元'],['香酥鸡蛋灌饼','4元'],['烤冷面','5元']],
       addons:'加料：蛋+1.5 烤肠+2 培根/里脊+2.5 鸡排+3 生菜/土豆丝/辣条+1'},
      {title:'鸡排滑蛋盖饭',banner:'jipai',pics:['jipai','chaofan'],bg:'#26664b',
       items:[['奥尔良鸡排饭','7元'],['滑蛋鸡排饭','7元'],['玉米火腿炒饭','6元'],['酱油蛋炒饭','6元']],
       addons:'加料：煎蛋+1.5  火腿+1.5  鸡柳+2.5  生菜+1'},
      {title:'自选快餐窗口',banner:'kuaican',pics:['kuaican','xiaochao'],bg:'#1e5480',
       items:[['一荤两素','6元'],['两荤一素','7元'],['干煸豆角饭','6元'],['回锅肉盖饭','7元']],
       addons:'加料：卤蛋+1.5  香肠+2  米饭与汤免费'},
      {title:'河南传统烩面',banner:'huimian',pics:['huimian','reganmian'],bg:'#8f3828',
       items:[['羊肉烩面','7元'],['牛肉烩面','7元'],['芝麻热干面','5元'],['油泼扯面','6元']],
       addons:'加料：卤蛋+1.5  千张/木耳+1  烤肠+2'},
      {title:'铁板炒粉炒面',banner:'chaomian',pics:['chaomian','xiaochao'],bg:'#2c5d78',
       items:[['铁板炒面','6元'],['炒细粉','6元'],['火腿炒饼丝','6元'],['鱼香肉丝饭','6元']],
       addons:'加料：鸡蛋+1.5  淀粉肠+2  里脊+2.5  豆芽+1'},
      {title:'砂锅酸辣米线',banner:'mixian',pics:['mixian','shuijiao'],bg:'#286a52',
       items:[['三鲜米线','6元'],['番茄肥牛粉','7元'],['红油水饺','6元'],['手工鲜肉饺','6元']],
       addons:'加料：荷包蛋+1.5  丸子+2  海带/豆皮+1'},
      {title:'老字号麻辣烫',banner:'malatang',pics:['malatang','mixian'],bg:'#944c22',
       items:[['麻辣烫小份','6元'],['麻辣烫大份','7元'],['老式麻辣拌','7元'],['砂锅土豆粉','6元']],
       addons:'加料：油条+1  卤蛋+1.5  烤肠+2  青菜+1'},
      {title:'营养蛋炒饭',banner:'chaofan',pics:['chaofan','lurou'],bg:'#a03428',
       items:[['经典蛋炒饭','6元'],['火腿玉米炒饭','6.5元'],['老干妈炒饭','6元'],['卤肉拼炒饭','7元']],
       addons:'加料：煎蛋+1.5  烤肠+2  里脊+2.5  紫菜汤免费'},
      {title:'中原早餐炖汤',banner:'hulatang',pics:['hulatang','shuijianbao'],bg:'#20567a',
       items:[['胡辣汤','4元'],['水煎包','1元'],['鸡蛋灌饼','4元'],['红枣小米粥','1.5元']],
       addons:'加料：茶叶蛋+1.5  油条+1.5  烤肠+2'},
    ],
  ];
  const floorNames=['一楼','二楼','三楼'];

  // Collect transforms for Style C integrated 8-seat stainless-steel + black square-tube frame + royal-blue round stools
  const tableTops=[],tableEdges=[],blackFrameParts=[],blueRoundStools=[];

  // Seating grid dimensions (filling the hall evenly without crowding, matching Style C 8-seat tables)
  const nColsPerSide=5;
  const xStart=2.85, xEnd=hw-2.40;
  const colStep=(xEnd-xStart)/(nColsPerSide-1);
  const rowZs=[-9.4,-6.6,-3.8,-1.0,1.8,4.6,7.4];
  const leftZoneCenter=-(xStart+xEnd)/2;
  const rightZoneCenter=(xStart+xEnd)/2;

  for(let f=0;f<FLOORS;f++){
    const fy=f*FLOOR_H;
    const ceilY=fy+FLOOR_H-0.23;

    // Floor slab (on 2F/3F leave cutouts for the twin front-corner stairwells)
    if(f===0){
      addMesh(geoOf('cFloor0',()=>new T.PlaneGeometry(W,D).rotateX(-Math.PI/2)),floorMat,[0,fy,0]);
      box(0,fy-0.10,0,W+0.4,0.20,D+0.4,0xd6d5ce);
    }else{
      // Main back+middle hall slab (z: -hd .. stairZEntry)
      const mainD=stairZEntry+hd;
      const mainZ=(-hd+stairZEntry)/2;
      addMesh(geoOf('cFloorMain',()=>new T.PlaneGeometry(W,mainD).rotateX(-Math.PI/2)),floorMat,[0,fy+0.004,mainZ]);
      box(0,fy-0.11,mainZ,W+0.2,0.22,mainD,0xf2f1ec);
      // Front center slab between the two stairwells (x: -stairXInner .. +stairXInner, z: stairZEntry .. +hd)
      const midW=stairXInner*2;
      const frontD=hd-stairZEntry;
      const frontZ=(stairZEntry+hd)/2;
      addMesh(geoOf('cFloorFront',()=>new T.PlaneGeometry(midW,frontD).rotateX(-Math.PI/2)),floorMat,[0,fy+0.004,frontZ]);
      box(0,fy-0.11,frontZ,midW,0.22,frontD,0xf2f1ec);
    }

    // Ceiling slab on top of 3F + bright LED light strips flush under every floor's ceiling
    if(f===FLOORS-1){
      box(0,fy+FLOOR_H-0.10,0,W+0.4,0.22,D+0.4,0xf2f1ec);
    }
    // Fluorescent ceiling lighting grid across the whole hall
    for(let lx=-hw+3.2;lx<=hw-3.2;lx+=4.8){
      for(let lz=-hd+5.0;lz<=hd-3.0;lz+=5.6){
        box(lx,ceilY-0.01,lz,0.22,0.05,1.65,0xd4dadf);
        box(lx,ceilY-0.045,lz,0.14,0.025,1.55,0xfffff8);
      }
    }

    // Perimeter walls + bright floor-to-ceiling canteen windows on left, right, and front
    // Left & Right side walls (low tiled dado + large sunlit window bands + structural piers)
    for(const sx of [-1,1]){
      const wx=sx*hw;
      box(wx,fy+0.52,0,0.24,1.04,D,0xeceae2);
      box(wx,fy+3.68,0,0.24,0.92,D,0xf1f0ea);
      box(wx-sx*0.13,fy+0.54,0,0.03,1.08,D,0xd4dad7);
      // Window mullions & glass panels along the side wall
      for(let wz=-hd+3.5;wz<=hd-1.0;wz+=4.5){
        box(wx,fy+2.12,wz,0.28,2.24,0.34,0xe8e6de);
      }
      addMesh(geoOf('sideGlass',()=>new T.PlaneGeometry(D-3.6,2.14)),glassMat,[wx-sx*0.08,fy+2.12,1.6],[0,sx>0?-Math.PI/2:Math.PI/2,0]);
      box(wx-sx*0.10,fy+2.12,1.6,0.06,0.06,D-3.6,0x49535c);
    }

    // Front wall (z = +hd): wide main double glass doors on 1F; sunlit curtain windows on 2F & 3F
    box(0,fy+3.68,hd,W,0.92,0.24,0xf1f0ea);
    if(f===0){
      for(const sx of [-1,1]){
        box(sx*(hw/2+1.6),fy+0.52,hd,hw-3.2,1.04,0.24,0xeceae2);
      }
      // Main entrance double glass doors at center
      for(const sx of [-1,1]){
        box(sx*1.58,fy+1.55,hd,0.12,3.10,0.26,0x3b444c);
        box(sx*0.76,fy+1.35,hd-0.06,1.42,2.68,0.06,0x678394);
        box(sx*0.20,fy+1.22,hd-0.12,0.06,0.68,0.06,0xd0d6dc);
      }
      makeSign(0,fy+3.18,hd-0.16,2.8,0.56,(c,w,h)=>{
        c.fillStyle='#1f5a4a';c.fillRect(0,0,w,h);
        c.strokeStyle='#dff3ea';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16);
        c.fillStyle='#ffffff';c.font='700 84px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText('食堂正门 · 按 E 返回校园',w/2,h/2+4);
      },Math.PI);
    }else{
      box(0,fy+0.52,hd,W,1.04,0.24,0xeceae2);
    }
    addMesh(geoOf('frontGlass',()=>new T.PlaneGeometry(W-4.4,2.14)),glassMat,[0,fy+2.12,hd-0.09],[0,Math.PI,0]);
    for(let fx=-hw+4;fx<=hw-4;fx+=4.6){
      if(f===0&&Math.abs(fx)<2.2)continue;
      box(fx,fy+2.12,hd,0.30,2.24,0.28,0xe8e6de);
    }

    // =========================================================================
    // BACK WALL: REALISTIC CHINESE HIGH-SCHOOL CANTEEN STALLS (档口款式 1 四层纵深结构)
    //   ① Top (y=3.14..3.88): Full-bleed real food photography banner strip
    //   ② Upper-mid (y=2.18..3.12): Illuminated menu lightbox with 2 real food photos + <=¥7 prices + add-on toppings
    //   ③ Mid (y=1.04..2.18): Stainless-framed transparent glass partition with 30cm pass-through serving slot at bottom
    //   ④ Lower (y=0.00..1.04): Protruding brushed stainless serving counter ledge + full solid closed cabinet base!
    // =========================================================================
    const zBack=-hd;
    const zCounter=-hd+3.10;
    box(0,fy+2.10,zBack,W,FLOOR_H,0.24,0xe8e7e0);
    // Bright white-tiled warm kitchen interior backdrop behind the glass windows
    box(0,fy+2.10,zBack+0.20,W-0.8,FLOOR_H-0.3,0.10,0xf5f4ee);
    // Stainless steel kitchen exhaust hood running behind the stalls
    box(0,fy+2.95,zBack+1.15,W-2.4,0.68,1.35,0xcfd5da);

    const winSpan=W-2.8;
    const winCount=10;
    const winW=winSpan/winCount;

    // ④ FULL SOLID CLOSED COUNTER BASE CABINET (y=0.00..0.94) + DARK STAINLESS PLINTH + PROTRUDING STAINLESS COUNTER TOP
    box(0,fy+0.06,zCounter+0.06,winSpan+0.3,0.12,0.88,0x4e555c);            // floor toe-kick plinth
    box(0,fy+0.53,zCounter+0.04,winSpan+0.3,0.84,0.86,0xe8e4d8);            // full solid warm-cream counter base
    box(0,fy+0.53,zCounter+0.48,winSpan+0.2,0.78,0.03,0xf1eee4);            // clean recessed panel molding front
    // Deep brushed stainless-steel serving counter table (y=0.95..1.03, protruding out for handing over trays!)
    addMesh(geoOf('srvLedge',()=>new T.BoxGeometry(winSpan+0.36,0.08,1.02)),steelMat,[0,fy+0.99,zCounter+0.12]);
    // Backing wall framing behind lightboxes
    box(0,fy+3.08,zCounter-0.06,winSpan+0.6,1.82,0.22,0xe6e3d8);
    // Continuous stainless steel top/bottom horizontal rails framing the glass partition
    addMesh(geoOf('glassTopRail',()=>new T.BoxGeometry(winSpan+0.2,0.055,0.07)),steelMat,[0,fy+2.16,zCounter+0.24]);
    addMesh(geoOf('glassBotRail',()=>new T.BoxGeometry(winSpan+0.2,0.045,0.065)),steelMat,[0,fy+1.34,zCounter+0.24]);

    const stalls=floorStalls[f];
    for(let i=0;i<winCount;i++){
      const st=stalls[i];
      const wx=-winSpan/2+(i+0.5)*winW;

      // Vertical stainless glass-partition mullions between stalls (y=1.03..2.18) & full cabinet panel trims
      addMesh(geoOf('mullion',()=>new T.BoxGeometry(0.065,1.16,0.07)),steelMat,[wx-winW/2,fy+1.60,zCounter+0.24]);
      if(i===winCount-1)addMesh(geoOf('mullion',()=>new T.BoxGeometry(0.065,1.16,0.07)),steelMat,[wx+winW/2,fy+1.60,zCounter+0.24]);
      // Subtle vertical trim seams along the closed lower counter cabinet
      box(wx-winW/2,fy+0.53,zCounter+0.495,0.045,0.82,0.02,0xd5d0c2);

      // ③ TRANSPARENT GLASS PARTITION (y=1.34..2.16) — leaves open 30cm pass-through serving slot (y=1.03..1.34) right above counter!
      addMesh(geoOf('stallGlass',()=>new T.PlaneGeometry(winW-0.08,0.80)),stallGlassMat,[wx,fy+1.75,zCounter+0.24]);

      // Inside kitchen behind glass: heated stainless steam-table + colorful cooked dish pans + warm overhead lamp
      for(let t=-1;t<=1;t++){
        addMesh(geoOf('tray',()=>new T.BoxGeometry(0.62,0.09,0.48)),steelMat,[wx+t*0.72,fy+1.06,zCounter-0.52]);
        box(wx+t*0.72,fy+1.11,zCounter-0.52,0.54,0.03,0.40,[0xd16532,0x528d3e,0xdba839,0xb84032,0xe2c482][(i*2+t+5)%5]);
      }
      box(wx,fy+2.10,zCounter-0.65,winW-0.45,0.045,0.12,0xfff7df); // warm kitchen task light

      // On the counter table: POS meal card swipe terminal + stainless chopstick holder + condiment jars
      box(wx+winW*0.33,fy+1.14,zCounter+0.42,0.18,0.22,0.14,0x252c34);
      box(wx+winW*0.33,fy+1.18,zCounter+0.495,0.13,0.08,0.01,0x49d483);
      addMesh(geoOf('chopCup',()=>new T.CylinderGeometry(0.055,0.05,0.16,10)),steelMat,[wx-winW*0.34,fy+1.11,zCounter+0.44]);
      // Red plastic meal tray stack at every 3rd stall edge (just like stall_02.png!)
      if(i%3===1){
        for(let tr=0;tr<6;tr++)box(wx-winW*0.44,fy+1.05+tr*0.025,zCounter+0.42,0.34,0.018,0.24,0xd43828);
      }

      // ① TOP REAL FOOD PHOTOGRAPHY BANNER (y=3.18..3.86)
      {
        const bw=512,bh=192;
        const bc=document.createElement('canvas');bc.width=bw;bc.height=bh;
        const bctx=bc.getContext('2d');
        const btex=new T.CanvasTexture(bc);btex.colorSpace=T.SRGBColorSpace;btex.anisotropy=4;
        maps.push(btex);
        const drawBanner=(img)=>{
          bctx.fillStyle='#f4e8d2';bctx.fillRect(0,0,bw,bh);
          if(img)bctx.drawImage(img,0,0,bw,bh);
          bctx.strokeStyle='#d4b982';bctx.lineWidth=8;bctx.strokeRect(4,4,bw-8,bh-8);
          btex.needsUpdate=true;
        };
        drawBanner(null);
        loadFoodImg(st.banner,drawBanner);
        const bMesh=addMesh(new T.PlaneGeometry(winW-0.12,0.68),trackMat(new T.MeshBasicMaterial({map:btex})),[wx,fy+3.52,zCounter+0.07]);
        disposables.push(bMesh.geometry);
      }

      // ② ILLUMINATED MENU LIGHTBOX WITH 2 REAL FOOD PHOTOS + <=¥7 PRICE LIST + ADD-ON TOPPINGS (y=2.20..3.12)
      {
        const cw=768,ch=320;
        const mc=document.createElement('canvas');mc.width=cw;mc.height=ch;
        const ctx=mc.getContext('2d');
        const mtex=new T.CanvasTexture(mc);mtex.colorSpace=T.SRGBColorSpace;mtex.anisotropy=4;
        maps.push(mtex);
        const imgs=[null,null];
        const num=String(i+1).padStart(2,'0');
        const repaint=()=>{
          // Warm backlit canteen signboard frame (inspired by stall_02.png)
          ctx.fillStyle='#fff9ec';ctx.fillRect(0,0,cw,ch);
          // Header title band
          ctx.fillStyle=st.bg;ctx.fillRect(0,0,cw,64);
          ctx.fillStyle='#ffe89c';ctx.font='800 38px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
          ctx.fillText(num,18,34);
          ctx.fillStyle='#ffffff';ctx.font='800 38px sans-serif';ctx.textAlign='center';
          ctx.fillText(st.title,cw*0.54,34);
          // 2 real dish photos on the left half
          const py=74, pw=166, ph=182;
          for(let k=0;k<2;k++){
            const px=14+k*(pw+10);
            ctx.fillStyle='#e8dfd0';ctx.fillRect(px,py,pw,ph);
            if(imgs[k])ctx.drawImage(imgs[k],px+3,py+3,pw-6,ph-6);
            ctx.strokeStyle='#c9b694';ctx.lineWidth=3;ctx.strokeRect(px,py,pw,ph);
          }
          // Itemized price list on the right half (all base dishes <= 7元!)
          const lx=372, rx=cw-18;
          for(let row=0;row<st.items.length;row++){
            const [dish,price]=st.items[row];
            const ry=96+row*43;
            ctx.fillStyle='#24282e';ctx.font='700 28px sans-serif';ctx.textAlign='left';
            ctx.fillText(dish,lx,ry);
            ctx.fillStyle='#c4221a';ctx.font='800 30px sans-serif';ctx.textAlign='right';
            ctx.fillText(price,rx,ry);
            if(row<st.items.length-1){
              ctx.strokeStyle='rgba(150,130,100,0.32)';ctx.lineWidth=1.5;
              ctx.beginPath();ctx.moveTo(lx,ry+21);ctx.lineTo(rx,ry+21);ctx.stroke();
            }
          }
          // Bottom add-on toppings strip (加鸡蛋、加香肠、掉渣饼多加料等)
          ctx.fillStyle='#f4e4c4';ctx.fillRect(0,ch-54,cw,54);
          ctx.strokeStyle='#d6ba84';ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(0,ch-54);ctx.lineTo(cw,ch-54);ctx.stroke();
          ctx.fillStyle='#6b2e12';ctx.font='700 22px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.fillText(st.addons,cw/2,ch-26);
          // Outer golden-wood frame border
          ctx.strokeStyle='#b89962';ctx.lineWidth=8;ctx.strokeRect(4,4,cw-8,ch-8);
          mtex.needsUpdate=true;
        };
        repaint();
        st.pics.forEach((pk,idx)=>loadFoodImg(pk,(im)=>{imgs[idx]=im;repaint()}));
        const mMesh=addMesh(new T.PlaneGeometry(winW-0.12,0.92),trackMat(new T.MeshBasicMaterial({map:mtex})),[wx,fy+2.66,zCounter+0.08]);
        disposables.push(mMesh.geometry);
      }
    }
    // Stainless steel queue divider guardrails along the serving aisle
    for(let qx=-winSpan/2+winW;qx<winSpan/2-0.5;qx+=winW*2){
      box(qx,fy+0.46,zCounter+1.42,0.04,0.92,0.04,0xb8c0c6);
      box(qx,fy+0.46,zCounter+2.20,0.04,0.92,0.04,0xb8c0c6);
      box(qx,fy+0.88,zCounter+1.81,0.04,0.04,0.82,0xc5ccd2);
    }
    // Tray return station + hand-washing sink on the front-left & front-right edges of the hall
    for(const sx of [-1,1]){
      const rx=sx*(hw-1.2), rz=-hd+5.0;
      box(rx,fy+0.55,rz,1.15,1.10,2.20,0xc2c8cc);
      box(rx-sx*0.2,fy+1.14,rz,0.65,0.08,1.90,0x9aa4aa);
      blockFloor(f,rx,rz,1.25,2.30);
    }

    // Structural concrete/tiled columns aligned cleanly inside outer aisles (unobstructed sightlines to 女生区/男生区 signs!)
    const colXs=[-(xStart+colStep*3.5),xStart+colStep*3.5];
    for(const cx of colXs){
      for(const cz of [-10.4,-1.35,7.3]){
        box(cx,fy+FLOOR_H/2,cz,0.52,FLOOR_H,0.52,0xe8e6de);
        box(cx,fy+0.62,cz,0.55,1.24,0.55,0xcfd6d4);
        blockFloor(f,cx,cz,0.56,0.56);
      }
    }

    // =========================================================================
    // STYLE C: INTEGRATED 8-SEAT STAINLESS-STEEL TABLE + BLACK SQUARE-TUBE H-FRAME + ROYAL-BLUE ROUND STOOLS
    // Left Half (女生区, x < 0): 5 cols × 7 rows = 35 tables (280 blue round stools)
    // Right Half (男生区, x > 0): 5 cols × 7 rows = 35 tables (280 blue round stools)
    // Total: 70 tables / 560 seats per floor, 210 tables / 1,680 seats across 3 floors!
    // =========================================================================
    const tw=2.04, td=0.62, th=0.75; // 8-seat brushed stainless steel tabletop (2040×620mm, H=750mm)
    for(const sideSign of [-1,1]){
      for(let ci=0;ci<nColsPerSide;ci++){
        const tx=sideSign*(xStart+ci*colStep);
        for(const tz of rowZs){
          // Brushed stainless steel tabletop + folded steel skirt rim
          tableTops.push([tx,fy+th,tz,tw,0.036,td]);
          tableEdges.push([tx,fy+th-0.022,tz,tw-0.04,0.028,td-0.04]);

          // Black powder-coated square-tube H-frame (two main leg pairs at x = ±0.56m)
          for(const lx of [-0.56,0.56]){
            // Twin vertical square posts under tabletop
            for(const lz of [-0.21,0.21]){
              blackFrameParts.push([tx+lx,fy+th*0.49,tz+lz,0.046,th-0.03,0.046]);
            }
            // Horizontal cross-beam at y=0.28m connecting table legs out to both sides of paired stools (T-arm)
            blackFrameParts.push([tx+lx,fy+0.28,tz,0.042,0.042,1.10]);
            // Under-table cross brace
            blackFrameParts.push([tx+lx,fy+th-0.05,tz,0.038,0.038,td-0.14]);
          }
          // Longitudinal central stretcher tying the two main leg frames together
          blackFrameParts.push([tx,fy+0.28,tz,1.16,0.044,0.044]);
          blackFrameParts.push([tx,fy+th-0.05,tz,1.16,0.036,0.036]);

          // 8 Royal-Blue Round Fiberglass Stools (4 per side: pairs at [-0.84, -0.28] & [+0.28, +0.84])
          for(const sz of [-1,1]){
            const seatZ=tz+sz*0.54;
            // Side horizontal square-tube bars tying each pair of stools to the T-arm (with clean entry gap in middle!)
            for(const pairX of [-0.56,0.56]){
              blackFrameParts.push([tx+pairX,fy+0.28,seatZ,0.60,0.040,0.040]);
            }
            for(const sx of [-0.84,-0.28,0.28,0.84]){
              // Vertical black square-tube stool leg going straight down to floor (matching Style C photo)
              blackFrameParts.push([tx+sx,fy+0.215,seatZ,0.040,0.43,0.040]);
              // Royal-blue glossy molded circular FRP stool disc (diameter 310mm, height 445mm)
              blueRoundStools.push([tx+sx,fy+0.442,seatZ]);
            }
          }
          // Walkable collision footprint covering table + integrated stools (leaves ~1.4m aisles!)
          blockFloor(f,tx,tz,tw-0.02,1.40);
        }
      }
    }

    // =========================================================================
    // OVERHEAD HANGING ZONE SIGNS: 「女生区」 (LEFT) & 「男生区」 (RIGHT)
    // BOTH RED BACKGROUND WITH WHITE TEXT (红底白字), double-sided suspended from ceiling!
    // =========================================================================
    const signY=fy+3.24;
    const rodH=ceilY-signY-0.40;
    const signOffset=Math.min(Math.abs(leftZoneCenter),7.6);
    for(const sz of [5.4,-4.4]){
      // LEFT ZONE: 「女生区」 (红底白字)
      for(const rx of [-1.2,1.2])box(-signOffset+rx,ceilY-rodH/2,sz,0.035,rodH,0.035,0xadb6be);
      box(-signOffset,signY,sz,3.26,0.82,0.055,0xb31b1b);
      makeSign(-signOffset,signY,sz,3.20,0.76,(c,w,h)=>{
        const g=c.createLinearGradient(0,0,w,0);
        g.addColorStop(0,'#c61f1f');g.addColorStop(1,'#d42626');
        c.fillStyle=g;c.fillRect(0,0,w,h);
        c.strokeStyle='#ffffff';c.lineWidth=10;c.strokeRect(12,12,w-24,h-24);
        c.fillStyle='#ffffff';c.font='800 148px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText('女  生  区',w/2,h/2+4);
      },0,true);

      // RIGHT ZONE: 「男生区」 (红底白字)
      for(const rx of [-1.2,1.2])box(signOffset+rx,ceilY-rodH/2,sz,0.035,rodH,0.035,0xadb6be);
      box(signOffset,signY,sz,3.26,0.82,0.055,0xb31b1b);
      makeSign(signOffset,signY,sz,3.20,0.76,(c,w,h)=>{
        const g=c.createLinearGradient(0,0,w,0);
        g.addColorStop(0,'#c61f1f');g.addColorStop(1,'#d42626');
        c.fillStyle=g;c.fillRect(0,0,w,h);
        c.strokeStyle='#ffffff';c.lineWidth=10;c.strokeRect(12,12,w-24,h-24);
        c.fillStyle='#ffffff';c.font='800 148px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText('男  生  区',w/2,h/2+4);
      },0,true);
    }

    // Center aisle overhead floor badge (e.g. 高三食堂 · 一楼餐厅 / 高二食堂 · 二楼餐厅 / 高一食堂 · 三楼餐厅)
    for(const rx of [-1.05,1.05])box(rx,ceilY-rodH/2,10.2,0.032,rodH,0.032,0xadb6be);
    box(0,signY,10.2,3.16,0.68,0.05,0x274c5b);
    makeSign(0,signY,10.2,3.10,0.62,(c,w,h)=>{
      c.fillStyle='#244b5a';c.fillRect(0,0,w,h);
      c.strokeStyle='#d6ecf0';c.lineWidth=8;c.strokeRect(10,10,w-20,h-20);
      c.fillStyle='#fff6d8';c.font='700 96px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(`${cleanName} · ${floorNames[f]}`,w/2,h/2+4);
    },0,true);

    // =========================================================================
    // TWIN WIDE HALF-TURN STAIRCASES (Left & Right Front Corners, 1F <-> 2F <-> 3F)
    // =========================================================================
    for(const sx of [-1,1]){
      const xIn=sx*((stairXInner+stairXMid)/2);
      const xOut=sx*((stairXMid+stairXOuter)/2);
      const xRailHall=sx*(stairXInner-0.02);
      const xRailMid=sx*stairXMid;
      const flightW=stairXMid-stairXInner-0.14;

      // Guardrails around stairwell opening on 2F & 3F
      if(f>0){
        const railLen=hd-stairZEntry;
        const railZ=(stairZEntry+hd)/2;
        box(xRailHall,fy+0.55,railZ,0.06,1.05,railLen,0x5a656e);
        box(xRailHall,fy+1.08,railZ,0.09,0.06,railLen,0xc5ccd2);
      }
      // On 3F, close off the unused inner-flight entrance with a protective guardrail
      if(f===FLOORS-1){
        box(xIn,fy+0.55,stairZEntry,flightW,1.05,0.06,0x5a656e);
        box(xIn,fy+1.08,stairZEntry,flightW,0.06,0.09,0xc5ccd2);
      }

      // Stair direction sign right above each stairwell entrance
      const dirText=f===0?'楼梯 ↑ 二楼 / 三楼':f===1?'楼梯 ↑ 三楼 · ↓ 一楼':'楼梯 ↓ 二楼 / 一楼';
      makeSign(sx*((stairXInner+stairXOuter)/2),fy+2.85,stairZEntry-0.08,2.6,0.48,(c,w,h)=>{
        c.fillStyle='#24556e';c.fillRect(0,0,w,h);
        c.strokeStyle='#d4ebf5';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16);
        c.fillStyle='#ffffff';c.font='700 80px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText(dirText,w/2,h/2+2);
      },Math.PI);

      // Build actual stepped flights connecting floor f -> f+1 (for f=0 and f=1)
      if(f<FLOORS-1){
        const steps=14;
        const rise=FLOOR_H*0.5/steps;
        const tread=stairRun/steps;
        for(let s=0;s<steps;s++){
          // Inner flight rising from z=stairZEntry -> stairZLand
          const z1=stairZEntry+(s+0.5)*tread;
          const y1=fy+(s+1)*rise;
          box(xIn,y1-rise*0.6,z1,flightW,rise*1.2+0.12,tread+0.03,0xd4d2ca);
          box(xIn,y1+0.005,z1-tread*0.42,flightW,0.015,0.05,0x6a7278); // anti-slip nosing
          // Outer flight rising from z=stairZLand -> stairZEntry
          const z2=stairZLand-(s+0.5)*tread;
          const y2=fy+FLOOR_H*0.5+(s+1)*rise;
          box(xOut,y2-rise*0.6,z2,flightW,rise*1.2+0.12,tread+0.03,0xd4d2ca);
          box(xOut,y2+0.005,z2+tread*0.42,flightW,0.015,0.05,0x6a7278);
        }
        // Half-landing platform (z: stairZLand .. stairZBack)
        const landW=stairXOuter-stairXInner+0.10;
        const landD=stairZBack-stairZLand+0.10;
        const landX=sx*((stairXInner+stairXOuter)/2);
        const landZ=(stairZLand+stairZBack)/2;
        box(landX,fy+FLOOR_H*0.5-0.10,landZ,landW,0.20,landD,0xd9d7cf);
        // Central dividing wall/balustrade between inner and outer flight
        box(xRailMid,fy+FLOOR_H*0.5,stairZEntry+stairRun/2,0.12,FLOOR_H,stairRun,0xdedcd4);
        // Side stair wall framing on 1F under outer flight
        if(f===0){
          box(xOut,fy+1.05,stairZEntry+0.10,flightW,2.10,0.16,0xe4e2da);
        }
      }
    }
  }

  // Commit instanced architectural boxes
  const unitBox=new T.BoxGeometry();
  const baseMat=new T.MeshStandardMaterial({roughness:0.78});
  const archMesh=new T.InstancedMesh(unitBox,baseMat,boxes.length);
  const mtx=new T.Matrix4(),col=new T.Color();
  boxes.forEach(({x,y,z,w,h,d,color},i)=>{
    archMesh.setMatrixAt(i,mtx.makeScale(w,h,d).setPosition(x,y,z));
    archMesh.setColorAt(i,col.setHex(color));
  });
  archMesh.frustumCulled=false;
  scene.add(archMesh);
  disposables.push(unitBox,baseMat);

  // Commit instanced Style C canteen furniture (210 stainless-steel tables + black square-tube frames + 1,680 royal-blue round stools!)
  function addInstanced(list,material){
    if(!list.length)return;
    const im=new T.InstancedMesh(unitBox,material,list.length);
    for(let i=0;i<list.length;i++){
      const [x,y,z,w,h,d]=list[i];
      im.setMatrixAt(i,mtx.makeScale(w,h,d).setPosition(x,y,z));
    }
    im.frustumCulled=false;
    scene.add(im);
    disposables.push(material);
  }
  addInstanced(tableTops,new T.MeshStandardMaterial({map:steelTopTex,color:0xf2f6fa,roughness:0.24,metalness:0.26}));
  addInstanced(tableEdges,new T.MeshStandardMaterial({color:0xa8b2bc,roughness:0.34,metalness:0.24}));
  addInstanced(blackFrameParts,new T.MeshStandardMaterial({color:0x1b1f25,roughness:0.44,metalness:0.18}));

  // Glossy royal-blue molded circular fiberglass stool top (beveled round disc via CylinderGeometry)
  if(blueRoundStools.length){
    const stoolGeo=new T.CylinderGeometry(0.155,0.148,0.032,20);
    const stoolMat=new T.MeshStandardMaterial({color:0x1362d4,roughness:0.20,metalness:0.10});
    const stoolMesh=new T.InstancedMesh(stoolGeo,stoolMat,blueRoundStools.length);
    for(let i=0;i<blueRoundStools.length;i++){
      const [x,y,z]=blueRoundStools[i];
      stoolMesh.setMatrixAt(i,mtx.makeTranslation(x,y,z));
    }
    stoolMesh.frustumCulled=false;
    scene.add(stoolMesh);
    disposables.push(stoolGeo,stoolMat);
  }

  function title(y=0){
    const f=Math.max(0,Math.min(FLOORS-1,Math.round(y/FLOOR_H)));
    return `${name} · ${floorNames[f]}`;
  }

  function dispose(){
    disposed=true;
    for(const d of disposables)d.dispose();
    for(const m of maps)m.dispose();
  }

  return {
    scene,
    name:name+' · 一至三楼',
    title,
    valid,
    altitude,
    dispose,
    spawn:[0,0,hd-2.6],
  };
}

export function interior({kind,name,poly},onUpdate){
  if(kind==='dorm')return buildDormFloor(name);
  if(kind==='food')return buildCanteen(name,poly,onUpdate);
  const scene=new T.Scene(),boxes=[],solid=[],maps=[];
  const wood=0xc59667,oak=0x815034,steel=0x435657,cream=0xf4efdf,jade=0x39756b;
  const warm=kind==='library',floor=warm?0xd7b993:0xd6d8ce;
  const box=(x,y,z,w,h,d,color)=>boxes.push({x,y,z,w,h,d,color});
  const block=(x,z,w,d)=>solid.push([x-w/2-.23,z-d/2-.23,x+w/2+.23,z+d/2+.23]);
  const valid=(x,z)=>Math.abs(x)<6.19&&Math.abs(z)<5.74&&!solid.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d);
  const daylight=new T.DirectionalLight(0xffedd1,1.84);daylight.position.set(-5,8,3);
  scene.add(new T.HemisphereLight(0xfff8ed,0xcab69d,2.13),daylight);
  scene.background=new T.Color(0xc4dee6);
  function panel(x,y,z,w,h,text,bg='#265951',fg='#fff6d7',rot=0){
    const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
    const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
    ctx.strokeStyle=fg;ctx.lineWidth=2;ctx.strokeRect(9,9,c.width-18,c.height-18);
    ctx.fillStyle=fg;ctx.font=`600 ${Math.floor(Math.min(c.height*.52,874/text.length))}px sans-serif`;
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(text,512,c.height*.53);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;maps.push(map);
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    sign.position.set(x,y,z);sign.rotation.y=rot;scene.add(sign);
  }
  box(0,-.07,0,13.2,.14,12.2,floor);box(0,3.84,0,13.2,.16,12.2,cream);
  for(let i=-6;i<=6;i++)box(i,.001,0,.009,.001,12,0xb8ad99);
  for(let i=-5;i<=5;i++)box(0,.001,i,13,.001,.009,0xb8ad99);
  for(const s of [-1,1]){
    box(0,1.86,6.09*s,13.16,3.8,.18,cream);box(0,.57,5.98*s,13,1.14,.05,0x88b1a3);
    box(0,1.15,5.96*s,13,.07,.07,jade);box(0,.065,5.93*s,13,.13,.04,steel);
    box(6.51*s,.49,0,.22,.98,12,0x88b1a3);box(6.51*s,3.48,0,.22,.7,12,cream);
    box(6.42*s,.99,0,.38,.08,12,cream);
    for(let z=-6;z<=6;z+=3)box(6.5*s,2.05,z,.22,2.24,.36,cream);
    for(let z=-4.5;z<=5;z+=3)box(6.49*s,2.05,z,.09,2.2,.065,steel);
    box(6.48*s,2.6,0,.1,.06,12,steel);
    for(let j=-8;j<=8;j++){
      const h=1.3+1.1*Math.cos(j*2.4+s);box(s*9.5,h/2,j*1.6,2,h,1.76,j%2?0x73a18b:0x93b68a);
      box(s*16,1,j*4,3,2+Math.cos(j*2),3,0xacbec0);
    }
    for(const z of [-3.5,0,3.5]){box(s*3,3.64,z,2.25,.12,.24,0xabb6b3);box(s*3,3.55,z,2.13,.06,.21,0xfffdeb)}
  }
  for(const s of [-1,1]){box(s*.53,1.2,5.9,1.04,2.4,.1,wood);box(s*.53,1.67,5.83,.73,.89,.06,0x98bfc2);box(s*.12,1,5.79,.06,.23,.05,steel)}
  panel(0,2.72,5.88,1.25,.3,'出 口',undefined,undefined,Math.PI);
  const label={class:'教室',meeting:'会议室',office:'办公室',dorm:'学生宿舍',food:'食堂',library:'阅览室'}[kind];
  panel(0,3,-5.88,3.4,.48,name.endsWith(label)?name:name+'  /  '+label);
  function table(x,z,w,d,y=.76){
    box(x,y,z,w,.09,d,wood);box(x,y-.08,z,w-.09,.11,d-.08,oak);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*(w/2-.09),y/2,z+b*(d/2-.09),.05,y,.05,steel);
    block(x,z,w,d);
  }
  function seat(x,z,face=1){
    box(x,.445,z,.43,.065,.42,wood);box(x,.765,z+face*.18,.44,.21,.055,wood);
    for(const a of [-1,1])for(const b of [-1,1]){const h=b===face?.8:.44;box(x+a*.17,h/2,z+b*.17,.038,h,.038,steel)}
    block(x,z,.43,.46);
  }
  const colors=[0x4e7b89,0xd49649,0xb85b46,0xb8c6be,0x655763,0x978758];
  function shelf(x,z){
    box(x,1.14,z,2.16,2.28,.36,oak);
    for(let j=0;j<6;j++){
      box(x,.12+j*.36,z+.13,2.16,.05,.38,wood);
      for(let i=0;i<25;i++){
        const h=.206+((i*7+j)%6)*.017;
        box(x-.97+i*.08,.15+j*.36+h/2,z+.185,.075,h,.21,colors[(i+j*3)%6]);
      }
    }
    block(x,z,2.16,.59);
  }
  if(kind==='library'){
    for(const x of [-4.76,-2.38,0,2.38,4.76])shelf(x,-5.51);
    for(const x of [-4.76,-2.38,2.38,4.76])shelf(x,-2.96);
    for(const x of [-3,3])for(const z of [0,3.12]){
      table(x,z,3.8,1.1);for(const a of [-1,1])for(const b of [-1,1])seat(x+1.15*a,z+.81*b,b);
      box(x,1.04,z,.055,.55,.055,oak);box(x,1.32,z,1.31,.14,.29,jade);
    }
  }else{
    box(0,1.81,-5.88,6.6,1.65,.11,steel);box(0,1.81,-5.8,6.43,1.5,.055,0x244a44);box(0,1,-5.73,6.6,.045,.16,wood);
    if(kind==='meeting'){
      table(0,-1.6,3,6.4);for(let i=-3;i<=3;i++)for(const s of [-1,1])seat(s*1.9,i-1.6);
    }else if(kind==='office'){
      for(const x of [-4.62,4.62])shelf(x,-5.49);
      for(const x of [-3.5,3.5])for(const z of [-2.7,.6,3.9]){
        table(x,z,3.5,1.1);for(const s of [-1,1]){seat(x+s*.86,z+.74);box(x+s*.86,.97,z,.07,.42,.07,steel);box(x+s*.86,1.18,z,.75,.43,.05,0x30373b)}
      }
    }else{
      table(0,-4.59,2.21,.86,.93);
      for(const x of [-4.3,-2.04,2.04,4.3])for(let i=0;i<5;i++){
        const z=-2.44+i*1.48;table(x,z,1.61,.61);seat(x-.4,z+.5);seat(x+.4,z+.5);
      }
    }
  }
  const geom=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.86});
  const mesh=new T.InstancedMesh(geom,mat,boxes.length),matrix=new T.Matrix4();
  boxes.forEach(({x,y,z,w,h,d,color},i)=>{mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(color))});
  scene.add(mesh);
  function dispose(){
    scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}});
    for(const map of maps)map.dispose();
  }
  return {scene,name,valid,dispose};
}
