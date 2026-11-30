import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const script='scripts/board-m23-preflight.sh';
const run=(args=[],locale)=>spawnSync('bash',[script,...args],{encoding:'utf8',env:locale?{...process.env,LC_ALL:locale}:process.env});

test('写板预检拒绝缺省或未核实串口，不自动选择14301',()=>{
 for(const args of [[],['/dev/cu.usbmodem14301'],['/dev/cu.usbmodem99999']]){
  const result=run(args);assert.notEqual(result.status,0,args.join(' '));
  assert.ok(!result.stdout.includes('预检通过'));
 }
 const source=readFileSync(script,'utf8');
 assert.match(source,/\/dev\/cu\.usbmodem14401/);
 assert.doesNotMatch(source,/run\s+-t\s+upload|write_flash|LittleFS\.format|^\s*(?!#).*repack/m);
});

test('已连接目标只读预检列出app0且固件新于本轮源码',t=>{
 if(!existsSync('/dev/cu.usbmodem14401')){t.skip('目标板当前未连接');return;}
 for(const locale of ['C','en_US.UTF-8']){
  const result=run(['/dev/cu.usbmodem14401'],locale);
  assert.equal(result.status,0,`${locale}: ${result.stderr}${result.stdout}`);
  assert.match(result.stdout,/app0/);
  assert.match(result.stdout,/0x10000/);
  assert.match(result.stdout,/预检通过/);
  assert.match(result.stdout,/outbox\/WAV.*仍需|outbox\/WAV.*基线/);
 }
});

test('烧录入口不再默认选第一个usbmodem，无参数必须停止',()=>{
 const source=readFileSync('scripts/board-flash.sh','utf8');
 assert.match(source,/PORT="\$\{1:-\}"/);
 assert.doesNotMatch(source,/ls \/dev\/cu\.usbmodem|head -1/);
 assert.match(source,/未找到板子串口|必须显式指定/);
 assert.match(source,/\$PORT" = "\/dev\/cu\.usbmodem14401/);
});
