export const STORY_DURATION=8000;

export function phaseForTime(ms){
  if(ms<1600)return 'COLD';
  if(ms<3200)return 'ZIPPER';
  if(ms<5000)return 'HANDS';
  if(ms<STORY_DURATION)return 'MOUNTAIN';
  return 'REPLAY';
}

export function createBootState(){return {phase:'IDLE',storyTime:0,reboundTime:0,zipperOpen:false,soundOn:false};}
export function pressLock(s){return s.phase==='IDLE'?{...s,phase:'PRESSED',reboundTime:0}:s;}
export function releaseLock(s){return s.phase==='PRESSED'?{...s,phase:'REBOUND',reboundTime:0}:s;}

export function openZipper(s,dragDistance=0,clicked=false){
  if(!['STORY','ZIPPER'].includes(s.phase)||s.storyTime<1600||s.storyTime>=3200)return s;
  return (clicked||dragDistance>=80)?{...s,zipperOpen:true}:s;
}

export function tickStory(s,dt){
  if(s.phase==='REBOUND'){
    const reboundTime=s.reboundTime+dt;
    if(reboundTime<450)return {...s,reboundTime};
    return {...s,phase:'STORY',storyTime:reboundTime-450,reboundTime:0};
  }
  if(!['STORY','COLD','ZIPPER','HANDS','MOUNTAIN'].includes(s.phase))return s;
  const storyTime=Math.min(s.storyTime+dt,STORY_DURATION);
  return {...s,storyTime,phase:phaseForTime(storyTime)};
}

export function restart(s){return {...createBootState(),soundOn:s.soundOn};}
