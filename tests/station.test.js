import test from 'node:test';
import assert from 'node:assert/strict';
import {dayOfYear,solarDeclination,daylightHours,seasonName,stationBlock,sunNow,STATION_TASKS} from '../src/station.js';

test('dayOfYear counts local calendar days',()=>{
 assert.equal(dayOfYear(new Date(2026,0,1)),1);
 assert.equal(dayOfYear(new Date(2026,11,31)),365);
 assert.equal(dayOfYear(new Date(2024,11,31)),366);
});

test('solar declination peaks at solstices',()=>{
 assert.ok(Math.abs(solarDeclination(dayOfYear(new Date(2026,5,21)))-23.44)<0.2);
 assert.ok(Math.abs(solarDeclination(dayOfYear(new Date(2026,11,21)))+23.44)<0.2);
 assert.ok(Math.abs(solarDeclination(dayOfYear(new Date(2026,2,20))))<1.2);
});

test('daylight at 30N matches solstice/equinox reality',()=>{
 const jun=daylightHours(30,dayOfYear(new Date(2026,5,21)));
 const dec=daylightHours(30,dayOfYear(new Date(2026,11,21)));
 const mar=daylightHours(30,dayOfYear(new Date(2026,2,20)));
 assert.ok(jun>13.5&&jun<14.5,'june '+jun);
 assert.ok(dec>9.5&&dec<10.5,'dec '+dec);
 assert.ok(mar>11.7&&mar<12.3,'mar '+mar);
});

test('polar circles get midnight sun and polar night',()=>{
 assert.equal(daylightHours(70,dayOfYear(new Date(2026,5,21))),24);
 assert.equal(daylightHours(70,dayOfYear(new Date(2026,11,21))),0);
 assert.equal(daylightHours(-70,dayOfYear(new Date(2026,5,21))),0);
 assert.equal(daylightHours(-70,dayOfYear(new Date(2026,11,21))),24);
});

test('daylight grows monotonically from winter to summer solstice at 30N',()=>{
 let prev=0;
 for(let m=11;m<=17;m++){
  const d=new Date(2026,m%12,21);if(m>=12)d.setFullYear(2027);
  const h=daylightHours(30,dayOfYear(d));
  assert.ok(h>=prev-0.05,`month ${m} ${h} < ${prev}`);prev=h;
 }
});

test('season flips across hemispheres',()=>{
 assert.equal(seasonName(30,7),'summer');
 assert.equal(seasonName(-30,7),'winter');
 assert.equal(seasonName(-30,1),'summer');
 assert.equal(seasonName(30,1),'winter');
 assert.equal(seasonName(30,4),'spring');
 assert.equal(seasonName(-30,4),'autumn');
 assert.equal(seasonName(30,10),'autumn');
 assert.equal(seasonName(-30,10),'spring');
});

test('stationBlock is deterministic and carries today light + task',()=>{
 const d=new Date(2026,10,18,9,30);
 const a=stationBlock(d,30),b=stationBlock(d,30);
 assert.deepEqual(a,b);
 assert.equal(a.season,'autumn');
 assert.equal(a.dateLabel,'11 月 18 日');
 assert.ok(a.task.title.includes('秋窗'));
 assert.ok(a.daylight>9&&a.daylight<12);
 assert.ok(a.sunrise<a.sunset);
 assert.ok(a.lightNote.includes('白昼'));
});

test('lightNote adapts to long and short days',()=>{
 assert.ok(stationBlock(new Date(2026,5,21),30).lightNote.includes('傍晚'));
 assert.ok(stationBlock(new Date(2026,11,21),30).lightNote.includes('中午'));
});

test('sunNow places the sun on today arc',()=>{
 const d=new Date(2026,10,18,12,0);
 const block=stationBlock(d,30);
 const noon=sunNow(d,block);
 assert.ok(noon.up);
 assert.ok(Math.abs(noon.frac-0.5)<0.03,'frac '+noon.frac);
 const night=sunNow(new Date(2026,10,18,2,0),block);
 assert.equal(night.up,false);
 assert.ok(night.frac>=0&&night.frac<=1);
 const polar=stationBlock(new Date(2026,5,21),70);
 assert.equal(sunNow(new Date(2026,5,21,3,0),polar).frac>=0,true);
});

test('every season task is a complete observation prompt',()=>{
 for(const k of ['spring','summer','autumn','winter']){
  const t=STATION_TASKS[k];
  assert.ok(t.title.length>3&&t.body.length>20);
  assert.ok(t.question.endsWith('？'));
 }
});