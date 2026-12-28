import { account,nickname,connect } from './commons.js?v=client1';
const $=id=>document.getElementById(id);

export function lobby(start){
  const root=$('lobby'),main=$('mainModes'),worlds=$('worldModes');
  let fitting;
  async function dress(mode){
    const ticket=++request;
    const button=$(mode==='online'?'world':'explore');button.disabled=true;
    try{
      fitting??=(await import('./students/wardrobe.js?v=1225rooms')).wardrobe(start);
      if(ticket===request&&!root.hidden)fitting(mode);
    }catch(e){console.error(e);$('tourPlace').textContent='试装间暂时无法载入，请重试'}
    finally{button.disabled=false}
  }
  let request=0;
  function modes(online){
    request++;
    main.hidden=online;worlds.hidden=!online;
    $('world').disabled=false;
    $('worldHint').textContent='起个名字即可加入大世界，无需注册密码。进入后同场同学能看见你的名字和形象。';
    $(online?'world':'online').focus({preventScroll:true});
  }
  $('online').onclick=()=>modes(true);
  $('backModes').onclick=()=>modes(false);
  const storyInfo=$('storyInfo');
  $('story').onclick=()=>storyInfo.showModal();
  storyInfo.querySelector('.story-close').onclick=()=>storyInfo.close();
  storyInfo.onclick=e=>{if(e.target===storyInfo)storyInfo.close()};
  $('explore').onclick=()=>dress('solo');
  $('lobbySettings').onclick=()=>$('lightPanel').showModal();
  const lobbyLand=$('lobbyLandscape');
  if(lobbyLand){
    lobbyLand.onclick=async()=>{
      const ua=navigator.userAgent||'';
      if(/MicroMessenger|QQ\//i.test(ua)){
        alert('微信 / QQ 内置浏览器强制锁定了竖屏，请点击右上角 ··· →「在默认浏览器中打开」，即可一键横屏全屏游玩！');
        return;
      }
      try{
        const el=document.documentElement;
        if(!document.fullscreenElement&&el.requestFullscreen){
          await el.requestFullscreen({navigationUI:'hide'}).catch(()=>el.requestFullscreen());
        }
        if(screen.orientation?.lock){
          await screen.orientation.lock('landscape').catch(()=>screen.orientation.lock('landscape-primary'));
          return;
        }
      }catch{}
      alert('如未自动切换横屏，请下拉手机通知栏开启「自动旋转」，再横持手机即可正常横屏游玩。');
    };
  }
  $('world').onclick=async()=>{
    const ticket=++request;
    $('world').disabled=true;
    $('worldHint').textContent='正在连接大世界…';
    const id=await connect();
    if(ticket!==request||root.hidden)return;
    $('world').disabled=false;
    if(document.querySelector('dialog[open]'))return;
    if(id){
      $('worldHint').textContent=`欢迎回来，${nickname || '同学'}。确认形象后即可加入大世界。`;
      dress('online');
    }else{
      $('worldHint').textContent='起个名字即可直接加入大世界。也可以返回选择单机探索。';
      $('lightPanel').querySelector('[data-account]').click();
    }
  };
  root.addEventListener('signed-in',()=>{
    if(!worlds.hidden&&!root.hidden&&account){
      $('worldHint').textContent=`已准备好（${nickname || '同学'}），请选择形象加入大世界。`;
      dress('online');
    }
  });
  addEventListener('keydown',e=>{
    if(!root.hidden&&!worlds.hidden&&e.key==='Escape'&&!document.querySelector('dialog[open]'))modes(false);
  });

  // Frames captured from the actual campus. No game renderer or model
  // downloads until the player explicitly leaves the menu.
  const shots=[['湖心图书馆','lake'],['高三南楼 · 长廊','hall'],['高三北楼 · 教室','room']];
  const strips=shots.map(()=>$('filmstrip').appendChild(document.createElement('span')));
  let index=Math.floor(Math.random()*shots.length),paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame;
  function toggle(){
    $('pauseTour').ariaLabel=paused?'播放预览':'暂停预览';
    $('pauseTour').innerHTML=`<svg viewBox="0 0 24 24"><path d="${paused?'M8 5v14l11-7z':'M9 5v14m6-14v14'}"/></svg>`;
    root.classList.toggle('paused',paused);
  }
  function cut(){
    $('tourPlace').textContent=shots[index][0];
    strips.forEach((span,i)=>span.classList.toggle('active',index===i));
    const image=new Image();image.alt='';image.className='reel';image.src=`./${shots[index][1]}.jpg`;
    image.onanimationend=()=>{if(!root.hidden&&image===frame)next()};
    image.onload=()=>{if(frame===image)root.querySelectorAll('.reel').forEach(old=>{if(old!==image)old.remove()})};
    root.querySelector('.lobby-shade').before(image);frame=image;
  }
  function next(){index=(index+1)%shots.length;cut()}
  $('pauseTour').onclick=()=>{paused=!paused;toggle()};$('nextTour').onclick=next;
  toggle();cut();
}
