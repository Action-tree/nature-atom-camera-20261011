import {createBootState,pressLock,releaseLock,openZipper,tickStory,restart} from './logic.js';
import {NatureAudio,haptic} from './audio.js';
import {createScene} from './scene.js';

const app=document.querySelector('#app');
const canvas=document.querySelector('#world');
const lock=document.querySelector('#carabiner');
const zipper=document.querySelector('#zipper');
const copy=document.querySelector('#copy');
const sound=document.querySelector('#sound');
const replay=document.querySelector('#replay');
const share=document.querySelector('#share');
const shareStatus=document.querySelector('#share-status');
const fallback=document.querySelector('#fallback');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const quality=navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4?'medium':'high';

let state=createBootState();
const audio=new NatureAudio();
let world;
try{
  world=createScene(canvas,quality,reducedMotion);
}catch{
  fallback.hidden=false;
  lock.hidden=true;
  sound.hidden=true;
  copy.textContent='当前浏览器无法启动 WebGL。请开启硬件加速后重试。';
  copy.dataset.kind='boot';
}

const copyFor=phase=>({
  IDLE:'按住主锁 · 松手出发',
  PRESSED:'松开，出发',
  COLD:'噗！',
  ZIPPER:'呼～丘',
  HANDS:'粗糙手摩擦的声音',
  MOUNTAIN:'尼泊尔 · ABC 营地',
  REPLAY:'尼泊尔 · ABC 营地'
}[phase]||'');
const kindFor=phase=>(
  ['IDLE','REBOUND'].includes(phase)?'boot':
  phase==='PRESSED'?'pressed':
  phase==='COLD'?'cold':
  phase==='ZIPPER'?'zipper':
  phase==='HANDS'?'hands':
  ['MOUNTAIN','REPLAY'].includes(phase)?'mountain':'boot'
);
const moodForPhase=phase=>(
  ['MOUNTAIN','REPLAY'].includes(phase)?'mountain':
  phase==='HANDS'?'hands':
  phase==='ZIPPER'?'zipper':
  phase==='COLD'?'cold':'idle'
);

function syncSound(){
  sound.textContent=audio.on?'声音开':'声音关';
  sound.setAttribute('aria-pressed',String(audio.on));
}

function paint(){
  app.dataset.phase=state.phase;
  const text=copyFor(state.phase);
  if(copy.textContent!==text)copy.textContent=text;
  copy.dataset.kind=kindFor(state.phase);
  lock.hidden=!['IDLE','PRESSED','REBOUND'].includes(state.phase);
  zipper.hidden=state.phase!=='ZIPPER';
  zipper.dataset.open=String(state.zipperOpen);
  replay.hidden=state.phase!=='REPLAY';
  share.hidden=state.phase!=='REPLAY';
  shareStatus.hidden=state.phase!=='REPLAY'||!shareStatus.textContent;
}

function unlockAudio(){
  audio.unlock().then(()=>{
    syncSound();
    audio.setMood(moodForPhase(state.phase));
  });
}

function press(){
  if(state.phase!=='IDLE')return;
  haptic('press');
  unlockAudio();
  state=pressLock(state);
  paint();
}

function release(){
  if(state.phase!=='PRESSED')return;
  haptic('release');
  state=releaseLock(state);
  audio.play('lock');
  paint();
}

lock.addEventListener('pointerdown',event=>{
  if(event.button!==undefined&&event.button!==0)return;
  event.preventDefault();
  lock.setPointerCapture?.(event.pointerId);
  press();
});
lock.addEventListener('pointerup',release);
lock.addEventListener('pointercancel',release);
lock.addEventListener('keydown',event=>{
  if((event.key===' '||event.key==='Enter')&&!event.repeat){
    event.preventDefault();
    press();
  }
});
lock.addEventListener('keyup',event=>{
  if(event.key===' '||event.key==='Enter'){
    event.preventDefault();
    release();
  }
});

let zipperStart=null;
function resetZipperDrag(){
  zipperStart=null;
  zipper.dataset.dragging='false';
  zipper.style.setProperty('--pull-travel','0px');
}
function tryOpenZipper(distance=0,clicked=false){
  const wasOpen=state.zipperOpen;
  state=openZipper(state,distance,clicked);
  if(!wasOpen&&state.zipperOpen){
    haptic('zipper');
    audio.play('zipper');
    window.setTimeout(()=>audio.play('wind'),140);
  }
  paint();
}

zipper.addEventListener('pointerdown',event=>{
  if(event.button!==undefined&&event.button!==0)return;
  zipperStart=event.clientY;
  zipper.dataset.dragging='true';
  zipper.style.setProperty('--pull-travel','0px');
  zipper.setPointerCapture?.(event.pointerId);
});
zipper.addEventListener('pointermove',event=>{
  if(zipperStart===null)return;
  const distance=Math.max(0,zipperStart-event.clientY);
  zipper.style.setProperty('--pull-travel',`${Math.min(distance,120)}px`);
  if(distance>=80)tryOpenZipper(distance,false);
});
zipper.addEventListener('pointerup',event=>{
  const distance=zipperStart===null?0:zipperStart-event.clientY;
  tryOpenZipper(distance,false);
  resetZipperDrag();
});
zipper.addEventListener('pointercancel',resetZipperDrag);
zipper.addEventListener('click',()=>tryOpenZipper(0,true));
zipper.addEventListener('keydown',event=>{
  if(event.key==='ArrowUp'||event.key==='Enter'||event.key===' '){
    event.preventDefault();
    tryOpenZipper(0,true);
  }
});

sound.addEventListener('click',async()=>{
  if(!audio.ctx){
    const unlocked=await audio.unlock();
    if(!unlocked){
      sound.textContent='声音不可用';
      return;
    }
    audio.setMood(moodForPhase(state.phase));
  }else{
    audio.setEnabled(!audio.on);
  }
  syncSound();
});

replay.addEventListener('click',()=>{
  state=restart(state);
  lastPhase=state.phase;
  phaseStarted=performance.now();
  autoOpened=false;
  shareStatus.textContent='';
  audio.setMood('idle');
  paint();
});

function createShareFile(){
  const clone=document.documentElement.cloneNode(true);
  if(clone.querySelector('script[src],link[rel="stylesheet"][href]')){
    throw new Error('请打开构建后的单文件版本再分享');
  }
  const appClone=clone.querySelector('#app');
  const lockClone=clone.querySelector('#carabiner');
  const zipperClone=clone.querySelector('#zipper');
  const replayClone=clone.querySelector('#replay');
  const shareClone=clone.querySelector('#share');
  const statusClone=clone.querySelector('#share-status');
  const soundClone=clone.querySelector('#sound');
  const copyClone=clone.querySelector('#copy');
  const canvasClone=clone.querySelector('#world');
  appClone.dataset.phase='boot';
  lockClone.hidden=false;
  zipperClone.hidden=true;
  zipperClone.dataset.open='false';
  replayClone.hidden=true;
  shareClone.hidden=true;
  shareClone.disabled=false;
  statusClone.hidden=true;
  statusClone.textContent='';
  clone.querySelector('#fallback').hidden=true;
  soundClone.hidden=false;
  soundClone.textContent='声音关';
  soundClone.setAttribute('aria-pressed','false');
  copyClone.textContent='';
  copyClone.dataset.kind='boot';
  canvasClone.removeAttribute('data-ready');
  canvasClone.removeAttribute('width');
  canvasClone.removeAttribute('height');
  clone.removeAttribute('data-ready');
  return new File(
    [`<!doctype html>\n${clone.outerHTML}`],
    'nature-atom-alpine-boot.html',
    {type:'text/html;charset=utf-8'}
  );
}

function downloadShare(file){
  const url=URL.createObjectURL(file);
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=file.name;
  anchor.style.display='none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function setShareStatus(message){
  shareStatus.textContent=message;
  shareStatus.hidden=!message;
}

share.addEventListener('click',async()=>{
  if(share.disabled)return;
  share.disabled=true;
  setShareStatus('正在准备离线文件…');
  try{
    const file=createShareFile();
    const canShare=typeof navigator.share==='function'&&(
      typeof navigator.canShare!=='function'||navigator.canShare({files:[file]})
    );
    if(canShare){
      try{
        await navigator.share({
          title:'自然原子 · 高山开机',
          text:'按住主锁，跟随风声上山。声音与触感由设备实时生成。',
          files:[file]
        });
        setShareStatus('已打开系统分享');
        return;
      }catch(error){
        if(error.name==='AbortError'){
          setShareStatus('');
          return;
        }
      }
    }
    downloadShare(file);
    setShareStatus('已保存离线 HTML，可直接发送');
  }catch(error){
    setShareStatus(error instanceof Error?error.message:'保存失败，请重试');
  }finally{
    share.disabled=false;
    paint();
  }
});

let lastPhase=state.phase;
let phaseStarted=performance.now();
let autoOpened=false;
let last=performance.now();

function enterPhase(phase,time){
  if(phase===lastPhase)return;
  lastPhase=phase;
  phaseStarted=time;
  audio.setMood(moodForPhase(phase));
  if(phase==='ZIPPER')autoOpened=false;
  if(phase==='COLD')audio.play('breath');
  if(phase==='HANDS'){
    audio.play('rub');
    window.setTimeout(()=>audio.play('breath'),180);
  }
  if(phase==='MOUNTAIN')audio.play('mountain');
  if(phase==='MOUNTAIN'||phase==='REPLAY')audio.play('wind');
}

function frame(time){
  const dt=document.hidden?0:Math.min(time-last,250);
  last=time;
  state=tickStory(state,dt);
  enterPhase(state.phase,time);
  if(state.phase==='ZIPPER'&&!state.zipperOpen&&!autoOpened&&time-phaseStarted>1400){
    autoOpened=true;
    tryOpenZipper(0,true);
  }
  paint();
  world?.render(state,time);
  document.documentElement.dataset.ready='true';
  requestAnimationFrame(frame);
}

paint();
syncSound();
if(world)requestAnimationFrame(frame);
