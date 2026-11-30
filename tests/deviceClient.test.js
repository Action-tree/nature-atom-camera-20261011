import {test} from 'node:test';import assert from 'node:assert/strict';
import {syncDevice} from '../src/deviceClient.js';
const pack={schema:'nature-atom.task.v1',id:'p',region:{city:'当前探索'},pages:[1,2,3].map(id=>({id:String(id),title:'页',body:'内容'}))};
test('syncDevice 队列有效时 repack，不重复 resume',async()=>{
 const calls=[];const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{calls.push(url);return{ok:true,json:async()=>({taskId:'p'})};};
 try{await syncDevice('a'.repeat(32),pack);assert.deepEqual(calls,['/api/device/'+'a'.repeat(32)+'/repack']);}finally{globalThis.fetch=old;}
});
test('syncDevice 队列过期时用同 code resume',async()=>{
 const calls=[];const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{calls.push(url);return url.endsWith('/repack')?{ok:false,status:404,json:async()=>({})}:{ok:true,status:200,json:async()=>({taskId:'p',code:'a'.repeat(32)})};};
 try{await syncDevice('a'.repeat(32),pack);assert.deepEqual(calls,['/api/device/'+'a'.repeat(32)+'/repack','/api/device/'+'a'.repeat(32)+'/resume']);}finally{globalThis.fetch=old;}
});
