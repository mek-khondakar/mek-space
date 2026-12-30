"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const D=require("../data.js"),root=path.resolve(__dirname,".."),src=f=>fs.readFileSync(path.join(root,f),"utf8");
class MemoryStorage{
 constructor(initial={}){this.map=new Map(Object.entries(initial));}
 getItem(k){return this.map.has(k)?this.map.get(k):null;}
 setItem(k,v){this.map.set(k,String(v));}
 removeItem(k){this.map.delete(k);}
}
const fixtures=()=>({widgets:{tasks:[{id:"1",text:"Study",done:true}],note:"Hello",noteRecovery:["Earlier"],activity:{"2026-12-28":["1"]},timer:{duration:25,remaining:600,end:null}},calendar:[{id:"2",date:"2026-12-28",title:"Meeting",time:"09:30"}],journey:{name:"Goal",start:1,target:100},city:{name:"Feni",country:"Bangladesh",latitude:23.01,longitude:91.4},phrase:"bn"});
const dashboard={shortcuts:[{name:"Example",url:"https://example.com/"}],settings:{name:"",language:"bn"}};
const storageWithFixtures=()=>new MemoryStorage(Object.fromEntries(Object.entries(fixtures()).map(([n,v])=>[D.keys[n],n==="phrase"?v:JSON.stringify(v)])));
test("full backup round-trips every persistent widget and dashboard setting",()=>{
 const a=storageWithFixtures(),b=new MemoryStorage({[D.cacheKey]:"stale"});
 const raw=JSON.parse(JSON.stringify(D.exportBackup(a,dashboard))),parsed=D.validateBackup(raw,x=>x);
 D.restore(b,parsed);assert.deepEqual(D.snapshot(b),fixtures());assert.deepEqual(JSON.parse(b.getItem(D.settingsKey)),dashboard);assert.equal(b.getItem(D.cacheKey),null);
});
test("legacy settings-only backup does not overwrite widgets",()=>{
 const b=storageWithFixtures();D.restore(b,D.validateBackup(dashboard,x=>x));assert.deepEqual(D.snapshot(b),fixtures());
});
test("full empty backup clears prior widget state, including city and phrase",()=>{
 const b=storageWithFixtures(),a=new MemoryStorage();D.restore(b,D.validateBackup(D.exportBackup(a,dashboard),x=>x));assert.deepEqual(D.snapshot(b),{widgets:null,calendar:null,journey:null,city:null,phrase:null});
});
test("malformed backup is rejected before touching storage",()=>{
 const a=storageWithFixtures(),backup=D.exportBackup(a,dashboard);backup.data.widgets.calendar[0].date="2026-02-30";assert.throws(()=>D.validateBackup(backup,x=>x),/Invalid widget/);assert.deepEqual(D.snapshot(a),fixtures());
});
test("failed restore rolls back already-written keys",()=>{
 const target=storageWithFixtures();target.setItem(D.settingsKey,'{"previous":true}');const before=new Map(target.map),base=target.setItem.bind(target);let failed=false;
 target.setItem=(k,v)=>{if(k===D.keys.calendar&&!failed){failed=true;throw Error("quota");}base(k,v);};
 const newer=storageWithFixtures();newer.setItem(D.keys.widgets,JSON.stringify({...fixtures().widgets,note:"changed"}));
 assert.throws(()=>D.restore(target,D.validateBackup(D.exportBackup(newer,dashboard),x=>x)),/previous data retained/);assert.deepEqual(target.map,before);
});
test("note conflict retains other tab's text and unrelated widgets",()=>{
 const latest=fixtures().widgets,next=D.noteEdit(latest,"stale text","My draft");assert.equal(next.note,"My draft");assert.deepEqual(next.noteRecovery,["Hello","Earlier"]);assert.deepEqual(next.tasks,latest.tasks);assert.deepEqual(next.timer,latest.timer);
});
test("normal notes don't generate redundant recovery copies",()=>{
 const latest=fixtures().widgets;assert.deepEqual(D.noteEdit(latest,"Hello","Hello!").noteRecovery,["Earlier"]);
});
test("rename countdown retains original start; new target starts a new journey",()=>{
 const old={name:"Project",start:100,target:1000};assert.deepEqual(D.updateJourney(old,"New name",1000,500),{name:"New name",start:100,target:1000});assert.equal(D.updateJourney(old,"New date",2000,500).start,500);
});
test("offline, uncertain service access, and normal connectivity are distinct",()=>{
 assert.equal(D.connection(false,true),"Offline");assert.equal(D.connection(true,true),"Connection unverified");assert.equal(D.connection(true,false),"");
});
test("new install uses neutral greeting and general profile links; saved names are preserved",()=>{
 const script=src("app.js");const begin=script.indexOf("const baseCategories"),end=script.indexOf("let state=");
 const sandbox={MekStudio:require("../studio.js"),crypto:require("node:crypto").webcrypto,URL,console};vm.createContext(sandbox);vm.runInContext(script.slice(begin,end)+"\nthis.result={defaults,defaultSettings,sanitize};",sandbox);
 const {defaults,defaultSettings,sanitize}=sandbox.result;assert.equal(defaultSettings.name,"");assert.equal(defaults.length,34);assert(!defaults.some(s=>/mek-khondakar|mek-emran/.test(s.url)));
 assert.equal(sanitize({shortcuts:defaults,settings:{name:"Emran"}}).settings.name,"Emran");assert.equal(sanitize({shortcuts:defaults,settings:{name:""}}).settings.name,"");assert.ok(sanitize({shortcuts:defaults,settings:{widgetVersion:3,widgets:["weather"]}}).settings.widgets.includes("audio"));assert.ok(!sanitize({shortcuts:defaults,settings:{widgetVersion:4,widgets:["weather"]}}).settings.widgets.includes("audio"));
});
test("category navigation clears its old search only on category change",()=>{
 const snippet=src("app.js").match(/b\.onclick=\(\)=>\{if\(active!==c\.id\)[^\n]+?\};/)[0];const input={value:"gmail"};const ctx={b:{},c:{id:"ai"},active:"daily",$:()=>input,render:()=>{},glassPop:()=>{},icon:{}};
 vm.createContext(ctx);vm.runInContext(snippet,ctx);ctx.b.onclick();assert.equal(input.value,"");assert.equal(ctx.active,"ai");input.value="Claude";ctx.b.onclick();assert.equal(input.value,"Claude");
});
test("all translated static HTML labels are defined and scripts load in order",()=>{
 const html=src("index.html"),i18n=src("i18n.js");const ctx={};vm.createContext(ctx);vm.runInContext(i18n+"\nthis.dictionary=bn;",ctx);
 for(const [,key] of html.matchAll(/\bdata-i18n(?:-placeholder|-aria-label|-title)?="([^"]+)"/g)){if(key.startsWith("https://"))continue;assert.ok(ctx.dictionary[key],"Missing "+key);}
 const scripts=[...html.matchAll(/<script src="([^"?]+)\?v=4\.6\.0"/g)].map(m=>m[1]);assert.deepEqual(scripts,["i18n.js","data.js","studio.js","app.js","widgets.js","calendar.js","weather.js","lunar-renderer.js","motion.js","enhance.js","audio.js","update.js"]);for(const x of scripts)assert.ok(fs.existsSync(path.join(root,x)));
});
test("all widget modules refresh in the current tab after full import",()=>{
 for(const file of ["widgets.js","calendar.js","weather.js","motion.js"])assert.match(src(file),/addEventListener\("mek-data-restored"/);
});
test("manifest and every declared icon exist",()=>{
 const m=JSON.parse(src("manifest.json"));assert.equal(m.version,"4.6.0");assert.equal(m.manifest_version,3);assert.ok(fs.existsSync(path.join(root,m.chrome_url_overrides.newtab)));for(const icon of Object.values(m.icons))assert.ok(fs.existsSync(path.join(root,icon)));
});

test("header uses the exact supplied local PNG with no CSS mask or external image dependency",()=>{
 const html=src("index.html"), match=html.match(/<img class="brand-monogram" src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
 assert.ok(match,"embedded logo missing");assert.deepEqual(Buffer.from(match[1],"base64"),fs.readFileSync(path.join(root,"brand-logo.png")));
 assert.ok(!/mask\s*:\s*url\(["']?brand-logo\.png/.test(src("style.css")));assert.match(src("style.css"),/\.brand-monogram\{[^}]*object-fit:contain/);
});
test("fresh installation bundles every required resource without inline scripts or event handlers",()=>{
 const html=src("index.html"),m=JSON.parse(src("manifest.json"));
 assert.equal(m.name,"MEK Space — New Tab");
 assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));assert.ok(!/<[^>]+\son(?:click|load|error|submit|change)=/i.test(html));
 const required=[m.chrome_url_overrides.newtab,m.background.service_worker,"style.css","brand-logo.png","wallpaper.png","assets/moon-color.jpg","assets/moon-elevation.jpg","fonts/Inter_400Regular.ttf","fonts/Inter_700Bold.ttf","fonts/NotoSansBengali-Regular.ttf","fonts/NotoSansBengali-Bold.ttf",...Object.values(m.icons),...Array.from({length:34},(_,i)=>"logos/default-"+i+".png")];
 for(const f of required){assert.ok(fs.statSync(path.join(root,f)).size>0,f+" missing or empty");}
});
