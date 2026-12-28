"use strict";
// Shared storage schema: dashboard data, not transient weather responses.
const MekData=(()=>{
 const keys={widgets:"mek-widgets-v2",calendar:"mek-calendar-events-v1",journey:"mek-journey-v1",city:"mek-weather-location-v3",phrase:"mek-phrase-language"};
 const settingsKey="mek-new-tab-v3",cacheKey="mek-weather-cache-v3",durations=[15,25,50];
 const record=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const number=Number.isFinite, dateKey=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");return !isNaN(d)&&d.toISOString().slice(0,10)===s&&+s.slice(0,4)>=1900&&+s.slice(0,4)<=2100;};
 const unique=list=>new Set(list).size===list.length;
 const text=(x,max)=>typeof x==="string"&&x.length<=max;
 function check(ok){if(!ok)throw Error("Invalid widget data in backup.");}
 const defaultWidgets=()=>({tasks:[],note:"",noteRecovery:[],activity:{},timer:{duration:25,remaining:1500,end:null}});
 function widgets(d){
  if(d===null)return null;
  check(record(d)&&Array.isArray(d.tasks)&&d.tasks.length<=150&&text(d.note,10000));
  check(d.tasks.every(t=>record(t)&&text(t.id,100)&&t.id&&text(t.text,140)&&t.text.trim()&&typeof t.done==="boolean")&&unique(d.tasks.map(t=>t.id)));
  const activity=d.activity??{};check(record(activity)&&Object.keys(activity).length<=400);
  for(const [day,ids] of Object.entries(activity))check(dateKey(day)&&Array.isArray(ids)&&ids.length<=1000&&ids.every(id=>text(id,100)));
  const t=d.timer;check(record(t)&&durations.includes(t.duration)&&Number.isInteger(t.remaining)&&t.remaining>=0&&t.remaining<=t.duration*60&&(t.end===null||number(t.end)&&t.end>0));
  const recovery=d.noteRecovery??[];check(Array.isArray(recovery)&&recovery.length<=5&&recovery.every(n=>text(n,10000)));
  return {tasks:d.tasks.map(t=>({id:t.id,text:t.text,done:t.done})),note:d.note,noteRecovery:recovery.slice(),activity:Object.fromEntries(Object.entries(activity).map(([day,ids])=>[day,[...new Set(ids)]])),timer:{duration:t.duration,remaining:t.remaining,end:t.end}};
 }
 function calendar(d){if(d===null)return null;check(Array.isArray(d)&&d.length<=500&&d.every(e=>record(e)&&text(e.id,100)&&e.id&&dateKey(e.date)&&text(e.title,100)&&e.title.trim()&&typeof e.time==="string"&&(e.time===""||/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)))&&unique(d.map(e=>e.id)));return d.map(({id,date,title,time})=>({id,date,title,time}));}
 function journey(d){if(d===null)return null;check(record(d)&&text(d.name,48)&&d.name.trim()&&number(d.start)&&number(d.target)&&d.target>d.start&&Math.abs(d.target)<=8640000000000000&&Math.abs(d.start)<=8640000000000000);return {name:d.name,start:d.start,target:d.target};}
 function city(d){if(d===null)return null;check(record(d)&&text(d.name,200)&&d.name.trim()&&number(d.latitude)&&Math.abs(d.latitude)<=90&&number(d.longitude)&&Math.abs(d.longitude)<=180&&text(d.country??"",200));return {name:d.name,country:d.country??"",latitude:d.latitude,longitude:d.longitude};}
 function phrase(d){if(d===null)return null;check(["en","bn","es","fr","de"].includes(d));return d;}
 const validators={widgets,calendar,journey,city,phrase};
 function read(storage,key){const raw=storage.getItem(key);return raw===null?null:JSON.parse(raw);}
 function widgetRead(storage){try{return widgets(read(storage,keys.widgets))??defaultWidgets();}catch{return defaultWidgets();}}
 function snapshot(storage){return Object.fromEntries(Object.entries(keys).map(([name,key])=>[name,validators[name](name==="phrase"?storage.getItem(key):read(storage,key))]));}
 function validateBackup(raw,sanitize){check(record(raw));if(raw.format===undefined)return {settings:sanitize(raw),widgets:null,legacy:true};check(raw.format==="mek-space-backup"&&raw.version===1&&record(raw.data)&&record(raw.data.dashboard)&&record(raw.data.widgets));const data={};for(const name of Object.keys(keys)){check(Object.prototype.hasOwnProperty.call(raw.data.widgets,name));data[name]=validators[name](raw.data.widgets[name]);}return {settings:sanitize(raw.data.dashboard),widgets:data,legacy:false};}
 function exportBackup(storage,dashboard){return {format:"mek-space-backup",version:1,exportedAt:new Date().toISOString(),data:{dashboard,widgets:snapshot(storage)}};}
 // Validate everything before writing. If any write fails, restore previous values.
 function restore(storage,backup){const writes=[[settingsKey,JSON.stringify(backup.settings)]];if(!backup.legacy){for(const [name,key] of Object.entries(keys)){const v=backup.widgets[name];writes.push([key,v===null?null:name==="phrase"?v:JSON.stringify(v)]);}writes.push([cacheKey,null]);}const old=writes.map(([k])=>[k,storage.getItem(k)]),apply=([k,v])=>v===null?storage.removeItem(k):storage.setItem(k,v);try{for(const pair of writes)apply(pair);}catch(error){let failed=false;for(const pair of old)try{apply(pair);}catch{failed=true;}throw Error(failed?"Backup restore failed; some data could not be rolled back.":"Backup restore failed; previous data retained.");}}
 function updateJourney(previous,name,target,now){return journey({name,target,start:previous&&previous.target===target?previous.start:now});}
 function connection(online,unverified){return online===false?"Offline":unverified?"Connection unverified":"";}
 function noteEdit(latest,baseline,draft){const updated={...latest,note:draft};if(latest.note!==baseline&&latest.note!==draft){updated.noteRecovery=[latest.note,...latest.noteRecovery.filter(n=>n!==latest.note)].slice(0,5);}return updated;}
 return {keys,settingsKey,cacheKey,defaultWidgets,widgetRead,widgets,calendar,journey,city,phrase,snapshot,validateBackup,exportBackup,restore,updateJourney,connection,noteEdit};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=MekData;
