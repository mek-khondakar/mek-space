"use strict";
(function(){
 const CURRENT="4.5.0", ENDPOINT="https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json";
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
  $("updateStatus").textContent=tr(status);$("updateCheck").disabled=busy||Boolean(pending);
  $("updateSettingsRelease").hidden=!release;
  if(release){$("updateSettingsVersion").textContent="v"+installed+" → v"+release.version;$("updateVersion").textContent="v"+installed+" → v"+release.version;list("updateNotes");list("updateSettingsNotes");}
  notice.hidden=!(release&&auto&&shouldNotify(release.version,snooze,Date.now())&&!document.querySelector("dialog[open]")&&!document.hidden);
 }
 function later(){if(release){snooze={version:release.version,until:Date.now()+SNOOZE};put(keySnooze,JSON.stringify(snooze));}render();}
 async function check(manual=false){
  if(pending||busy)return pending;
  if(!manual&&(!auto||document.hidden||Date.now()-lastAttempt<CHECK_INTERVAL))return;
  if(navigator.onLine===false){status="You are offline. Try again when connected.";render();return;}
  nativeStatus="";nativeRender();lastAttempt=Date.now();status="Checking for updates…";
  pending=fetchUpdate(window.fetch.bind(window),url).then(result=>{
   release=compare(result.version,installed)>0?result:null;
   status=release?"A new update is available!":"You are up to date.";
  }).catch(()=>{status="Could not check for updates. Try again.";}).finally(()=>{pending=null;render();});
  render();return pending;
 }
 $("updateCheck").addEventListener("click",()=>check(true));
 $("updateAuto").addEventListener("change",()=>{auto=$("updateAuto").checked;put(keyAuto,auto?"on":"off");if(auto){lastAttempt=0;check();}render();});
 $("updateDismiss").addEventListener("click",later);$("updateLater").addEventListener("click",later);
 // Only an explicit user gesture may start native setup or installation.
 const windows=location.protocol==="chrome-extension:" &&
   (navigator.userAgentData?.platform==="Windows" || /^Win/.test(navigator.platform||"")) &&
   Boolean(globalThis.chrome?.permissions?.request && globalThis.chrome?.runtime?.sendMessage);
 const actions=[$("installNow"),$("installFromSettings")];
 const labels=[$("updateProgress"),$("noticeProgress")];
 let busy=false,nativeStatus="";
 function nativeRender(){
   for(const b of actions){b.hidden=!windows;b.disabled=busy;}
   $("windowsSetup").hidden=!windows;
   $("connectUpdater").disabled=busy;
   for(const label of labels){
     label.textContent=tr(nativeStatus);
     label.hidden=!nativeStatus;
   }
   $("updateCheck").disabled=busy||Boolean(pending);
   $("updateAuto").disabled=busy;
   $("updateDismiss").disabled=$("updateLater").disabled=busy;
 }
 async function nativeAction(install) {
   if(!windows||busy||(install&&(!release||pending)))return;
   const version=install?release.version:installed;
   busy=true;
   nativeStatus=install?"Downloading and verifying the update…":"Connecting to the Windows updater…";
   nativeRender();
   try{
     const granted=await chrome.permissions.request({permissions:["nativeMessaging"]});
     if(!granted){nativeStatus="Updater permission was not granted.";return;}
     const result=await chrome.runtime.sendMessage({type:"mek-windows",action:install?"update":"status",version});
     if(!result?.ok){
       nativeStatus=({verify:"Release verification failed. Check for updates again.",busy:"Another update is running.",locked:"Folder unavailable. Close open files and retry.",network:"Download failed. Check your connection and retry."})[result?.code]||"Run the Windows installer, then connect the updater again.";
       return;
     }
     if(result.version!==version){nativeStatus="Version mismatch. Reload MEK Space in Chrome and check again.";return;}
     if(!install){nativeStatus="Windows updater connected.";return;}
     nativeStatus="Update installed. Reloading MEK Space…";
     nativeRender();
     try{localStorage.setItem(prefix+"completed",version);}catch{}
     // The service worker owns the reload even if the original dashboard closes.
   }catch{nativeStatus="Run the Windows installer, then connect the updater again.";}
   finally{busy=false;nativeRender();}
 }
 $("connectUpdater").addEventListener("click",()=>nativeAction(false));
 for(const b of actions)b.addEventListener("click",()=>nativeAction(true));
 document.addEventListener("mek-language",nativeRender);
 if(windows&&get(prefix+"completed")===installed){
   try{localStorage.removeItem(prefix+"completed");}catch{}
   $("installedSuccess").hidden=false;
   setTimeout(()=>{$("installedSuccess").hidden=true;},6500);
 }
 nativeRender();
 document.addEventListener("mek-language",render);
 document.addEventListener("visibilitychange",()=>{render();if(!document.hidden)check();});
 window.addEventListener("online",()=>{lastAttempt=0;check();});
 window.addEventListener("storage",e=>{if(e.key===keyAuto||e.key===keySnooze||e.key===null){auto=get(keyAuto)!=="off";snooze=getSnooze();$("updateAuto").checked=auto;render();}});
 // Do not cover an open settings drawer, editor or welcome dialog.
 const observer=new MutationObserver(render);for(const dialog of document.querySelectorAll("dialog"))observer.observe(dialog,{attributes:true,attributeFilter:["open"]});
 setInterval(()=>{check();render();},60000);
 check();
})();
