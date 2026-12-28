import './interface.js?v=1225hud';
import '../youfang.js?v=1225c';
import {account,connect} from './commons.js?v=client1';
import {levels} from './quality.js?v=1228fast';
import {lobby} from './lobby.js?v=1225land';
import {gameClock,watchGameClock,times,weatherLabels,SCHEDULE_PRESETS,setGameMinute} from './world-time.js?v=1224g';

const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const QUALITY_KEY='xc:quality:v2';
const isMobileLike=(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)||window.innerWidth<820;
function resolveInitialGrade(){
  if(params.has('lite'))return 0;
  if(/^[0-3]$/.test(params.get('q')))return +params.get('q');
  try{
    const saved=localStorage.getItem(QUALITY_KEY);
    if(/^[0-3]$/.test(saved))return +saved;
  }catch{}
  return isMobileLike?0:1;
}
let grade=resolveInitialGrade();
const CLASSROOM_MODE_KEY='xc:classroomMode:v1';
function getSavedClassroomMode(){
  const p=params.get('rooms');
  if(p==='open'||p==='portal')return p;
  try{return localStorage.getItem(CLASSROOM_MODE_KEY)==='open'?'open':'portal'}catch{return 'portal'}
}
const presence=document.createElement('span');presence.setAttribute('data-live','');presence.textContent='单机探索';
$('lightPanel').querySelector('[data-account]').lastChild.replaceWith(presence);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();

const lobbyPerfBtns=$('lobbyPerfBtns'),lobbyPerfSize=$('lobbyPerfSize'),lobbyPerfHint=$('lobbyPerfHint');
function syncQualityUi(){
  const cur=levels[grade]||levels[0];
  $('qualityLabel').textContent=cur.name;
  if(lobbyPerfSize)lobbyPerfSize.textContent=cur.size||'';
  if(lobbyPerfHint)lobbyPerfHint.textContent=cur.tag||'';
  for(const [i,b] of [...$('tier').children].entries())b.ariaPressed=String(i===grade);
  if(lobbyPerfBtns){
    for(const [i,b] of [...lobbyPerfBtns.children].entries())b.ariaPressed=String(i===grade);
  }
}
for(const [i,t] of levels.entries()){
  const button=document.createElement('button');button.textContent=t.name;button.ariaPressed=String(i===grade);
  button.onclick=()=>{
    try{localStorage.setItem(QUALITY_KEY,String(i))}catch{}
    if(grade===i)return $('lightPanel').close();
    if(!launch){
      grade=i;syncQualityUi();return $('lightPanel').close();
    }
    const url=new URL(location.href);url.searchParams.delete('lite');url.searchParams.set('q',i);location.assign(url.href);
  };
  $('tier').append(button);
  if(lobbyPerfBtns){
    const lb=document.createElement('button');
    lb.type='button';
    lb.textContent=t.name;
    lb.ariaPressed=String(i===grade);
    lb.onclick=()=>{
      grade=i;
      try{localStorage.setItem(QUALITY_KEY,String(i))}catch{}
      syncQualityUi();
    };
    lobbyPerfBtns.append(lb);
  }
}
syncQualityUi();

// Game-time driven lighting & weather (3 real seconds = 1 game minute), with optional URL/manual overrides.
let lightMode=Object.hasOwn(times,params.get('light'))?params.get('light'):'auto';
let weatherMode=Object.hasOwn(weatherLabels,params.get('weather'))?params.get('weather'):'auto';
const initClock=gameClock();
const lighting={
  phase:lightMode==='auto'?initClock.phase:lightMode,
  weather:weatherMode==='auto'?initClock.weather:weatherMode,
  clock:initClock,
};
document.body.dataset.phase=lighting.phase;

const timeControl=$('timeMode'),weatherControl=$('weatherMode'),presetWrap=$('schedulePresets');
if(timeControl){
  for(const [value,label] of Object.entries(times))timeControl.add(new Option(label,value));
  timeControl.value=lightMode;
  timeControl.onchange=()=>{
    lightMode=timeControl.value;
    const next=new URL(location.href);
    if(lightMode==='auto')next.searchParams.delete('light');else next.searchParams.set('light',lightMode);
    history.replaceState(null,'',next);
    syncAtmosphere(gameClock(),true);
  };
}
if(weatherControl){
  for(const [value,label] of Object.entries(weatherLabels))weatherControl.add(new Option(label,value));
  weatherControl.value=weatherMode;
  weatherControl.onchange=()=>{
    weatherMode=weatherControl.value;
    const next=new URL(location.href);
    if(weatherMode==='auto')next.searchParams.delete('weather');else next.searchParams.set('weather',weatherMode);
    history.replaceState(null,'',next);
    syncAtmosphere(gameClock(),true);
  };
}
const presetButtons=[];
if(presetWrap){
  for(const preset of SCHEDULE_PRESETS){
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=preset.label;
    btn.onclick=()=>{setGameMinute(preset.minute)};
    presetWrap.append(btn);
    presetButtons.push([preset,btn]);
  }
}

let lastPhase='',lastWeather='',lastMinute=-1;
function syncAtmosphere(state,force=false){
  const phase=lightMode==='auto'?state.phase:lightMode;
  const weather=weatherMode==='auto'?state.weather:weatherMode;
  lighting.phase=phase;
  lighting.weather=weather;
  lighting.clock=state;
  document.body.dataset.phase=phase;
  if($('weatherStatus'))$('weatherStatus').textContent=weatherLabels[weather]||weather;
  for(const [preset,btn] of presetButtons){
    const active=state.minuteOfDay>=preset.minute&&state.minuteOfDay<preset.minute+40;
    btn.ariaPressed=String(active);
  }
  if(force||phase!==lastPhase||weather!==lastWeather){
    lastPhase=phase;lastWeather=weather;
    lighting.change?.(phase,weather,state);
  }
  if(force||state.minuteOfDay!==lastMinute){
    lastMinute=state.minuteOfDay;
    lighting.onTick?.(state);
  }
}
watchGameClock(state=>syncAtmosphere(state,false));

let launch;
async function start(mode,style,resume,npcTone,chosenClassroomMode){
  const roomMode=chosenClassroomMode==='open'||chosenClassroomMode==='portal'?chosenClassroomMode:getSavedClassroomMode();
  const tierName=(levels[grade]||levels[0]).name;
  const progress=msg=>{$('loadtext').textContent=$('enterLabel').textContent=`[${tierName}] ${msg}`};
  $('loading').hidden=false;
  progress(roomMode==='open'?'正在准备全开放教室与校园资源…':'准备载入校园…');
  const {build}=await import('./campus.js?v=1228fast');
  launch??=await build(grade,lighting,progress,roomMode);
  progress('准备进入…');
  await launch(mode,style,resume,npcTone);
  $('loading').hidden=true;
  $('lobby').querySelectorAll('.reel').forEach(el=>el.remove());
}
// The sole auto-entry is a short-lived quality reload for this exact visit.
async function open(){
  let resume;
  try{
    const key='xc/lake/return',raw=sessionStorage.getItem(key);sessionStorage.removeItem(key);
    if(raw)resume=JSON.parse(raw);
  }catch{}
  if(resume?.[0]===location.href&&['solo','online'].includes(resume[11])&&Date.now()-resume[14]<120000){
    if(resume[11]==='solo'||await connect()===resume[13]&&account){
      const {outfit}=await import('./students/rig.js?v=1225sky');
      await start(resume[11],Object.freeze(outfit(resume[12])),resume,resume[15]);return;
    }
  }
  lobby(start);$('lobby').hidden=false;$('loading').hidden=true;
}
open().catch(e=>{console.error(e);$('loadtext').textContent='校园加载失败，请刷新或返回主菜单。';document.querySelector('.loader').hidden=true});
