"use strict";
/* Now Playing detects audible tabs, never captures or records audio. */
(function(root){
 function reconcile(tabs, dismissed=new Set(), previous=null){
  const sources=(Array.isArray(tabs)?tabs:[]).filter(t=>Number.isInteger(t?.id)&&t.audible===true&&!t.mutedInfo?.muted);
  const ids=new Set(sources.map(t=>t.id));
  const kept=new Set([...dismissed].filter(id=>ids.has(id)));
  const available=sources.filter(t=>!kept.has(t.id));
  return {sources,dismissed:kept,selected:available.find(t=>t.id===previous)||available[0]||null};
 }
 if(typeof module==="object"&&module.exports){module.exports={reconcile};return;}
 const popup=document.getElementById("audioPopup"),ring=popup.querySelector(".audio-orbit-ring");
 const $id=id=>document.getElementById(id),api=globalThis.chrome;
 const native=!!(api?.runtime?.id&&api.tabs?.query);
 const permission=$id("audioPermission"),permissionStatus=$id("audioPermissionStatus");
 let current={sources:[],dismissed:new Set(),selected:null},preview=false,sequence=0,hideTimer=0,refreshTimer=0,hasTitles=false,lastAnnouncement="";
 for(let i=0;i<36;i++){
  const bar=document.createElement("i");
  bar.style.setProperty("--angle",(i*10)+"deg");
  bar.style.setProperty("--delay",(-((i*13)%23)*.079)+"s");
  bar.style.setProperty("--beat",(.60+(i*7%11)*.12)+"s");
  ring.append(bar);
 }
 function enabled(){return state.settings.showAudioPopup!==false;}
 function reveal(show){
  if(show){
   clearTimeout(hideTimer);
   if(popup.hidden){popup.hidden=false;requestAnimationFrame(()=>{if(!popup.hidden&&popup.dataset.show==="true")popup.classList.add("audio-visible");});}
   else popup.classList.add("audio-visible");
   popup.dataset.show="true";
   popup.inert=false;
  }else{
   if(popup.dataset.show==="false")return;
   popup.dataset.show="false";popup.inert=true;popup.classList.remove("audio-visible");
   if(!popup.hidden)hideTimer=setTimeout(()=>{if(popup.dataset.show==="false")popup.hidden=true;},260);
  }
 }
 function render(){
  const tab=current.selected,show=preview||(enabled()&&!!tab);
  popup.classList.toggle("audio-preview",preview);
  if(!show){lastAnnouncement="";$id("audioAnnouncement").textContent="";reveal(false);return;}
  const title=preview?tr("Animation preview"):(hasTitles&&tab.title?.trim()?tab.title:tr("Audio playing in Chrome"));
  const source=preview?tr("No audio is being played"):current.sources.length>1?tr("Audio tabs playing")+" · "+new Intl.NumberFormat(document.documentElement.lang==="bn"?"bn-BD":"en").format(current.sources.length):tr("Chrome audio tab");
  $id("audioStatus").textContent=tr(preview?"Preview":"Now playing");
  $id("audioTitle").textContent=title;$id("audioTitle").title=title;$id("audioSource").textContent=source;
  $id("audioOpen").hidden=preview;
  const announcement=tr(preview?"Preview":"Now playing")+" — "+title;
  if(announcement!==lastAnnouncement){$id("audioAnnouncement").textContent=announcement;lastAnnouncement=announcement;}
  reveal(true);
 }
 async function refresh(){
  if(!native||!enabled()){sequence++;current=reconcile([],current.dismissed);render();return;}
  const ticket=++sequence;
  try{
   const tabs=await api.tabs.query({audible:true});
   if(ticket!==sequence)return;
   current=reconcile(tabs,current.dismissed,current.selected?.id);render();
  }catch{if(ticket===sequence){current=reconcile([],current.dismissed);render();}}
 }
 function schedule(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,90);}
 async function permissions(){
  if(!native||!api.permissions?.contains){permission.hidden=true;permissionStatus.textContent=tr("Automatic audio detection requires the installed Chrome extension.");return;}
  try{hasTitles=await api.permissions.contains({permissions:["tabs"]});}catch{hasTitles=false;}
  permission.hidden=false;permission.textContent=tr(hasTitles?"Remove tab-title access":"Allow tab titles");
  permissionStatus.textContent=tr("Tab titles are optional and stay on this device.");render();schedule();
 }
 permission.addEventListener("click",async()=>{
  if(!native||!api.permissions)return;
  permission.disabled=true;
  try{
   const ok=hasTitles?await api.permissions.remove({permissions:["tabs"]}):await api.permissions.request({permissions:["tabs"]});
   await permissions();
   if(!ok)permissionStatus.textContent=tr("Tab-title permission was not granted.");
  }catch{permissionStatus.textContent=tr("Could not change tab-title permission.");}
  finally{permission.disabled=false;}
 });
 $id("audioPreview").addEventListener("click",()=>{preview=!preview;render();});
 $id("audioDismiss").addEventListener("click",()=>{
  if(preview){preview=false;render();return;}
  current=reconcile(current.sources,new Set(current.sources.map(t=>t.id)),current.selected?.id);render();
 });
 $id("audioOpen").addEventListener("click",async()=>{
  const tab=current.selected;if(!native||!tab||preview)return;
  try{await api.tabs.update(tab.id,{active:true});if(Number.isInteger(tab.windowId))await api.windows.update(tab.windowId,{focused:true});}
  catch{toast("Audio tab is no longer available.");schedule();}
 });
 if(native){
  api.tabs.onUpdated?.addListener((id,change)=>{if("audible" in change||"mutedInfo" in change||"title" in change)schedule();});
  api.tabs.onRemoved?.addListener(schedule);
  api.tabs.onReplaced?.addListener(schedule);
  api.permissions?.onAdded?.addListener(permissions);
  api.permissions?.onRemoved?.addListener(permissions);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)schedule();});
  setInterval(()=>{if(!document.hidden&&enabled())refresh();},5000);
 }
 document.addEventListener("mek-settings-applied",()=>{render();schedule();});
 document.addEventListener("mek-language",()=>{render();permissions();});
 $id("settingsDialog").addEventListener("close",()=>{if(preview){preview=false;render();}});
 permissions();refresh();
})(globalThis);
