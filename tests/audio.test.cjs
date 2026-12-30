"use strict";
const test=require("node:test"),a=require("node:assert/strict"),{reconcile,soundLevel,bandLevel}=require("../audio.js"),S=require("../studio.js");
const tab=(id,extra={})=>({id,audible:true,...extra});
test("Chrome detection defaults on, independently of permanent widget visibility",()=>{a.equal(S.settings({},[]).showAudioPopup,true);a.equal(S.settings({showAudioPopup:false},[]).showAudioPopup,false);});
test("audio widget is placed next to weather when upgrading a saved order",()=>{a.deepEqual(S.settings({widgetOrder:["notes","weather","tasks"]},["weather","audio","tasks","notes"]).widgetOrder,["notes","weather","audio","tasks"]);});
test("selects audible unmuted tabs and retains current source",()=>{const r=reconcile([tab(1,{audible:false}),tab(2,{mutedInfo:{muted:true}}),tab(3),tab(4)],new Set(),4);a.deepEqual(r.sources.map(t=>t.id),[3,4]);a.equal(r.selected.id,4);});
test("empty or malformed queries do not invent audio",()=>{a.equal(reconcile(undefined).selected,null);a.equal(reconcile([null,{},tab("x")]).selected,null);});
test("real sample amplitude and frequency bands respond to silence and varying sounds",()=>{a.equal(soundLevel(new Float32Array(1024)),0);a.equal(soundLevel(new Float32Array(1024).fill(.003)),0);a.ok(soundLevel(new Float32Array(1024).fill(.03))>0);a.ok(soundLevel(new Float32Array(1024).fill(.1))>soundLevel(new Float32Array(1024).fill(.03)));a.equal(soundLevel(new Float32Array(1024).fill(1)),1);a.equal(bandLevel(Uint8Array.from([255,255,0,0]),0,2),1);a.equal(bandLevel(Uint8Array.from([255,255,0,0]),1,2),0);});
function fixture(){
 const vm=require("node:vm"),fs=require("node:fs"),nodes=new Map(),listeners=new Map(),calls=[],frames=new Map(),tracks=[];
 let nextFrame=0,allowed=false,tabs=[],captureCalls=0,stopCount=0,closeCount=0,amplitude=.10,permissionError=null,pendingCapture=null;
 function node(){const handlers={},values=new Map(),attrs=new Map();return{hidden:false,disabled:false,dataset:{},style:{setProperty:(k,v)=>values.set(k,v),getPropertyValue:k=>values.get(k)},textContent:"",children:[],setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),addEventListener:(x,f)=>handlers[x]=f,fire:x=>handlers[x]?.(),append(x){this.children.push(x);},querySelector:()=>ring};}
 const ring=node(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 ring.parentElement=node();
 const doc={hidden:false,documentElement:{lang:"en",dataset:{}},createElement:node,getElementById:get,addEventListener:(n,f)=>listeners.set(n,f)};
 const evt=name=>({addListener:f=>listeners.set(name,f)}),state={settings:{showAudioPopup:true}};
 function newStream(){const track={stop(){if(!this.stopped){this.stopped=true;stopCount++;}},addEventListener(){}};tracks.push(track);return {getTracks:()=>[track],getAudioTracks:()=>[track]};}
 class Context{constructor(){this.state="running";}resume(){return Promise.resolve();}close(){closeCount++;return Promise.resolve();}createMediaStreamSource(){return{connect:()=>{},disconnect:()=>{}};}createAnalyser(){return{fftSize:1024,frequencyBinCount:512,getFloatTimeDomainData:s=>{if(amplitude===-1)throw Error("Device disconnected");s.fill(amplitude);},getByteFrequencyData:s=>s.fill(amplitude?140:0),disconnect(){}};}}
 // Keep the canvas offscreen for these interaction tests.
 const visualEnv={
   performance,matchMedia:()=>({matches:false,addEventListener(){}}),
   IntersectionObserver:class{observe(){}},MutationObserver:class{observe(){}},
   cancelAnimationFrame(){}
 };
 const createElement=tag=>tag==="canvas"?Object.assign(node(),{
   setAttribute(){},getContext(type){require("node:assert/strict").equal(type,"2d");return {};}
 }):node();
 doc.createElement=createElement;
 const ctx={...visualEnv,state,tr:x=>x,toast:()=>{},Intl,Set,document:doc,addEventListener:(n,f)=>listeners.set(n,f),MutationObserver:class{observe(){}},navigator:{mediaDevices:{getUserMedia:async(options)=>{captureCalls++;a.equal(options.audio,true);a.equal(options.video,false);if(permissionError)throw permissionError;if(pendingCapture)return pendingCapture.promise;return newStream();}}},AudioContext:Context,requestAnimationFrame:f=>{frames.set(++nextFrame,f);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id),clearTimeout,setTimeout,setInterval:()=>0,chrome:{runtime:{id:"test"},tabs:{query:async()=>tabs,onUpdated:evt("updated"),onRemoved:evt("removed"),onReplaced:evt("replaced"),update:async(id,options)=>calls.push([id,options.active])},windows:{update:async(id,options)=>calls.push([id,options.focused])},permissions:{contains:async()=>allowed,request:async()=>{allowed=true;return true;},remove:async()=>{allowed=false;return true;},onAdded:evt("added"),onRemoved:evt("permissionRemoved")}}};
 vm.runInNewContext(fs.readFileSync(require.resolve("../audio.js"),"utf8"),ctx);
 const pause=ms=>new Promise(r=>setTimeout(r,ms)),change=async(next)=>{tabs=next;listeners.get("updated")(1,{audible:true});await pause(140);};
 const click=async id=>{get(id).fire("click");await pause(10);};
 return {get,doc,state,ring,calls,change,click,pause,listeners,frames,get captureCalls(){return captureCalls;},get stopCount(){return stopCount;},get closeCount(){return closeCount;},setAmplitude:v=>amplitude=v,frame(time){const values=[...frames.values()];frames.clear();for(const f of values)f(time);},deny:()=>{permissionError={name:"NotAllowedError"};},defer(){let resolve;pendingCapture={promise:new Promise(r=>resolve=r),resolve:()=>resolve(newStream())};return pendingCapture;}};
}
test("persistent widget: idle, Chrome media, optional title, open, stop audio and opt-out",async()=>{
 const f=fixture(),g=f.get;await f.pause(10);a.equal(g("audioWidget").dataset.mode,"idle");a.equal(f.captureCalls,0);a.equal(f.ring.children.length,36);
 await f.change([tab(1,{title:"Private title",windowId:9})]);a.equal(g("audioWidget").dataset.mode,"media");a.equal(g("audioTitle").textContent,"Audio playing in Chrome");
 await f.click("audioPermission");await f.pause(140);a.equal(g("audioTitle").textContent,"Private title");
 await f.click("audioOpen");a.deepEqual(f.calls,[[1,true],[9,true]]);
 await f.change([]);a.equal(g("audioWidget").dataset.mode,"idle");a.equal(g("audioWidget").hidden,false);
 f.state.settings.showAudioPopup=false;f.listeners.get("mek-settings-applied")();await f.change([tab(1)]);a.equal(g("audioWidget").dataset.mode,"idle");a.equal(g("audioWidget").hidden,false);a.equal(f.captureCalls,0);
});
test("microphone only starts after a click, reacts to real samples and stops on hidden tab",async()=>{
 const f=fixture(),g=f.get;await f.pause(10);a.equal(f.captureCalls,0);await f.click("audioMic");a.equal(f.captureCalls,1);a.equal(g("audioWidget").dataset.mode,"mic");a.equal(g("audioMicBadge").hidden,false);
 f.frame(100);const high=Number(g("audioWidget").style.getPropertyValue("--level"));a.ok(high>0);a.ok(+f.ring.children[0].style.getPropertyValue("--bar-level")>0);
 f.setAmplitude(0);for(let i=2;i<12;i++)f.frame(i*100);a.ok(Number(g("audioWidget").style.getPropertyValue("--level"))<high);
 f.doc.hidden=true;f.listeners.get("visibilitychange")();a.equal(f.stopCount,1);a.equal(f.closeCount,1);a.equal(g("audioWidget").dataset.mode,"idle");a.equal(g("audioMicBadge").hidden,true);a.equal(f.frames.size,0);
 f.doc.hidden=false;f.listeners.get("visibilitychange")();a.equal(f.captureCalls,1);
});
test("microphone deny, manual stop and battery-saver releases capture",async()=>{
 const f=fixture(),g=f.get;f.deny();await f.click("audioMic");a.equal(g("audioWidget").dataset.mode,"idle");a.equal(g("audioPrivacy").textContent,"Microphone permission denied.");
 const g2=fixture();await g2.click("audioMic");await g2.click("audioMic");a.equal(g2.stopCount,1);a.equal(g2.get("audioWidget").dataset.mode,"idle");
 await g2.click("audioMic");g2.state.settings.batterySaver=true;g2.listeners.get("mek-settings-applied")();a.equal(g2.stopCount,2);a.equal(g2.get("audioMic").disabled,true);
});
test("cancelled permission request never keeps a late microphone stream",async()=>{
 const f=fixture(),pending=f.defer();await f.click("audioMic");a.equal(f.get("audioWidget").dataset.mode,"pending");await f.click("audioMic");a.equal(f.get("audioWidget").dataset.mode,"idle");pending.resolve();await f.pause(20);a.equal(f.stopCount,1);a.equal(f.get("audioMicBadge").hidden,true);a.equal(f.frames.size,0);
});


test("analyser failure releases microphone and clears animation",async()=>{const f=fixture();await f.click("audioMic");f.setAmplitude(-1);f.frame(100);a.equal(f.stopCount,1);a.equal(f.closeCount,1);a.equal(f.get("audioWidget").dataset.mode,"idle");a.equal(f.frames.size,0);});
