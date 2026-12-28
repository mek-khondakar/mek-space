"use strict";
(() => {
 const sizes=[[320,568],[390,844],[600,800],[768,1024],[844,390],[1024,768],[1440,900],[1920,1080]];
 const $=id=>document.getElementById(id), frameWait=ms=>new Promise(r=>setTimeout(r,ms));
 let running=false;
 const add=(row,value,ok)=>{let cell=document.createElement("td");cell.textContent=value;if(ok!==undefined)cell.className=ok?"pass":"fail";row.append(cell);};
 async function test(w,h){
  const frame=document.createElement("iframe");frame.width=w;frame.height=h;frame.title=w+" × "+h+" sample";const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("Dashboard frame timed out")),18000);frame.onload=()=>{clearTimeout(timeout);resolve();};});
  frame.src="../index.html?qa=3.6.0";$("preview").replaceChildren(frame);$("previewSize").textContent="Current frame: "+w+" × "+h;await ready;frame.scrollIntoView({block:"nearest"});
  const d=frame.contentDocument,win=frame.contentWindow;await d.fonts.ready;await frameWait(180);
  const root=d.documentElement,client=root.clientWidth,get=id=>d.getElementById(id),rect=e=>e.getBoundingClientRect();
  if(!get("clock").textContent.includes(":")||get("clock").textContent==="--:--")throw Error("Dashboard failed to initialize");
  const widgets=[...d.querySelectorAll("[data-widget]:not([hidden])")],cols=win.getComputedStyle(d.querySelector(".widgets")).gridTemplateColumns.split(" ").length;
  const header=rect(d.querySelector(".topbar")),brand=rect(d.querySelector(".brand")),controls=rect(d.querySelector(".header-actions"));
  const headerFits=brand.right<=controls.left+1||brand.bottom<=controls.top+1,outerFits=root.scrollWidth<=client+1;
  const overflowing=widgets.filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.dataset.widget);
  const gear=rect(get("settingsBtn")),gearFits=gear.right<=client+1&&gear.left>=-1&&gear.bottom<=win.innerHeight+1;
  const logo=d.querySelector(".brand-monogram"),logoStyle=win.getComputedStyle(logo),logoOK=logoStyle.maskImage!=="none"&&rect(logo).width>0;
  const mainOK=outerFits&&headerFits&&gearFits&&overflowing.length===0&&logoOK;
  const drawer=get("settingsDialog");get("settingsBtn").click();await frameWait(100);drawer.getAnimations().forEach(a=>{try{a.finish();}catch{}});await frameWait(160);const box=rect(drawer),body=d.querySelector(".settings-drawer-body");
  const drawerClient=root.clientWidth,settingsOK=drawer.open&&box.left>=-1&&box.right<=drawerClient+1&&box.bottom<=win.innerHeight+1&&body.scrollWidth<=body.clientWidth+2;
  const drawerWasOpen=drawer.open,bodyScroll=body.scrollWidth,bodyClient=body.clientWidth;drawer.close();await frameWait(60);
  const notes=[...(!outerFits?["horizontal overflow "+(root.scrollWidth-client)+"px"]:[]),...(!headerFits?["header overlap"]:[]),...(!gearFits?["gear outside viewport"]:[]),...(!logoOK?["logo missing"]:[]),...overflowing.map(x=>x+" overflow"),...(!settingsOK?["drawer open="+drawerWasOpen+", x="+Math.round(box.left)+"…"+Math.round(box.right)+"/"+drawerClient+", bottom="+Math.round(box.bottom)+"/"+win.innerHeight+", content="+bodyScroll+"/"+bodyClient]:[])];
  return {mainOK,settingsOK,cols,notes,client};
 }
 async function run(){if(running)return;running=true;$("run").disabled=true;$("results").replaceChildren();let passed=0;
 for(const [w,h] of sizes){$("status").textContent="Checking "+w+" × "+h+"…";const row=document.createElement("tr");$("results").append(row);add(row,w+" × "+h);
  try{const result=await test(w,h);add(row,result.mainOK?"PASS":"FAIL",result.mainOK);add(row,result.settingsOK?"PASS":"FAIL",result.settingsOK);add(row,result.cols+" columns");add(row,result.notes.join("; ")||"No horizontal overflow, header or drawer clipping");if(result.mainOK&&result.settingsOK)passed++;}
  catch(e){add(row,"ERROR",false);add(row,"—");add(row,"—");add(row,e.message);}
 }$("status").textContent=passed+" of "+sizes.length+" viewport checks passed";$("run").disabled=false;running=false;}
 $("run").onclick=run;run();
})();
