"use strict";
(function(){
 const CURRENT="4.6.8", DISPLAY="1.2.0", ENDPOINT="https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json";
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
  return {version:data.version,notes,...(versionParts(data.version_name)?{version_name:data.version_name}:{})};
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
 const displayInstalled=installed===CURRENT?DISPLAY:installed;
 const url=location.protocol==="chrome-extension:"?ENDPOINT:new URL("update.json",location.href).href;
 const prefix="mek-space-update-",keyAuto=prefix+"auto",keySnooze=prefix+"snooze";
 function get(key){try{return localStorage.getItem(key);}catch{return null;}}
 function put(key,value){try{localStorage.setItem(key,value);}catch{}}
 function getSnooze(){try{return JSON.parse(get(keySnooze));}catch{return null;}}
 let auto=get(keyAuto)!=="off",snooze=getSnooze(),release=null,status="",pending=null,lastAttempt=0;
 $("updateInstalled").textContent="v"+displayInstalled;
 $("updateAuto").checked=auto;
 function list(id){const target=$(id);target.replaceChildren();for(const note of release?.notes[document.documentElement.lang==="bn"?"bn":"en"]||[]){const li=document.createElement("li");li.textContent=note;target.append(li);}}
 function render(){
  $("updateStatus").textContent=tr(status);$("updateCheck").disabled=busy||Boolean(pending)||reloading;
  $("updateSettingsRelease").hidden=!release;
  if(release){$("updateSettingsVersion").textContent="v"+displayInstalled+" → v"+(release.version_name||release.version);$("updateVersion").textContent="v"+displayInstalled+" → v"+(release.version_name||release.version);list("updateNotes");list("updateSettingsNotes");}
  notice.hidden=!(release&&auto&&shouldNotify(release.version,snooze,Date.now())&&!document.querySelector("dialog[open]")&&!document.hidden);
 }
 function later(){if(release){snooze={version:release.version,until:Date.now()+SNOOZE};put(keySnooze,JSON.stringify(snooze));}render();}
 async function check(manual=false){
  if(pending||reloading)return pending;
  if(busy){if(!manual&&!reloading&&!installingNow)setTimeout(()=>check(),1500);return pending;};
  if(!manual&&(!auto||document.hidden||Date.now()-lastAttempt<CHECK_INTERVAL))return;
  if(navigator.onLine===false){status="You are offline. Try again when connected.";render();return;}
  nativeRender();lastAttempt=Date.now();status="Checking for updates…";
  pending=fetchUpdate(window.fetch.bind(window),url).then(result=>{
   release=compare(result.version,installed)>0?result:null;
   status=release?"A new update is available!":"You are up to date.";
  }).catch(()=>{status="Could not check for updates. Try again.";}).finally(()=>{pending=null;render();nativeRender();if(release&&windows)nativeAction(false,true);});
  render();nativeRender();return pending;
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
 let busy=false,installingNow=false,connected=false,staged="",reloading=false;
 let nativeStatus="Updater not connected. Complete setup once.";
 if(windows)notice.classList?.add("windows");
 function nativeRender(){
   for(const b of actions){b.hidden=!windows||!connected;b.disabled=busy||!!pending||reloading;}
   $("windowsSetup").hidden=!windows||connected||!!staged;
   $("setupNotice").hidden=!windows||connected;
   $("setupNotice").disabled=busy||reloading;
   $("setupNotice").textContent=tr(staged?"Reload MEK Space":"Set up updates");
   $("activateUpdate").hidden=!windows||!staged;
   $("activateUpdate").disabled=busy||reloading;
   $("connectUpdater").disabled=busy;
   $("updateProgress").classList?.toggle("connected",connected&&!busy);
   for(const label of labels){
     label.textContent=windows?tr(nativeStatus):"";
     label.hidden=!windows||!nativeStatus;
   }
   $("updateCheck").disabled=busy||Boolean(pending)||reloading;
   $("updateAuto").disabled=busy||reloading;
   $("updateDismiss").disabled=$("updateLater").disabled=busy;
 }
 async function nativeAction(install,automatic=false) {
   if(!windows||busy||reloading||(install&&(!connected||!release||pending)))return;
   const version=install?release.version:installed;
   busy=true;installingNow=install;
   nativeStatus=install?"Downloading and verifying the update…":automatic?"Checking updater connection…":"Connecting to the Windows updater…";
   nativeRender();
   let timer;
   try{
     if(!install){
       connected=false;staged="";
       const permissions={permissions:["nativeMessaging"]};
       const granted=automatic?await chrome.permissions.contains(permissions):await chrome.permissions.request(permissions);
       if(!granted){nativeStatus=automatic?"Updater not connected. Complete setup once.":"Updater permission was not granted.";return;}
     }
     const result=await Promise.race([
       chrome.runtime.sendMessage({type:"mek-windows",action:install?"update":"status",version}),
       new Promise(resolve=>{timer=setTimeout(()=>resolve({ok:false,code:"timeout"}),install?180000:10000);})
     ]);
     if(!result?.ok){
       if(!["busy","network","verify","locked"].includes(result?.code))connected=false;
       nativeStatus=({verify:"Release verification failed. Check for updates again.",busy:"Another update is running.",locked:"Folder unavailable. Close open files and retry.",network:"Download failed. Check your connection and retry.",timeout:"The updater did not respond. Check the installed version before retrying.",failed:"Update failed. Check the folder and retry."})[result?.code]||"Connection failed. Check the selected Chrome folder and reconnect.";
       return;
     }
     if(!install&&versionParts(result.version)&&compare(result.version,installed)>0){
       staged=result.version;
       nativeStatus="New files are installed. Reload MEK Space to activate them.";
       return;
     }
     if(result.version!==version){connected=false;nativeStatus="Version mismatch. Reload MEK Space in Chrome and check again.";return;}
     if(!install){connected=true;nativeStatus="Windows updater connected.";return;}
     reloading=true;
     nativeStatus="Update installed. Reloading MEK Space…";
     put(prefix+"completed",version);
   }catch{connected=false;nativeStatus="Connection failed. Check the selected Chrome folder and reconnect.";}
   finally{clearTimeout(timer);busy=false;installingNow=false;nativeRender();}
 }
 $("activateUpdate").addEventListener("click",()=>{
   if(!staged||busy||reloading)return;
   reloading=true;nativeRender();put(prefix+"completed",staged);chrome.runtime.reload();
 });
 $("setupNotice").addEventListener("click",()=>staged?$("activateUpdate").click():openSettings($("settingsBtn"),"updateGroup"));
 $("updateGroup").addEventListener("toggle",()=>{if($("updateGroup").open)nativeAction(false,true);});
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
