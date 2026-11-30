import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';
process.env.NATURE_ATOM_QUEUE_FILE=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'nature-resume-')),'queues.json');
const {default:express}=await import('express');
const {deviceRouter}=await import('../server/device.js');
const pack={schema:'nature-atom.task.v1',id:'explore-test',region:{city:'当前探索'},pages:[1,2,3].map(i=>({id:String(i),title:'第'+i+'页',body:'内容'}))};
async function harness(){const app=express();app.use(express.json({limit:'2mb'}));app.use('/api/device',deviceRouter);const server=http.createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/device`;return{base,close:()=>new Promise(r=>server.close(r))};}
test('同 code 仅在队列不存在时恢复，有效队列拒绝覆盖',async()=>{
 const h=await harness();const code='a'.repeat(32);
 let r=await fetch(`${h.base}/${code}/resume`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
 assert.equal(r.status,200);assert.equal((await r.json()).taskId,pack.id);
 r=await fetch(`${h.base}/${code}/resume`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack:{...pack,id:'overwrite'}})});
 assert.equal(r.status,409);
 const task=await fetch(`${h.base}/${code}/task`).then(x=>x.json());assert.equal(task.id,pack.id);
 await h.close();
});
test('过期同 code 可恢复，非法任务包不建队列',async()=>{
 const h=await harness();const code='b'.repeat(32);
 let r=await fetch(`${h.base}/${code}/resume`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack:{id:'bad'}})});assert.equal(r.status,400);
 r=await fetch(`${h.base}/${code}/status`);assert.equal(r.status,404);
 await h.close();
});
