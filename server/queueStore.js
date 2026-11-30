import {readFileSync,writeFileSync,mkdirSync,renameSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const DATA_FILE=process.env.NATURE_ATOM_QUEUE_FILE||join(dirname(fileURLToPath(import.meta.url)),'data','queues.json');
export const queues=loadQueues();
function loadQueues(){
 try{
  const raw=JSON.parse(readFileSync(DATA_FILE,'utf8'));const map=new Map();
  for(const [code,q] of Object.entries(raw)){
   if(q.audio)q.audio=new Map(q.audio.map(a=>[a.eventId,{...a,wav:a.wav?Buffer.from(a.wav,'base64'):null}]));
   map.set(code,q);
  }
  return map;
 }catch{return new Map();}
}
export function saveQueues(){
 const tmp=`${DATA_FILE}.${process.pid}.tmp`;
 try{
  mkdirSync(dirname(DATA_FILE),{recursive:true});
  const out={};for(const [code,q] of queues){out[code]={...q,audio:q.audio?[...q.audio.values()].map(a=>({...a,wav:a.wav?a.wav.toString('base64'):null})):undefined};}
  writeFileSync(tmp,JSON.stringify(out));renameSync(tmp,DATA_FILE);return true;
 }catch{try{rmSync(tmp,{force:true});}catch{}return false;}
}