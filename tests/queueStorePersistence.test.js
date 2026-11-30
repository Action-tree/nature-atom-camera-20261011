import test from 'node:test';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeFileSync,rmSync} from 'node:fs';
const parentFile=join(tmpdir(),`m23-queue-parent-file-${process.pid}`);
writeFileSync(parentFile,'not-a-directory');
process.env.NATURE_ATOM_QUEUE_FILE=join(parentFile,'queues.json');
const {saveQueues}=await import('../server/queueStore.js');

test('父路径为普通文件时保存只返回false，不让失败清理再次抛出',()=>{
 assert.doesNotThrow(()=>assert.equal(saveQueues(),false));
});

test.after(()=>rmSync(parentFile,{force:true}));
