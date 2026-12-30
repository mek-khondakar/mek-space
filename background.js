"use strict";
// All browser-level reminder data stays local. Notifications are opt-in.
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
 if(sender.id!==chrome.runtime.id||message?.type!=="mek-reminders"||!Array.isArray(message.reminders))return;
 (async()=>{const reminders=message.reminders.filter(r=>r&&typeof r.id==="string"&&typeof r.title==="string"&&Number.isFinite(r.at)&&!r.done).slice(0,50);await chrome.storage.local.set({"mek-reminders-native":reminders});const alarms=await chrome.alarms.getAll();await Promise.all(alarms.filter(a=>a.name.startsWith("mek-reminder:")).map(a=>chrome.alarms.clear(a.name)));const data=await chrome.storage.local.get("mek-reminders-delivered"),delivered=new Set(data["mek-reminders-delivered"]||[]);for(const r of reminders){const key=r.id+":"+r.at;if(!delivered.has(key))await chrome.alarms.create("mek-reminder:"+key,{when:Math.max(Date.now()+1000,r.at)});}respond({ok:true});})().catch(()=>respond({ok:false}));return true;
});
chrome.alarms.onAlarm.addListener(async alarm=>{if(!alarm.name.startsWith("mek-reminder:"))return;try{if(!await chrome.permissions.contains({permissions:["notifications"]}))return;const key=alarm.name.slice(13),data=await chrome.storage.local.get(["mek-reminders-native","mek-reminders-delivered"]),list=data["mek-reminders-native"]||[],delivered=data["mek-reminders-delivered"]||[],r=list.find(r=>r.id+":"+r.at===key);if(!r||delivered.includes(key))return;await chrome.notifications.create("mek-"+key,{type:"basic",iconUrl:"icons/128.png",title:"MEK Space · Reminder",message:r.title});await chrome.storage.local.set({"mek-reminders-delivered":[...delivered,key].slice(-500)});}catch{}});

// Native commands can only come from our own dashboard. Paths and URLs are never
// supplied by the extension. The host downloads and verifies the signed package.
let updating=false;
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg?.type!=="mek-windows" || sender.id!==chrome.runtime.id ||
    sender.url?.split(/[?#]/)[0]!==chrome.runtime.getURL("index.html") ||
    !["status","update"].includes(msg.action) ||
    typeof msg.version!=="string" || !/^\d{1,5}(?:\.\d{1,5}){2,3}$/.test(msg.version))return;
 if(updating){reply({ok:false,code:"busy"});return;}
 const installing=msg.action==="update";
 updating=true;
 (async()=>{
   try{
     if(!await chrome.permissions.contains({permissions:["nativeMessaging"]}))throw Error();
     const result=await chrome.runtime.sendNativeMessage("com.mekkhondakar.mekspace",{
       action:msg.action,version:msg.version
     });
     if(result?.ok && installing && result.version===msg.version){
       // Queue reload before replying so a closed tab cannot interrupt activation.
       setTimeout(()=>chrome.runtime.reload(),550);
     }else updating=false;
     reply(result||{ok:false,code:"setup"});
   }catch{updating=false;reply({ok:false,code:"setup"});}
 })();
 return true;
});
