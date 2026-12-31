const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."),source=fs.readFileSync(path.join(root,"update.js"),"utf8");
const {CURRENT,compare,validate,shouldNotify,fetchUpdate}=require("../update.js");
const fresh={version:"4.10.0",notes:{en:["New <script>"],bn:["নতুন ফিচার"]}};
test("numeric version ordering, equal and older releases",()=>{
 assert.equal(compare("4.10.0","4.9.9"),1);assert.equal(compare("4.3.0","4.3.0.0"),0);assert.equal(compare("4.2.1","4.3.0"),-1);assert.throws(()=>compare("4.3.beta","4.3.0"));
});
test("release metadata rejects malformed or executable-shaped fields",()=>{
 assert.deepEqual(validate({...fresh,url:"https://evil.invalid"}),fresh);
 for(const invalid of [null,{version:"999999.0.0",notes:fresh.notes},{version:"4.4.0",notes:{en:[],bn:[{}]}},{version:"4.4.0",notes:{en:["x".repeat(241)],bn:[]}}])assert.throws(()=>validate(invalid));
});
test("snooze is per version and expires",()=>{
 assert.equal(shouldNotify("4.10.0",{version:"4.10.0",until:2000},1000),false);
 assert.equal(shouldNotify("4.10.1",{version:"4.10.0",until:2000},1000),true);
 assert.equal(shouldNotify("4.10.0",{version:"4.10.0",until:1000},1000),true);
});
test("fetch handles HTTP, timeout, malformed JSON and valid response without credentials",async()=>{
 const url="https://example.test/update.json";assert.deepEqual(await fetchUpdate(async(u,o)=>{assert.equal(u,url);assert.equal(o.credentials,"omit");assert.equal(o.redirect,"error");return {ok:true,text:async()=>JSON.stringify(fresh)};},url),fresh);
 await assert.rejects(fetchUpdate(async()=>({ok:false}),url));
 await assert.rejects(fetchUpdate(async()=>({ok:true,text:async()=>"invalid"}),url));
 await assert.rejects(fetchUpdate((u,{signal})=>new Promise((resolve,reject)=>signal.addEventListener("abort",()=>reject(Error("timeout")))),url,10));
});
test("published package versions are aligned and downloads stay in the official repo",()=>{
 const manifest=require("../manifest.json"),release=require("../update.json"),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 assert.equal(manifest.version,CURRENT);assert.equal(release.version,CURRENT);validate(release);
 assert.ok(html.includes("MEK Space · v"+manifest.version_name));assert.ok(html.includes("update.js?v="+CURRENT));
 const links=[...html.matchAll(/class="primary update-download" href="([^"]+)"/g)].map(x=>x[1]);assert.equal(links.length,2);assert.ok(links.every(x=>x==="https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip"));
});
function setup({response=fresh,online=true,storage=new Map(),extension=false,native=null}={}){
 const elements=new Map(),events=new Map(),winEvents=new Map(),observers=[];let requests=0,offline=!online,dialog=false;
 function element(id){if(!elements.has(id))elements.set(id,{id,hidden:true,checked:false,disabled:false,textContent:"",children:[],events:{},addEventListener(k,f){this.events[k]=f;},replaceChildren(){this.children=[];},append(x){this.children.push(x);}});return elements.get(id);}
 const doc={getElementById:element,documentElement:{lang:"en"},hidden:false,querySelector:()=>dialog?{}:null,querySelectorAll:s=>s==="dialog"?[{}]:[],createElement:()=>({textContent:""}),addEventListener:(k,f)=>events.set(k,f)};
 const window={fetch:async(url)=>{requests++;assert.ok(url.endsWith("/update.json"));if(extension)assert.equal(url,"https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json");if(response instanceof Error)throw response;return {ok:true,text:async()=>JSON.stringify(response)};},addEventListener:(k,f)=>winEvents.set(k,f)};
 const context={window,document:doc,location:{protocol:extension?"chrome-extension:":"https:",href:extension?"chrome-extension://example/index.html":"https://example.test/index.html"},chrome:{runtime:{getManifest:()=>({version:CURRENT})}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},navigator:{get onLine(){return !offline;}},MutationObserver:class{constructor(f){observers.push(f);}observe(){}},tr:s=>doc.documentElement.lang==="bn"?"BN:"+s:s,URL,AbortController,setTimeout,clearTimeout,setInterval:()=>0,Date};
 if(native){context.navigator.platform="Win32";context.chrome.permissions={contains:async()=>!!native.granted,request:async()=>native.allow};context.chrome.runtime.reload=()=>native.reload=true;context.chrome.runtime.sendMessage=async message=>{native.calls.push(message.action);return native.reply||{ok:true,version:message.version};};}
 vm.runInNewContext(source,context);
 return {element,doc,events,winEvents,storage,requests:()=>requests,settle:()=>new Promise(resolve=>setImmediate(resolve)),click:id=>element(id).events.click(),change:(id,value)=>{element(id).checked=value;element(id).events.change();},dialog:value=>{dialog=value;observers.forEach(f=>f());},online:()=>{offline=false;winEvents.get("online")();}};
}
test("installed extension detects update, shows safe text, updates Bangla, snoozes across reload",async()=>{
 const s=setup({extension:true});await s.settle();assert.equal(s.element("updateNotice").hidden,false);assert.equal(s.element("updateNotes").children[0].textContent,"New <script>");
 s.doc.documentElement.lang="bn";s.events.get("mek-language")();assert.equal(s.element("updateNotes").children[0].textContent,"নতুন ফিচার");
 s.dialog(true);assert.equal(s.element("updateNotice").hidden,true);assert.equal(s.element("updateSettingsRelease").hidden,false);s.dialog(false);assert.equal(s.element("updateNotice").hidden,false);
 s.click("updateLater");assert.equal(s.element("updateNotice").hidden,true);const next=setup({storage:s.storage});await next.settle();assert.equal(next.element("updateNotice").hidden,true);
 const newer=setup({storage:s.storage,response:{...fresh,version:"4.11.0"}});await newer.settle();assert.equal(newer.element("updateNotice").hidden,false);
});
test("latest version, offline/reconnect, network error, and opt-out with manual check",async()=>{
 const latest=setup({response:{...fresh,version:CURRENT}});await latest.settle();assert.equal(latest.element("updateNotice").hidden,true);assert.equal(latest.element("updateStatus").textContent,"You are up to date.");
 const off=setup({online:false});await off.settle();assert.equal(off.requests(),0);assert.match(off.element("updateStatus").textContent,/offline/);off.online();await off.settle();assert.equal(off.element("updateNotice").hidden,false);
 const err=setup({response:Error("network")});await err.settle();assert.match(err.element("updateStatus").textContent,/Could not check/);assert.equal(err.element("updateCheck").disabled,false);
 const disabled=setup({storage:new Map([["mek-space-update-auto","off"]])});await disabled.settle();assert.equal(disabled.requests(),0);disabled.click("updateCheck");await disabled.settle();assert.equal(disabled.requests(),1);assert.equal(disabled.element("updateSettingsRelease").hidden,false);assert.equal(disabled.element("updateNotice").hidden,true);
});

test("Windows update is explicit and the installer remains hidden on other platforms",async()=>{
 const native={allow:true,calls:[]};
 const s=setup({extension:true,native});await s.settle();
 assert.deepEqual(native.calls,[]);assert.equal(s.element("installNow").hidden,true);assert.equal(s.element("setupNotice").hidden,false);
 await s.click("connectUpdater");assert.equal(s.element("updateProgress").textContent,"Windows updater connected.");
 await s.click("installNow");assert.deepEqual(native.calls,["status","update"]);
 assert.equal(s.storage.get("mek-space-update-completed"),fresh.version);
 assert.equal(s.storage.has("mek-space-update-snooze"),false);
 for(const other of [setup({extension:true}),setup({native})]){
   await other.settle();assert(other.element("installNow").hidden);assert(other.element("windowsSetup").hidden);
 }
});
test("denial, invalid releases and version mismatch stay retryable",async()=>{
 const native={allow:false,calls:[]};
 const s=setup({extension:true,native});await s.settle();
 await s.click("connectUpdater");assert.deepEqual(native.calls,[]);
 assert.match(s.element("noticeProgress").textContent,/not granted/);
 native.allow=true;await s.click("connectUpdater");native.reply={ok:false,code:"verify"};await s.click("installNow");
 assert.match(s.element("noticeProgress").textContent,/verification failed/);
 native.reply={ok:true,version:"2.0.0"};await s.click("installNow");
 assert.match(s.element("noticeProgress").textContent,/mismatch/);
 assert.equal(s.element("installNow").disabled,false);assert.equal(s.storage.size,0);
});
test("service worker limits native calls to the dashboard and reloads only on matching success",async()=>{
 const calls=[],events=[],delays=[],sender={id:"abc",url:"chrome-extension://abc/index.html"};
 let answer={ok:false,code:"verify"},reloads=0;
 const runtime={id:sender.id,onMessage:{addListener:f=>events.push(f)},getURL:f=>"chrome-extension://abc/"+f,
   sendNativeMessage:async(host,args)=>{calls.push([host,args]);return answer;},reload:()=>reloads++};
 const chrome={runtime,permissions:{contains:async()=>true},alarms:{onAlarm:{addListener(){}}}};
 vm.runInNewContext(fs.readFileSync(path.join(root,"background.js"),"utf8"),{chrome,setTimeout:f=>delays.push(f)});
 const handle=events.at(-1),msg={type:"mek-windows",action:"update",version:fresh.version,url:"https://example.com/"};
 for(const who of [{id:"other",url:sender.url},{id:"abc",url:"https://example.com"}])
   assert.equal(handle(msg,who,()=>{}),undefined);
 assert.equal(handle({...msg,action:"write"},sender,()=>{}),undefined);
 assert.equal(calls.length,0);
 const request=()=>new Promise(resolve=>handle(msg,sender,resolve));
 await request();assert.equal(delays.length,0);
 answer={ok:true,version:"4.3.0"};await request();assert.equal(delays.length,0);
 answer={ok:true,version:fresh.version};await request();assert.equal(delays.length,1);
 assert.equal(calls[0][0],"com.mekkhondakar.mekspace");assert.deepEqual(Object.keys(calls[0][1]),["action","version"]);
 delays[0]();assert.equal(reloads,1);
});
test("existing permission probes status without a prompt, then one click installs",async()=>{
 const native={calls:[],granted:true,allow:false},s=setup({extension:true,native});await s.settle();
 assert.deepEqual(native.calls,["status"]);assert(s.element("windowsSetup").hidden);
 assert.equal(s.element("installFromSettings").hidden,false);
 await Promise.all([s.click("installFromSettings"),s.click("installNow")]);
 assert.deepEqual(native.calls,["status","update"]);assert(s.element("installNow").disabled);
});
test("missing host blocks install and reconnect recovers",async()=>{
 const native={calls:[],granted:true,allow:true,reply:{ok:false,code:"setup"}},s=setup({extension:true,native});await s.settle();
 await s.click("installNow");assert.deepEqual(native.calls,["status"]);assert(!s.element("windowsSetup").hidden);
 native.reply=null;await s.click("connectUpdater");assert(!s.element("installNow").hidden);
});
test("setup already installed newer files: activate without a second download",async()=>{
 const native={calls:[],granted:true,reply:{ok:true,version:fresh.version}},s=setup({extension:true,native});await s.settle();
 assert(!s.element("activateUpdate").hidden);assert(s.element("installNow").hidden);
 await s.click("activateUpdate");assert(native.reload);assert.deepEqual(native.calls,["status"]);
});
test("opening settings checks connection even without a release",async()=>{
 const native={calls:[],granted:true},s=setup({extension:true,native,response:{...fresh,version:CURRENT}});await s.settle();
 assert.deepEqual(native.calls,[]);const group=s.element("updateGroup");group.open=true;group.events.toggle();await s.settle();
 assert.deepEqual(native.calls,["status"]);assert.equal(s.element("updateProgress").textContent,"Windows updater connected.");
 assert(s.element("updateSettingsRelease").hidden);
});
test("network and locked-folder failures keep Update Now retryable",async()=>{
 const native={calls:[],granted:true},s=setup({extension:true,native});await s.settle();
 for(const code of ["network","locked","busy"]){
  native.reply={ok:false,code};await s.click("installFromSettings");
  assert(!s.element("installNow").disabled);assert(!s.element("installNow").hidden);
  assert(!s.storage.has("mek-space-update-completed"));
 }
});
test('public release names display independently of native build comparisons',async()=>{
 const m=require('../manifest.json'),r=require('../update.json');
 assert.equal(m.version_name,r.version_name);assert.equal(compare(r.version,'4.6.8'),1);
 const s=setup({extension:true,response:{...fresh,version_name:'1.2.2'}});await s.settle();
 assert.equal(s.element('updateInstalled').textContent,'v1.2.1');
 assert.equal(s.element('updateVersion').textContent,'v1.2.1 → v1.2.2');
 const old=setup({extension:true,response:{...fresh,version:'4.6.8',version_name:'9.9.9'}});await old.settle();
 assert.equal(old.element('updateNotice').hidden,true);
});
test('startup excludes video payloads and all seven local clips are valid MP4 containers',()=>{
 const code=fs.readFileSync(path.join(root,'unified-dashboard.js'),'utf8');
 assert.ok(!code.includes('data:video/mp4;base64,'));
 const clips=fs.readdirSync(path.join(root,'assets')).filter(f=>/^weather-.*\.js$/.test(f));
 assert.equal(clips.length,7);
 for(const file of clips){
  const el={dataset:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'assets',file),'utf8'),{document:{currentScript:el}});
  assert.equal(Buffer.from(el.dataset.clip.split(',')[1],'base64').toString('ascii',4,8),'ftyp');
 }
});
