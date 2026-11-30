import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {liveJournalRouter} from '../server/live.js';

test('GET /api/live/journal returns last 50 parsed lines; bad lines skipped; empty ok',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'live-j-'));
 const file=path.join(dir,'j.jsonl');
 writeFileSync(file,'\nnot json\n{"role":"child","text":"我看见燕子"}\n{"role":"moss","text":"好眼睛，接着说"}\n{"role":"session","reason":"max_minutes"}\n');
 const app=express();app.use('/api/live',liveJournalRouter(file));
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const port=server.address().port;
 const r=await fetch(`http://127.0.0.1:${port}/api/live/journal`);
 const d=await r.json();
 assert.equal(r.status,200);
 assert.equal(d.entries.length,3);
 assert.equal(d.entries[0].role,'child');
 assert.equal(d.entries[1].text,'好眼睛，接着说');
 // 空文件 → 空态
 writeFileSync(file,'');
 const r2=await fetch(`http://127.0.0.1:${port}/api/live/journal`);
 const d2=await r2.json();
 assert.equal(r2.status,200);
 assert.equal(d2.entries.length,0);
 server.close();
 rmSync(dir,{recursive:true,force:true});
});
