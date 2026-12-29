"use strict";
(function(){
 const CURRENT="4.3.0", ENDPOINT="https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json";
 const CHECK_INTERVAL=6*60*60*1000, SNOOZE=24*60*60*1000;
 const versionParts=v=>typeof v==="string"&&/^\d{1,5}\.\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(v)&&v.split(".").every(n=>Number(n)<=65535)?v.split(".").map(Number):null;
 function compare(a,b){
  const x=versionParts(a),y=versionParts(b);if(!x||!y)throw Error("Invalid version");
  for(let i=0;i<4;i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d);}
  return 0;
 }
 function validate(data){
  if(!data||!versionParts(data.version))throw Error("Invalid update manifest");
  const notes={};for(const lang of ["en","bn"]){const list=data.notes?.[lang];if(!Array.isArray(list)||list.length>8||!list.every(x=>typeof x==="string"&&x.length<=240))throw Error("Invalid release notes");notes[lang]=list;}
  return {version:data.version,notes};
 }
 function shouldNotify(version,snooze,now){return !snooze||snooze.version!==version||!Number.isFinite(snooze.until)||snooze.until<=now;}
 async function fetchUpdate(fetcher,url,timeout=10000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  try{const r=await fetcher(url,{cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});if(!r.ok)throw Error("Update unavailable");const raw=await r.text();if(raw.length>16000)throw Error("Invalid update manifest");return validate(JSON.parse(raw));}
  finally{clearTimeout(timer);}
 }
 if(typeof module==="object"&&module.exports){module.exports={CURRENT,compare,validate,shouldNotify,fetchUpdate};return;}
 const $=id=>document.getElementById(id), notice=$("updateNotice");
 const installed=location.protocol==="chrome-extension:"?(globalThis.chrome?.runtime?.getManifest?.()?.version||CURRENT):CURRENT;
 const url=location.protocol==="chrome-extension:"?ENDPOINT:new URL("update.json",location.href).href;
 const prefix="mek-space-update-",keyAuto=prefix+"auto",keySnooze=prefix+"snooze";
 function get(key){try{return localStorage.getItem(key);}catch{return null;}}
 function put(key,value){try{localStorage.setItem(key,value);}catch{}}
 function getSnooze(){try{return JSON.parse(get(keySnooze));}catch{return null;}}
 let auto=get(keyAuto)!=="off",snooze=getSnooze(),release=null,status="",pending=null,lastAttempt=0;
 $("updateInstalled").textContent="v"+installed;
 $("updateAuto").checked=auto;
 function list(id){const target=$(id);target.replaceChildren();for(const note of release?.notes[document.documentElement.lang==="bn"?"bn":"en"]||[]){const li=document.createElement("li");li.textContent=note;target.append(li);}}
 function render(){
  $("updateStatus").textContent=tr(status);$("updateCheck").disabled=Boolean(pending);
  $("updateSettingsRelease").hidden=!release;
  if(release){$("updateSettingsVersion").textContent="v"+installed+" → v"+release.version;$("updateVersion").textContent="v"+installed+" → v"+release.version;list("updateNotes");list("updateSettingsNotes");}
  notice.hidden=!(release&&auto&&shouldNotify(release.version,snooze,Date.now())&&!document.querySelector("dialog[open]")&&!document.hidden);
 }
 function later(){if(release){snooze={version:release.version,until:Date.now()+SNOOZE};put(keySnooze,JSON.stringify(snooze));}render();}
 async function check(manual=false){
  if(pending)return pending;
  if(!manual&&(!auto||document.hidden||Date.now()-lastAttempt<CHECK_INTERVAL))return;
  if(navigator.onLine===false){status="You are offline. Try again when connected.";render();return;}
  lastAttempt=Date.now();status="Checking for updates…";
  pending=fetchUpdate(window.fetch.bind(window),url).then(result=>{
   release=compare(result.version,installed)>0?result:null;
   status=release?"A new update is available!":"You are up to date.";
  }).catch(()=>{status="Could not check for updates. Try again.";}).finally(()=>{pending=null;render();});
  render();return pending;
 }
 $("updateCheck").addEventListener("click",()=>check(true));
 $("updateAuto").addEventListener("change",()=>{auto=$("updateAuto").checked;put(keyAuto,auto?"on":"off");if(auto){lastAttempt=0;check();}render();});
 $("updateDismiss").addEventListener("click",later);$("updateLater").addEventListener("click",later);
 for(const link of document.querySelectorAll(".update-download"))link.addEventListener("click",()=>{if(release)later();});
 document.addEventListener("mek-language",render);
 document.addEventListener("visibilitychange",()=>{render();if(!document.hidden)check();});
 window.addEventListener("online",()=>{lastAttempt=0;check();});
 window.addEventListener("storage",e=>{if(e.key===keyAuto||e.key===keySnooze||e.key===null){auto=get(keyAuto)!=="off";snooze=getSnooze();$("updateAuto").checked=auto;render();}});
 // Do not cover an open settings drawer, editor or welcome dialog.
 const observer=new MutationObserver(render);for(const dialog of document.querySelectorAll("dialog"))observer.observe(dialog,{attributes:true,attributeFilter:["open"]});
 setInterval(()=>{check();render();},60000);
 check();
})();
