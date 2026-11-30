import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateSpeed,projectedHundred} from '../src/motionMath.js';
import {validateWav} from '../server/asr.js';
test('arm estimates remain estimates: cadence and assumed step, not gameSpeed',()=>{assert.equal(estimateSpeed(120),5.76);assert.equal(projectedHundred(5.76),62.5);assert.equal(estimateSpeed(0),0);assert.equal(projectedHundred(0),null);assert.equal(estimateSpeed(NaN),0);assert.equal(estimateSpeed(-4),0);assert.equal(estimateSpeed(1000),11.52);});
test('firmware WAV contract: 16kHz mono PCM16 passes, tampered sample rate fails',()=>{const pcm=Buffer.alloc(16000);const header=Buffer.alloc(44);header.write('RIFF',0);header.writeUInt32LE(36+pcm.length,4);header.write('WAVE',8);header.write('fmt ',12);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(16000,24);header.writeUInt32LE(32000,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);const wav=Buffer.concat([header,pcm]);assert.equal(validateWav(wav),true);wav.writeUInt32LE(44100,24);assert.equal(validateWav(wav),false);});
