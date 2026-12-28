"use strict";
(() => {
 const sizes=[[320,568],[390,844],[600,800],[768,1024],[844,390],[1024,768],[1440,900],[1920,1080]];
 const $=id=>document.getElementById(id), frameWait=ms=>new Promise(r=>setTimeout(r,ms));
 let running=false;
 const add=(row,value,ok)=>{let cell=document.createElement("td");cell.textContent=value;if(ok!==undefined)cell.className=ok?"pass":"fail";row.append(cell);};
 async function test(w,h){
  const frame=document.createElement("iframe");frame.width=w;frame.height=h;frame.title=w+" × "+h+" sample";const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("Dashboard frame timed out")),18000);frame.onload=()=>{clearTimeout(timeout);resolve();};});
  frame.src="../index.html?qa=3.7.0";$("preview").replaceChildren(frame);$("previewSize").textContent="Current frame: "+w+" × "+h;await ready;frame.scrollIntoView({block:"nearest"});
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
  // Exercise category motion without changing saved shortcuts or preferences.
  const reduced=win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const categories=[...d.querySelectorAll(".category-button")];
  const checked=w===1440?categories:categories.filter(b=>["daily","ai","study"].includes(b.dataset.category));
  let flightsOK=true;
  for(const button of checked){
   button.click();const origin=rect(button),icons=[...d.querySelectorAll("#sections .app-icon")];
   if(!icons.length)continue; // Empty user-customized category is valid.
   const animations=icons.map(icon=>icon.getAnimations()[0]);
   if(reduced){flightsOK&&=animations.every(a=>!a);continue;}
   if(animations.some(a=>!a)){flightsOK=false;continue;}
   const timings=animations.map(a=>a.effect.getTiming().delay),frames=animations.map(a=>a.effect.getKeyframes()[0]);
   const staggerOK=timings.every((delay,i)=>i===0?delay===0:delay>timings[i-1]);
   animations.forEach(a=>a.finish());
   const originsOK=icons.every((icon,i)=>{const end=rect(icon),matrix=new win.DOMMatrixReadOnly(frames[i].transform);return Math.abs(end.left+end.width/2+matrix.m41-origin.left-origin.width/2)<2&&Math.abs(end.top+end.height/2+matrix.m42-origin.top-origin.height/2)<2;});
   flightsOK&&=staggerOK&&originsOK;
  }
  // Temporarily emulate the browser network status inside this test frame only.
  const oldOnline=Object.getOwnPropertyDescriptor(win.navigator,"onLine"),badge=get("connection");
  const savedLang=root.lang,savedTheme=root.dataset.theme;
  let controlsOK=!get("fullscreenBtn");
  try{
   for(const theme of ["dark","light"]){
    root.dataset.theme=theme;
    for(const lang of ["en","bn"]){
     win.applyLanguage(lang);
     Object.defineProperty(win.navigator,"onLine",{configurable:true,value:false});win.dispatchEvent(new win.Event("offline"));
     const actions=rect(d.querySelector(".header-actions")),logoRect=rect(d.querySelector(".brand"));
     controlsOK&&=!badge.hidden&&win.getComputedStyle(badge).display!=="none"&&get("connectionLabel").textContent===(lang==="bn"?"অফলাইন":"Offline")&&root.scrollWidth<=root.clientWidth+1&&(logoRect.right<=actions.left+1||logoRect.bottom<=actions.top+1);
     controlsOK&&=get("langSwitch").dataset.language===lang&&get(lang==="en"?"langEn":"langBn").getAttribute("aria-pressed")==="true";
     Object.defineProperty(win.navigator,"onLine",{configurable:true,value:true});win.dispatchEvent(new win.Event("online"));
     controlsOK&&=badge.hidden&&win.getComputedStyle(badge).display==="none";
    }
   }
  }finally{
   if(oldOnline)Object.defineProperty(win.navigator,"onLine",oldOnline);else delete win.navigator.onLine;
   root.dataset.theme=savedTheme;win.applyLanguage(savedLang);win.dispatchEvent(new win.Event(win.navigator.onLine?"online":"offline"));
   categories.find(b=>b.dataset.category==="daily")?.click();
   d.querySelectorAll("#sections .app-icon,#sections .app-text").forEach(e=>e.getAnimations().forEach(a=>{try{a.finish();}catch{}}));
  }
  const drawer=get("settingsDialog");get("settingsBtn").click();await frameWait(100);drawer.getAnimations().forEach(a=>{try{a.finish();}catch{}});await frameWait(160);const box=rect(drawer),body=d.querySelector(".settings-drawer-body");
  const drawerClient=root.clientWidth,settingsOK=drawer.open&&box.left>=-1&&box.right<=drawerClient+1&&box.bottom<=win.innerHeight+1&&body.scrollWidth<=body.clientWidth+2;
  const drawerWasOpen=drawer.open,bodyScroll=body.scrollWidth,bodyClient=body.clientWidth;drawer.close();await frameWait(60);
  const notes=[...(!flightsOK?["icon flight origin or stagger failed"]:[]),...(!controlsOK?["language or offline header failed"]:[]),...(!outerFits?["horizontal overflow "+(root.scrollWidth-client)+"px"]:[]),...(!headerFits?["header overlap"]:[]),...(!gearFits?["gear outside viewport"]:[]),...(!logoOK?["logo missing"]:[]),...overflowing.map(x=>x+" overflow"),...(!settingsOK?["drawer open="+drawerWasOpen+", x="+Math.round(box.left)+"…"+Math.round(box.right)+"/"+drawerClient+", bottom="+Math.round(box.bottom)+"/"+win.innerHeight+", content="+bodyScroll+"/"+bodyClient]:[])];
  return {mainOK:mainOK&&flightsOK&&controlsOK,settingsOK,cols,notes,client};
 }
 async function run(){if(running)return;running=true;$("run").disabled=true;$("results").replaceChildren();let passed=0;
 for(const [w,h] of sizes){$("status").textContent="Checking "+w+" × "+h+"…";const row=document.createElement("tr");$("results").append(row);add(row,w+" × "+h);
  try{const result=await test(w,h);add(row,result.mainOK?"PASS":"FAIL",result.mainOK);add(row,result.settingsOK?"PASS":"FAIL",result.settingsOK);add(row,result.cols+" columns");add(row,result.notes.join("; ")||"Layout, icon flights, language and offline controls passed");if(result.mainOK&&result.settingsOK)passed++;}
  catch(e){add(row,"ERROR",false);add(row,"—");add(row,"—");add(row,e.message);}
 }$("status").textContent=passed+" of "+sizes.length+" viewport checks passed";$("run").disabled=false;running=false;}
 $("run").onclick=run;run();
})();
