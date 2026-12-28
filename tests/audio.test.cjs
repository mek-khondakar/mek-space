"use strict";
const test=require("node:test"),a=require("node:assert/strict"),{reconcile}=require("../audio.js"),S=require("../studio.js");
const tab=(id,extra={})=>({id,audible:true,...extra});
test("audio popup defaults on and preserves explicit opt-out",()=>{a.equal(S.settings({},[]).showAudioPopup,true);a.equal(S.settings({showAudioPopup:false},[]).showAudioPopup,false);});
test("selects audible unmuted tabs and retains current source",()=>{const r=reconcile([tab(1,{audible:false}),tab(2,{mutedInfo:{muted:true}}),tab(3),tab(4)],new Set(),4);a.deepEqual(r.sources.map(t=>t.id),[3,4]);a.equal(r.selected.id,4);});
test("dismissed audio remains hidden until it stops and new audio can appear",()=>{let r=reconcile([tab(1),tab(2)],new Set([1,2]),1);a.equal(r.selected,null);r=reconcile([tab(2),tab(3)],r.dismissed);a.equal(r.selected.id,3);r=reconcile([],r.dismissed);a.equal(r.dismissed.size,0);r=reconcile([tab(1)],r.dismissed);a.equal(r.selected.id,1);});
test("empty or malformed queries do not invent audio",()=>{a.equal(reconcile(undefined).selected,null);a.equal(reconcile([null,{},tab("x")]).selected,null);});
test("mock Chrome tabs: automatic popup, optional titles, open, dismiss, stop, restart and opt-out",async()=>{
 const vm=require("node:vm"),fs=require("node:fs"),nodes=new Map(),listeners=new Map(),calls=[];
 function node(){const handlers={},classes=new Set();return{hidden:false,inert:false,dataset:{},style:{setProperty(){}},textContent:"",children:[],classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)},addEventListener:(x,f)=>handlers[x]=f,fire:x=>handlers[x]?.(),append(x){this.children.push(x);},querySelector:()=>ring};}
 const ring=node(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 get("audioPopup").hidden=true;
 let tabs=[],allowed=false;
 const evt=name=>({addListener:f=>listeners.set(name,f)});
 const state={settings:{showAudioPopup:true}};
 const ctx={state,tr:x=>x,toast:()=>{},Intl,Set,document:{hidden:false,documentElement:{lang:"en"},createElement:node,getElementById:get,addEventListener:(n,f)=>listeners.set(n,f)},requestAnimationFrame:f=>setTimeout(f,0),clearTimeout,setTimeout,setInterval:()=>0,chrome:{runtime:{id:"test"},tabs:{query:async()=>tabs,onUpdated:evt("updated"),onRemoved:evt("removed"),onReplaced:evt("replaced"),update:async(id,options)=>calls.push([id,options.active])},windows:{update:async(id,options)=>calls.push([id,options.focused])},permissions:{contains:async()=>allowed,request:async()=>{allowed=true;return true;},remove:async()=>{allowed=false;return true;},onAdded:evt("added"),onRemoved:evt("permissionRemoved")}}};
 vm.runInNewContext(fs.readFileSync(require.resolve("../audio.js"),"utf8"),ctx);
 const pause=ms=>new Promise(r=>setTimeout(r,ms)),change=async(next)=>{tabs=next;listeners.get("updated")(1,{audible:true});await pause(130);};
 await change([tab(1,{title:"Private title",windowId:9})]);a.equal(get("audioPopup").hidden,false);a.equal(get("audioTitle").textContent,"Audio playing in Chrome");a.equal(ring.children.length,36);
 await get("audioPermission").fire("click");await pause(130);a.equal(get("audioTitle").textContent,"Private title");
 await get("audioOpen").fire("click");a.deepEqual(calls,[[1,true],[9,true]]);
 get("audioDismiss").fire("click");await pause(280);a.equal(get("audioPopup").hidden,true);
 await change([]);await change([tab(1)]);a.equal(get("audioPopup").hidden,false);
 state.settings.showAudioPopup=false;listeners.get("mek-settings-applied")();await pause(280);a.equal(get("audioPopup").hidden,true);
 get("audioPreview").fire("click");await pause(10);a.equal(get("audioPopup").hidden,false);a.equal(get("audioOpen").hidden,true);a.equal(get("audioStatus").textContent,"Preview");
 get("audioDismiss").fire("click");await pause(280);a.equal(get("audioPopup").hidden,true);
});
