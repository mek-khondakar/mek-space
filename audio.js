"use strict";
/* Local audio visualization: no recorder, speech recognition, network, or output connection. */
(function(){
 function reconcile(tabs, dismissed=new Set(), previous=null){
  const sources=(Array.isArray(tabs)?tabs:[]).filter(t=>Number.isInteger(t?.id)&&t.audible===true&&!t.mutedInfo?.muted);
  const ids=new Set(sources.map(t=>t.id));
  const kept=new Set([...dismissed].filter(id=>ids.has(id)));
  const available=sources.filter(t=>!kept.has(t.id));
  return {sources,dismissed:kept,selected:available.find(t=>t.id===previous)||available[0]||null};
 }
 const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
 function soundLevel(samples){if(!samples.length)return 0;const rms=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length);return clamp((rms-.007)*8);}
 function bandLevel(bins,i,count){if(!bins.length)return 0;const start=Math.floor(i*bins.length/count),end=Math.max(start+1,Math.floor((i+1)*bins.length/count));let sum=0;for(let j=start;j<Math.min(end,bins.length);j++)sum+=bins[j];return clamp(sum/Math.max(1,end-start)/255);}
 if(typeof module==="object"&&module.exports){module.exports={reconcile,soundLevel,bandLevel};return;}
 const $id=id=>document.getElementById(id),widget=$id("audioWidget"),ring=widget.querySelector(".audio-orbit-ring"),api=globalThis.chrome;
 const native=!!(api?.runtime?.id&&api.tabs?.query),permission=$id("audioPermission"),permissionStatus=$id("audioPermissionStatus");
 const bars=[];
 let current=reconcile([]),sequence=0,refreshTimer=0,hasTitles=false,lastAnnouncement="";
 let phase="idle",micEpoch=0,stream=null,context=null,source=null,analyser=null,raf=0,level=0,micMessage="",lastFrame=0;
 for(let i=0;i<36;i++){
  const bar=document.createElement("i");bar.style.setProperty("--angle",(i*10)+"deg");bar.style.setProperty("--delay",(-((i*13)%23)*.079)+"s");bar.style.setProperty("--beat",(.60+(i*7%11)*.12)+"s");ring.append(bar);bars.push(bar);
 }
 const enabled=()=>state.settings.showAudioPopup!==false;
 const battery=()=>state.settings.batterySaver===true||document.documentElement.dataset.battery==="true";
 const visible=()=>!widget.hidden&&!document.hidden;
 const wave=document.createElement("canvas"),pen=wave.getContext("2d");
 wave.width=wave.height=280;ring.parentElement.append(wave);
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let activeView=false,loop=0,prev=0;
 function pulse(ms){
  if(!activeView||!visible())return;
  const still=battery()||reduced.matches;
  if(!still)loop=requestAnimationFrame(pulse);
  if(!still&&ms-prev<33)return;prev=ms;
  const t=still?0:ms/1000,media=widget.dataset.mode==="media",mic=phase==="mic";
  const energy=still?0:mic?level:media?.34+.21*Math.sin(t*4):.06;
  pen.setTransform(2,0,0,2,140,140);pen.clearRect(-70,-70,140,140);
  const ink=pen.createLinearGradient(-49,-35,46,42);
  ink.addColorStop(0,"#36d8fb");ink.addColorStop(.5,"#a996ff");ink.addColorStop(1,"#ff8bb8");
  pen.strokeStyle=ink;pen.lineWidth=1;
  for(let j=0;j<10;j++){
   pen.beginPath();pen.globalAlpha=.22+.054*j;
   for(let k=0;k<=144;k++){
    const a=k*Math.PI/72,b=mic&&!still?Number(bars[Math.floor(k/4)%36].style.getPropertyValue("--bar-level")):0;
    const r=35+j*1.25+(3+energy*6)*Math.sin(a*3+t*1.3+j*.22)+Math.cos(5*a-t*1.7+j*.19)*(2+energy*3)+b*8;
    pen.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }
   pen.closePath();pen.stroke();
  }
  pen.globalAlpha=1;
 }
 function resume(){cancelAnimationFrame(loop);prev=-50;pulse(performance.now())}
 new IntersectionObserver(([e])=>{activeView=e.isIntersecting;resume()}).observe(wave);
 document.addEventListener("visibilitychange",resume);reduced.addEventListener("change",resume);
 new MutationObserver(resume).observe(document.documentElement,{attributes:true,attributeFilter:["data-battery"]});
 const supported=()=>!!(globalThis.navigator?.mediaDevices?.getUserMedia&&(globalThis.AudioContext||globalThis.webkitAudioContext));
 function render(){
  const tab=enabled()?current.selected:null,active=phase==="mic";
  const mode=active?"mic":phase==="pending"?"pending":tab?"media":"idle";
  const title=active?tr("Ambient sound"):phase==="pending"?tr("Waiting for permission"):tab?(hasTitles&&tab.title?.trim()?tab.title:tr("Audio playing in Chrome")):tr("Sound reactive");
  const detail=active?tr("Speak or play a sound"):phase==="pending"?tr("Allow microphone access in your browser."):tab?(current.sources.length>1?tr("Audio tabs playing")+" · "+new Intl.NumberFormat(document.documentElement.lang==="bn"?"bn-BD":"en").format(current.sources.length):tr("Chrome audio tab")):tr("Microphone off");
  widget.dataset.mode=mode;
  $id("audioStatus").textContent=tr(active?"Listening locally":phase==="pending"?"Waiting for permission":tab?"Now playing":"Idle");
  $id("audioTitle").textContent=title;$id("audioTitle").title=title;$id("audioSource").textContent=detail;
  $id("audioOpen").hidden=!tab;
  $id("audioMicText").textContent=tr(active?"Stop microphone":phase==="pending"?"Cancel microphone request":"Enable microphone");
  $id("audioMic").setAttribute("aria-pressed",String(active));$id("audioMicBadge").hidden=!active;
  $id("audioMic").disabled=!supported()||battery();
  $id("audioPrivacy").textContent=tr(micMessage||(!supported()?"Open this dashboard in a secure tab to use the microphone.":battery()?"Microphone paused for battery saver.":"Local sound levels only. No recording or upload."));
  const announcement=$id("audioStatus").textContent+" — "+title;
  if(announcement!==lastAnnouncement){$id("audioAnnouncement").textContent=announcement;lastAnnouncement=announcement;}
 }
 function resetLevel(){level=0;widget.style.setProperty("--level","0");for(const b of bars)b.style.setProperty("--bar-level","0");}
 function closeContext(c){try{const p=c?.close();p?.catch(()=>{});}catch{}}
 function stopMic(message=""){
  micEpoch++;cancelAnimationFrame(raf);raf=0;lastFrame=0;phase="idle";
  if(stream)for(const track of stream.getTracks())track.stop();
  try{source?.disconnect();analyser?.disconnect();}catch{}
  closeContext(context);stream=context=source=analyser=null;
  resetLevel();micMessage=message;render();
 }
 async function startMic(){
  if(phase!=="idle"||!visible()||battery())return;
  if(!supported()){micMessage="Microphone unavailable.";render();return;}
  const ticket=++micEpoch;phase="pending";micMessage="";render();
  let requested=null,localContext=null;
  try{
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
   localContext=new Context();context=localContext;
   const resume=localContext.resume();resume?.catch(()=>{});
   requested=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(ticket!==micEpoch||!visible()||battery()){requested.getTracks().forEach(t=>t.stop());closeContext(localContext);if(ticket===micEpoch)stopMic();return;}
   stream=requested;
   if(localContext.state==="suspended")await localContext.resume();
   if(ticket!==micEpoch||!visible()||battery()){requested.getTracks().forEach(t=>t.stop());closeContext(localContext);if(ticket===micEpoch)stopMic();return;}
   source=localContext.createMediaStreamSource(stream);analyser=localContext.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.72;source.connect(analyser);
   const samples=new Float32Array(analyser.fftSize),bins=new Uint8Array(analyser.frequencyBinCount);
   for(const t of stream.getAudioTracks())t.addEventListener("ended",()=>{if(ticket===micEpoch)stopMic("Microphone unavailable.");},{once:true});
   phase="mic";render();
   function tick(now){
    if(ticket!==micEpoch||phase!=="mic")return;
    if(!visible()||battery()){stopMic(!visible()?"Microphone stopped when this tab was hidden.":"Microphone paused for battery saver.");return;}
    if(now-lastFrame>=32){
     lastFrame=now;try{analyser.getFloatTimeDomainData(samples);analyser.getByteFrequencyData(bins);}catch{stopMic("Microphone unavailable.");return;}
     const raw=soundLevel(samples);level=level*.63+raw*.37;widget.style.setProperty("--level",level.toFixed(3));
     for(let i=0;i<bars.length;i++)bars[i].style.setProperty("--bar-level",(bandLevel(bins,i,bars.length)*Math.min(1,level*3)).toFixed(3));
    }
    raf=requestAnimationFrame(tick);
   }
   raf=requestAnimationFrame(tick);
  }catch(error){
   if(requested)requested.getTracks().forEach(t=>t.stop());
   if(ticket!==micEpoch){closeContext(localContext);return;}
   stopMic(error?.name==="NotAllowedError"||error?.name==="SecurityError"?"Microphone permission denied.":"Microphone unavailable.");
  }
 }
 $id("audioMic").addEventListener("click",()=>{if(phase!=="idle")stopMic();else startMic();});
 function ensurePrivacy(){if(phase!=="idle"&&(!visible()||battery()))stopMic(battery()?"Microphone paused for battery saver.":"Microphone stopped when this tab was hidden.");}
 document.addEventListener("visibilitychange",()=>{ensurePrivacy();if(!document.hidden)schedule();});
 globalThis.addEventListener("pagehide",()=>stopMic());
 globalThis.addEventListener("beforeunload",()=>{if(phase!=="idle")stopMic();});
 new MutationObserver(ensurePrivacy).observe(widget,{attributes:true,attributeFilter:["hidden"]});
 new MutationObserver(()=>{if(document.documentElement.dataset.battery==="true"&&phase!=="idle")stopMic("Microphone paused for battery saver.");}).observe(document.documentElement,{attributes:true,attributeFilter:["data-battery"]});
 async function refresh(){
  if(!native||!enabled()){sequence++;current=reconcile([]);render();return;}
  const ticket=++sequence;
  try{const tabs=await api.tabs.query({audible:true});if(ticket!==sequence)return;current=reconcile(tabs,new Set(),current.selected?.id);render();}
  catch{if(ticket===sequence){current=reconcile([]);render();}}
 }
 function schedule(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,90);}
 async function permissions(){
  if(!native||!api.permissions?.contains){permission.hidden=true;permissionStatus.textContent=tr("Automatic audio detection requires the installed Chrome extension.");return;}
  try{hasTitles=await api.permissions.contains({permissions:["tabs"]});}catch{hasTitles=false;}
  permission.hidden=false;permission.textContent=tr(hasTitles?"Remove tab-title access":"Allow tab titles");permissionStatus.textContent=tr("Tab titles are optional and stay on this device.");render();schedule();
 }
 permission.addEventListener("click",async()=>{
  if(!native||!api.permissions)return;permission.disabled=true;
  try{const ok=hasTitles?await api.permissions.remove({permissions:["tabs"]}):await api.permissions.request({permissions:["tabs"]});await permissions();if(!ok)permissionStatus.textContent=tr("Tab-title permission was not granted.");}
  catch{permissionStatus.textContent=tr("Could not change tab-title permission.");}finally{permission.disabled=false;}
 });
 $id("audioOpen").addEventListener("click",async()=>{const tab=current.selected;if(!native||!tab)return;try{await api.tabs.update(tab.id,{active:true});if(Number.isInteger(tab.windowId))await api.windows.update(tab.windowId,{focused:true});}catch{toast("Audio tab is no longer available.");schedule();}});
 if(native){api.tabs.onUpdated?.addListener((id,change)=>{if("audible" in change||"mutedInfo" in change||"title" in change)schedule();});api.tabs.onRemoved?.addListener(schedule);api.tabs.onReplaced?.addListener(schedule);api.permissions?.onAdded?.addListener(permissions);api.permissions?.onRemoved?.addListener(permissions);setInterval(()=>{if(!document.hidden&&enabled())refresh();},5000);}
 document.addEventListener("mek-settings-applied",()=>{ensurePrivacy();if(!battery()&&micMessage==="Microphone paused for battery saver.")micMessage="";render();schedule();});
 document.addEventListener("mek-language",()=>{render();permissions();});
 resetLevel();render();permissions();refresh();
})();

