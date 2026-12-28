// Reference date only. No network clock, no scraping exam notices.
export function daysLeft(now=Date.now()){
 const d=new Date(now+28800000),year=d.getUTCFullYear(),a=Date.UTC(year,d.getUTCMonth(),d.getUTCDate());
 const b=Date.UTC(year+(a>Date.UTC(year,5,7)?1:0),5,7);return (b-a)/86400000;
}
export function examSign(T,scene,s,dirty){
 const c=document.createElement('canvas');c.width=1024;c.height=240;
 const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const panel=new T.Mesh(new T.PlaneGeometry(s.w,s.height),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 panel.rotation.y=s.angle;panel.position.set(s.x+.051*Math.sin(s.angle),s.y,s.z+.051*Math.cos(s.angle));scene.add(panel);
 let old=-1;function update(){const n=daysLeft();if(n===old)return;old=n;
  ctx.fillStyle='#bc221c';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff8ea';ctx.font='bold 185px "SF Mono",Menlo,Consolas,"PingFang SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n+'天',512,130,910);
  ctx.fillStyle='#6b00002a';for(let j=0;j<240;j+=6)ctx.fillRect(0,j,1024,1);
  tex.needsUpdate=true;dirty();
 }update();setInterval(update,30000);document.addEventListener('visibilitychange',update);
}
