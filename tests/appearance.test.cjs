const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const source=require("node:fs").readFileSync(require.resolve("../app.js"),"utf8");
test("analog dial updates without accumulating hands and respects hidden seconds",()=>{
 const children=[],host={replaceChildren(){children.length=0},append(n){children.push(n)},querySelector(q){return children.find(n=>n.name.split(" ").includes(q.slice(1)))}};
 const draw=vm.runInNewContext(source.slice(source.indexOf("function drawDial"),source.indexOf("function tick()"))+";drawDial",{el:(_,name)=>({name,style:{}})});
 draw(host,new Date(2026,1,1,15,30,30),true);
 assert.equal(host.querySelector(".hours").style.transform,"rotate(105.25deg)");
 assert.equal(host.querySelector(".minutes").style.transform,"rotate(183deg)");
 assert.equal(host.querySelector(".seconds").style.transform,"rotate(180deg)");
 draw(host,new Date(2026,1,1,0,0,1),false);
 assert.equal(children.length,16);
 assert.equal(host.querySelector(".seconds").hidden,true);
 assert.equal(host.querySelector(".hours").style.transform,"rotate(0deg)");
});
test("category drafts survive failed save, revert on close and persist on successful submit",()=>{
 const noop=()=>{},form={value:"",querySelectorAll:()=>[],querySelector:()=>form,close:()=>ctx.close()};
 const ctx={state:{settings:{iconShapes:{daily:"circle",ai:"rounded"}}},$:()=>form,settingsPanel:{addEventListener:(_,fn)=>ctx.close=fn},settingsGear:{setAttribute:noop},settingsTrigger:null,document:{body:{classList:{remove:noop}}},render:noop,renderManager:noop,shapes:{querySelector:noop},closeShortcutEditor:noop,theme:noop,tick:noop,window:{},pendingWallpaper:"",applyLanguage:noop,reflectConnection:noop,toast:noop,tr:x=>x,save:()=>false};
 const line=start=>source.split("\n").find(s=>s.startsWith(start));
 vm.runInNewContext([line("let pendingShapes"),line("function categoryShape"),line('settingsPanel.addEventListener("close"'),line('$("settingsForm").onsubmit'),"this.shape=categoryShape;this.choose=(category,id)=>{",source.split("button.onclick=()=>{\n   pendingShapes")[1]?"pendingShapes"+source.split("button.onclick=()=>{\n   pendingShapes")[1].split("};shapes.append")[0]:"","}"].join("\n"),ctx);
 const submit=()=>form.onsubmit({preventDefault:noop,submitter:form});
 ctx.choose("daily","triangle");assert.equal(ctx.shape("daily"),"triangle");assert.equal(ctx.state.settings.iconShapes.daily,"circle");
 ctx.close();assert.equal(ctx.shape("daily"),"circle");
 ctx.choose("daily","hexagon");ctx.choose("ai","circle");submit();assert.equal(ctx.state.settings.iconShapes.daily,"circle");assert.equal(ctx.shape("daily"),"hexagon");
 ctx.save=()=>true;submit();assert.equal(ctx.state.settings.iconShapes.daily,"hexagon");assert.equal(ctx.state.settings.iconShapes.ai,"circle");
});
