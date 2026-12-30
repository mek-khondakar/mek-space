"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),M=require("../migration.js");
class Storage{constructor(x={}){this.m=new Map(Object.entries(x).map(([k,v])=>[k,JSON.stringify(v)]))}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
const legacy={
 'mek-new-tab-v3':{shortcuts:[{id:'default-0',category:'ai',name:'ChatGPT',url:'https://chatgpt.com/',shape:'hexagon'}],settings:{name:'Emran',language:'bn',theme:'dark',clockFont:'analog',clockFormat:'24',background:'forest',openMode:'same',widgets:['weather','tasks','notes','focus','calendar','reminders'],reminders:[{id:'alarm-1',title:'Study',at:99999999}]}},
 'mek-widgets-v2':{tasks:[{id:'1',text:'Read',done:true}],note:'<hello>\nBangla',noteRecovery:['old'],timer:{duration:25,remaining:500,end:99999999}},
 'mek-calendar-events-v1':[{id:'one',title:'Study',date:'2026-12-31',time:'09:00'}],
 'mek-journey-v1':{name:'Exam',start:100,target:200},
 'mek-weather-location-v3':{name:'Dhaka',latitude:23.8,longitude:90.4},
 'mek-recent-search-v1':['weather Dhaka']
};
test("migration retains existing choices, history, user data and original keys; idempotent",()=>{
 let s=new Storage(legacy);M.migrate(s);let c=M.read(s,'mekfull-preview'),p=M.read(s,'mek-looks'),d=M.read(s,'mekLab14');
 assert.equal(c.lang,'bn');assert.equal(c.custom[0].url,'https://chatgpt.com/');assert.equal(c.single['default-0'],'hexagon');assert.equal(c.clock,'Analog');assert.equal(c.h24,true);assert.deepEqual(c.recent,['weather Dhaka']);assert.equal(p.person,'Emran');assert.equal(p.wall,11);
 assert.equal(d.tasks[0].name,'Read');assert.ok(d.notes[0].text.startsWith('&#60;'));assert.equal(d.alarms[0].name,'Study');assert.equal(d.goals[0].end,200);assert.equal(d.place[0],'Dhaka');assert.equal(M.read(s,'labfocus').session.left,500000);assert.equal(M.read(s,'lab-cal')[0].title,'Study');
 for(const [k,v] of Object.entries(legacy))assert.deepEqual(M.read(s,k),v);
 p.person='Updated';s.setItem('mek-looks',JSON.stringify(p));M.migrate(s);assert.equal(M.read(s,'mek-looks').person,'Updated');
});
test("backup validation rejects invalid records and filters unsafe URL schemes",()=>{
 let s=new Storage(legacy);M.migrate(s);let b=M.backup(s),out=M.validated(b);assert.ok(out['mekLab14']);assert.equal(M.url('javascript:alert(1)'),null);assert.equal(M.url('https://user:pass@example.com'),null);
 b.data.mekLab14.notes[0].color='"><script>';assert.throws(()=>M.validated(b),/Invalid note/);
});
test("restore is atomic when storage quota is exceeded",()=>{
 let s=new Storage({'mekfull-preview':{lang:'en'},'mek-looks':{person:'Before'}});let before=new Map(s.m),set=s.setItem.bind(s),failed=false;s.setItem=(k,v)=>{if(k==='mek-looks'&&!failed){failed=true;throw Error('quota')}set(k,v)};
 assert.throws(()=>M.restore(s,{'mekfull-preview':{lang:'bn'},'mek-looks':{person:'After'}}));assert.deepEqual(s.m,before);
});
