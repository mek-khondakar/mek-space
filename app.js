"use strict";
const $ = id => document.getElementById(id);
const baseCategories = [
 {id:"ai", name:"AI tools", color:"#a6f0d3"},
 {id:"daily", name:"Daily essentials", color:"#7fb4ff"},
 {id:"dev", name:"Developer tools", color:"#be9cff"},
 {id:"study", name:"Study & productivity", color:"#ffca83"},
 {id:"social", name:"Social & entertainment", color:"#f3a4bb"},
 {id:"personal", name:"Personal", color:"#c1d4a0"}
];
let categories=[...baseCategories];
const defaults = [
 ["ai","ChatGPT","https://chatgpt.com/","CG","#d7f8e9","#124d3e"],
 ["ai","Claude","https://claude.ai/","Cl","#e8a98c","#462113"],
 ["ai","Gemini","https://gemini.google.com/","G","#c8d7ff","#343b94"],
 ["ai","Perplexity","https://www.perplexity.ai/","P","#9bdfde","#11494e"],
 ["ai","Copilot","https://copilot.microsoft.com/","Co","#bcd3fc","#30428b"],
 ["ai","DeepSeek","https://chat.deepseek.com/","DS","#c4d7ff","#2245a4"],
 ["ai","Grok","https://grok.com/","X","#e5e7eb","#101317"],
 ["ai","NotebookLM","https://notebooklm.google.com/","N","#e1d5ff","#4b327d"],
 ["daily","Gmail","https://mail.google.com/","M","#f9d6d5","#a62b2b"],
 ["daily","Google Drive","https://drive.google.com/","D","#d4f0d8","#267143"],
 ["daily","Google Calendar","https://calendar.google.com/","31","#d7e7ff","#1a54b6"],
 ["daily","Google Maps","https://maps.google.com/","↗","#d1f0dc","#197644"],
 ["daily","WhatsApp","https://web.whatsapp.com/","W","#c4f5d9","#155f3a"],
 ["daily","Google Translate","https://translate.google.com/","文","#d7e7ff","#2052a0"],
 ["dev","GitHub","https://github.com/","GH","#e2e5eb","#242830"],
 ["dev","Stack Overflow","https://stackoverflow.com/","SO","#ffe3c7","#9f4d0b"],
 ["dev","MDN Web Docs","https://developer.mozilla.org/","MDN","#e1e5ee","#202631"],
 ["dev","CodePen","https://codepen.io/","CP","#e3e4eb","#272936"],
 ["dev","Vercel","https://vercel.com/","▲","#e4e7ec","#18191b"],
 ["dev","Netlify","https://app.netlify.com/","N","#b9eeef","#18575a"],
 ["study","Google Docs","https://docs.google.com/","D","#d5e3ff","#2150a1"],
 ["study","Google Sheets","https://sheets.google.com/","S","#d2eedb","#1f6c38"],
 ["study","Notion","https://www.notion.so/","N","#e9e5e1","#262521"],
 ["study","Canva","https://www.canva.com/","C","#bfe9ed","#2852a0"],
 ["study","W3Schools","https://www.w3schools.com/","W3","#c7eddc","#146644"],
 ["study","freeCodeCamp","https://www.freecodecamp.org/","fC","#e0def3","#322758"],
 ["social","YouTube","https://www.youtube.com/","▶","#ffd6d7","#ae1925"],
 ["social","LinkedIn","https://www.linkedin.com/","in","#c5ddfa","#17589f"],
 ["social","Facebook","https://www.facebook.com/","f","#cfe0ff","#2154b4"],
 ["social","Instagram","https://www.instagram.com/","IG","#f6cbe0","#9f315f"],
 ["social","Messenger","https://www.messenger.com/","M","#decfff","#6335ae"],
 ["social","Spotify","https://open.spotify.com/","♫","#ccf5d9","#1a6540"],
 ["personal","GitHub profile settings","https://github.com/settings/profile","MEK","#c6e8d3","#24513b"],
 ["personal","LinkedIn network","https://www.linkedin.com/mynetwork/","in","#c5ddfa","#17589f"]
].map(([category,name,url,icon,bg,fg],i)=>({id:"default-"+i,category,name,url,icon,bg,fg}));
const iconShapes=[["rounded","Rounded square"],["circle","Circle"],["hexagon","Hexagon"],["triangle","Triangle"],["bloom","Bloom"],["shield","Shield"],["pebble","Pebble"],["diamond","Diamond"],["leaf","Leaf"],["clover","Clover"],["arch","Arch"],["seal","Seal"]];
const isShape=value=>iconShapes.some(([id])=>id===value);
const defaultIconShapes=(list=categories)=>Object.fromEntries(list.map(c=>[c.id,"rounded"]));
const widgetNames={weather:"Weather",audio:"Audio Orbit",tasks:"Tasks",focus:"Focus session",notes:"Quick notes",calendar:"Calendar",world:"World clock",daylight:"Daylight",moon:"Moon phase",countdown:"Countdown journey",activity:"Task activity",phrases:"Phrase of the moment",dice:"Quick dice",reminders:"Reminders"};
const defaultSettings={name:"",language:"en",theme:"dark",clockFormat:"12",openMode:"same",engine:"google",showSeconds:true,widgets:Object.keys(widgetNames),widgetVersion:4,wallpaper:"",iconShapes:defaultIconShapes(),...MekStudio.settings({},Object.keys(widgetNames))};
const groupIcons={all:"▦",ai:"✦",daily:"⌂",dev:"‹/›",study:"✎",social:"♫",personal:"◉"};
const groupColors={all:"#747fba",daily:"#4daaa1",ai:"#9264cf",dev:"#5e91d4",study:"#d1985b",social:"#cb719e",personal:"#5caa7e"};

const key="mek-new-tab-v3";
function validUrl(raw) {
  let input=raw.trim();
  if(!input)throw Error("Enter a website address.");
  if(!/^[a-z][a-z\d+.-]*:\/\//i.test(input)) input="https://"+input;
  const url=new URL(input);
  if(!["http:","https:"].includes(url.protocol)||!url.hostname||url.username||url.password)throw Error("Please enter a valid HTTP or HTTPS website address.");
  return url.href;
}
function sanitize(data){
 if(!data||!Array.isArray(data.shortcuts)||!data.settings||typeof data.settings!=="object"||Array.isArray(data.settings))throw Error("This is not a valid MEK backup.");
 const custom=MekStudio.categories(data.settings.customCategories),allowedCategories=[...baseCategories,...custom];
 const seen=new Set();
 const shortcuts=data.shortcuts.map((s,i)=>{
  if(!s||typeof s.name!=="string"||!s.name.trim()||typeof s.url!=="string"||!allowedCategories.some(c=>c.id===s.category))throw Error("A shortcut in this backup is invalid.");
  let id=typeof s.id==="string"&&s.id.length<100&&!seen.has(s.id)?s.id:crypto.randomUUID();seen.add(id);
  return {id,name:s.name.trim().slice(0,40),url:validUrl(s.url),category:s.category,icon:typeof s.icon==="string"?s.icon.slice(0,4):initials(s.name),bg:/^#[\da-f]{6}$/i.test(s.bg)?s.bg:"#2e3a52",fg:/^#[\da-f]{6}$/i.test(s.fg)?s.fg:"#ffffff",shape:isShape(s.shape)?s.shape:"category"};
 });
 if(shortcuts.length>1000)throw Error("Backup exceeds the 1,000 shortcut limit.");
 const d=data.settings, settings={...defaultSettings,...MekStudio.settings(d,Object.keys(widgetNames)),iconShapes:defaultIconShapes(allowedCategories)};
 if(d.iconShapes&&typeof d.iconShapes==="object")for(const c of allowedCategories){if(isShape(d.iconShapes[c.id]))settings.iconShapes[c.id]=d.iconShapes[c.id];}
 if(typeof d.name==="string")settings.name=d.name.trim().slice(0,40);
 for(const [prop,allowed] of Object.entries({theme:["dark","light","ocean","system"],clockFormat:["12","24"],openMode:["same","new"],engine:["google","bing","duckduckgo"]}))if(allowed.includes(d[prop]))settings[prop]=d[prop];
 settings.language=d.language==="bn"?"bn":"en";
 settings.showSeconds=typeof d.showSeconds==="boolean"?d.showSeconds:true;
 if(Array.isArray(d.widgets)){const added=["daylight","moon","countdown","activity","phrases","dice"];settings.widgets=Object.keys(widgetNames).filter(w=>d.widgets.includes(w)||((d.widgetVersion??0)<2&&added.includes(w))||w==="weather"&&d.language===undefined||w==="reminders"&&(d.widgetVersion??0)<3||w==="audio"&&(d.widgetVersion??0)<4);}
 if(typeof d.wallpaper==="string"&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.wallpaper)&&d.wallpaper.length<=2800000)settings.wallpaper=d.wallpaper;
 return {shortcuts,settings};
}
let hadSavedSettings=false;
let state={shortcuts:defaults.map(x=>({...x})),settings:{...defaultSettings}};
try{const saved=localStorage.getItem(key)||localStorage.getItem("mek-new-tab-v2")||localStorage.getItem("mek-new-tab-v1");if(saved){hadSavedSettings=true;state=sanitize(JSON.parse(saved));}}catch{}
categories=[...baseCategories,...state.settings.customCategories];
let active="daily", editing=null, toastTimer;
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{toast("Could not save settings in this browser.");return false;}}
function toast(message){$("toast").textContent=tr(message);$("toast").classList.add("active");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("active"),2500);}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function initials(name){return name.trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join("").toUpperCase()||"↗";}
const motionPreference=matchMedia("(prefers-reduced-motion: reduce)");
const popAnimations=new WeakMap();
const motionOff=()=>motionPreference.matches||state.settings.batterySaver;
const motionScale=()=>({slow:1.5,normal:1,fast:.65}[state.settings.motionSpeed]||1);
function glassPop(ornament){
 if(!ornament||motionOff()||typeof ornament.animate!=="function")return;
 popAnimations.get(ornament)?.cancel();
 popAnimations.set(ornament,ornament.animate([{transform:"scale(.85)",opacity:.75},{transform:"scale(1.15)",opacity:1,offset:.43},{transform:"scale(1)",opacity:1}],{duration:420*motionScale(),easing:"cubic-bezier(.2,.7,.3,1)"}));
}
function syncThemeButton(){
 const light=document.documentElement.dataset.theme==="light",button=$("themeBtn");
 button.setAttribute("aria-pressed",String(light));
 const label=tr(light?"Switch to dark mode":"Switch to light mode");
 button.setAttribute("aria-label",label);button.title=label;$("themeOrb").textContent=light?"☀":"☾";
}
function theme(){document.documentElement.dataset.theme=state.settings.theme==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):state.settings.theme;syncThemeButton();
const wall=document.querySelector(".wallpaper");wall.classList.toggle("custom",Boolean(state.settings.wallpaper));
if(state.settings.wallpaper)wall.style.setProperty("--custom-wallpaper",'url("'+state.settings.wallpaper+'")');else wall.style.removeProperty("--custom-wallpaper");
document.querySelectorAll("[data-widget]").forEach(w=>w.hidden=!state.settings.widgets.includes(w.dataset.widget));document.dispatchEvent(new Event("mek-settings-applied"));}
matchMedia("(prefers-color-scheme: light)").addEventListener("change",theme);
function drawDial(host,now,seconds){
 if(!host.querySelector(".dial-hand")){
  host.replaceChildren();
  for(let i=0;i<12;i++){
   const mark=el("span","dial-mark");mark.style.transform="rotate("+i*30+"deg)";host.append(mark);
  }
  for(const name of ["hours","minutes","seconds"])host.append(el("span","dial-hand "+name));
  host.append(el("span","dial-pin"));
 }
 const s=seconds?now.getSeconds():0,m=now.getMinutes()+s/60,h=now.getHours()%12+m/60;
 for(const [name,angle] of [["hours",h*30],["minutes",m*6],["seconds",s*6]]){
  const hand=host.querySelector("."+name);
  hand.hidden=name==="seconds"&&!seconds;
  hand.style.transform="rotate("+angle+"deg)";
 }
}
function tick(){
 const now=new Date(), parts=new Intl.DateTimeFormat(langLocale(),{hour:"2-digit",minute:"2-digit",...(state.settings.showSeconds?{second:"2-digit"}:{}),hourCycle:state.settings.clockFormat==="24"?"h23":"h12"}).formatToParts(now);
 const clock=$("clock"),sample=$("clockSample"),analog=document.documentElement.dataset.clockFont==="analog";
 const show=$("settingsDialog").open?$("showSeconds").checked:state.settings.showSeconds;
 if(analog){
  clock.setAttribute("role","img");clock.setAttribute("aria-label",now.toLocaleTimeString(langLocale(),{hour:"2-digit",minute:"2-digit",...(show?{second:"2-digit"}:{}),hour12:state.settings.clockFormat==="12"}));
  drawDial(clock,now,show);
 }else{
 clock.removeAttribute("role");clock.removeAttribute("aria-label");
 const digits=parts.filter(p=>["hour","minute","second"].includes(p.type));clock.replaceChildren();digits.forEach((p,i)=>{if(i)clock.append(el("span","clock-colon",":"));clock.append(el("span","clock-segment",p.value));});
 const dayPart=parts.find(p=>p.type==="dayPeriod");if(dayPart)clock.append(el("small",null,dayPart.value));
 }
 if(sample.dataset.sampleFont==="analog")drawDial(sample,now,show);
 else if(sample.dataset.sampleFont==="tiles"){
  if(!sample.querySelector(".clock-segment"))sample.replaceChildren(...["08","46","21"].flatMap((n,i)=>[...(i?[":"]:[]),el("span","clock-segment",n)]));
 }else if(sample.querySelector(".dial-hand,.clock-segment"))sample.textContent="08:46:21";
 $("date").textContent=now.toLocaleDateString(langLocale(),{weekday:"long",month:"long",day:"numeric",year:"numeric"});
 // Some browser/locale combinations silently fall back to Gregorian dates. Only show a genuine civil Hijri date.
 const hijri=new Intl.DateTimeFormat(langLocale(),{calendar:"islamic-civil",day:"numeric",month:"short",year:"numeric"});
 const validHijri=hijri.resolvedOptions().calendar==="islamic-civil";
 $("hijri").textContent=validHijri?hijri.format(now)+" "+tr("(calc.)"):"";
 $("banglaDate").textContent=MekStudio.calendarLabel(now,"bangla",langLocale(),true);$("hijri").hidden=!validHijri;document.querySelector(".date-separator").hidden=!validHijri;
 const hour=now.getHours();$("greeting").textContent=tr(hour<12?"Good morning":hour<17?"Good afternoon":"Good evening")+(state.settings.name?", "+state.settings.name:"")+".";
}
/* A persistent indicator follows the active category, even across wrapped rows. */
const tabNav=$("tabs"),tabIndicator=el("span","tab-indicator");
tabIndicator.setAttribute("aria-hidden","true");tabIndicator.hidden=true;tabNav.append(tabIndicator);
const tabButtons=new Map();
let tabAnimation=null,indicatorReady=false,indicatorTarget=null,resizeFrame=0;
function tabRect(node){const parent=tabNav.getBoundingClientRect(),rect=node.getBoundingClientRect();return {x:rect.left-parent.left-tabNav.clientLeft,y:rect.top-parent.top-tabNav.clientTop,w:rect.width,h:rect.height};}
function tabFrame(r){return {transform:"translate3d("+r.x+"px,"+r.y+"px,0)",width:r.w+"px",height:r.h+"px"};}
function syncTabIndicator(animate=false){
 const target=tabButtons.get(active);if(!target)return;
 const to=tabRect(target);if(!to.w||!to.h)return;
 // Resize and language changes reposition the indicator without overshooting a row.
 if(!animate&&indicatorTarget&&["x","y","w","h"].every(k=>Math.abs(indicatorTarget[k]-to[k])<.25))return;
 const from=indicatorReady?tabRect(tabIndicator):to;
 tabAnimation?.cancel();tabAnimation=null;
 tabIndicator.hidden=false;Object.assign(tabIndicator.style,tabFrame(to));indicatorTarget=to;
 if(indicatorReady&&animate&&!motionOff()&&typeof tabIndicator.animate==="function"){
  const sameRow=Math.abs(from.y-to.y)<5;
  const width=sameRow?Math.min(tabNav.clientWidth,Math.max(from.w,to.w)+Math.min(Math.abs(from.x-to.x)*.24,32)):(from.w+to.w)/2;
  const midX=Math.max(0,Math.min(tabNav.clientWidth-width,(from.x+from.w/2+to.x+to.w/2)/2-width/2));
  const mid={x:midX,y:(from.y+to.y)/2,w:width,h:(from.h+to.h)/2};
  tabAnimation=tabIndicator.animate([tabFrame(from),{...tabFrame(mid),offset:.5},tabFrame(to)],{duration:430*motionScale(),easing:"cubic-bezier(.22,.75,.28,1)"});
 }
 indicatorReady=true;tabNav.classList.add("has-indicator");
}
function queueTabResize(){
 if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;syncTabIndicator(false);});
}
function rebuildTabs(){for(const b of tabButtons.values())b.remove();tabButtons.clear();indicatorReady=false;indicatorTarget=null;
for(const c of [categories.find(x=>x.id==="daily"),...categories.filter(x=>x.id!=="daily"),{id:"all",name:"All links"}]){
 const b=el("button","category-button"),icon=el("span","group-icon",groupIcons[c.id]||"✳");icon.setAttribute("aria-hidden","true");icon.style.setProperty("--group-color",groupColors[c.id]||c.color);b.append(icon,el("span","category-label",tr(c.name)));b.type="button";b.dataset.category=c.id;b.dataset.label=c.name;
 b.onclick=()=>{if(active!==c.id) $("filter").value="";active=c.id;render(true);glassPop(icon);};tabNav.append(b);tabButtons.set(c.id,b);
}
if(!tabButtons.has(active))active="daily";queueTabResize();}
rebuildTabs();
if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(queueTabResize);observer.observe(tabNav);for(const b of tabButtons.values())observer.observe(b);}
window.addEventListener("resize",queueTabResize,{passive:true});document.fonts?.ready.then(queueTabResize);
// Keep brand logos and their legibility while allowing per-category and per-app shapes.
let pendingShapes={};
function categoryShape(category){return pendingShapes[category]??state.settings.iconShapes?.[category]??"rounded";}
function effectiveShape(s){return isShape(s.shape)?s.shape:categoryShape(s.category);}
// Match the icon surface to the packaged artwork only.
const brandSurface={
  0:'paper',5:'paper',7:'paper',12:'paper',14:'paper',22:'paper',24:'paper',32:'paper',
  1:'clay',23:'lagoon',15:'#ff5e00',16:'#15141a',17:'#181921',18:'#000000',19:'#131619',25:'#0a0a23'
};
const brandMasks=new Map();
function fitBrand(icon,img,id){
 const surface=brandSurface[Number(id.slice(8))];
 if(!surface)return;
 if(surface.startsWith('#')){
  icon.dataset.surface='solid';
  icon.style.setProperty('--brand-base',surface);
 }else if(surface==='paper')icon.dataset.surface='paper';
 else{
  // Two gradient tiles contain white lettering. Extract the mark at native size
  // and let the full shortcut shape carry the gradient, even on triangles.
  if(!brandMasks.has(id)){
   try{
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
    for(let i=0;i<p.length;i+=4){
     const base=surface==='clay'?97:74;
     p[i+3]=255*Math.max(0,(Math.min(p[i],p[i+1],p[i+2])-base)/(255-base));
     p[i]=p[i+1]=p[i+2]=255;
    }
    ctx.putImageData(pixels,0,0);brandMasks.set(id,canvas.toDataURL());
   }catch{return}
  }
  icon.dataset.surface=surface;
  img.onload=null;img.src=brandMasks.get(id);
 }
}
function makeAppIcon(s,allowRemote=true){
 const icon=el("span","app-icon"+(s.icon.length>2?" wide":""),s.icon);
 icon.dataset.shape=effectiveShape(s);icon.setAttribute("aria-hidden","true");icon.style.setProperty("--ibg",s.bg);icon.style.setProperty("--ifg",s.fg);
 const hostname=new URL(s.url).hostname;
 const original=defaults.find(d=>d.url===s.url)||defaults.find(d=>new URL(d.url).hostname===hostname);
 const img=el("img","app-logo");img.alt="";img.loading="eager";img.decoding="async";
 img.onload=()=>{if(original){icon.dataset.no=original.id.slice(8);fitBrand(icon,img,original.id);}icon.textContent="";icon.classList.add("logo-ready");icon.append(img);};
 img.onerror=()=>img.remove();
 if(original)img.src=typeof PREVIEW_LOGOS!=="undefined"?PREVIEW_LOGOS[original.id]:"logos/"+original.id+".png";
 else if(allowRemote&&hostname.includes(".")&&!/^(?:localhost|\d+\.\d+\.\d+\.\d+|\[.+\])$|\.(?:local|internal|localhost|test)$/i.test(hostname))img.src="https://www.google.com/s2/favicons?domain="+encodeURIComponent(hostname)+"&sz=64";
 return icon;
}
// Measure the selected button and each final icon in the same viewport, then
// animate from the button centre. No duplicate nodes or layout reflows per frame.
let shortcutFlights=[];
function cancelShortcutFlights(){for(const a of shortcutFlights)a.cancel();shortcutFlights=[];}
function launchShortcuts(sections){
 if(motionOff())return;
 const source=tabButtons.get(active),icons=[...sections.querySelectorAll(".app-icon")];
 if(!source||!icons.length||typeof icons[0].animate!=="function")return;
 const origin=source.getBoundingClientRect(),cx=origin.left+origin.width/2,cy=origin.top+origin.height/2;
 const positions=icons.map(icon=>({icon,rect:icon.getBoundingClientRect()}));
 const stagger=Math.min(52,280/Math.max(1,icons.length-1));
 positions.forEach(({icon,rect},index)=>{
  if(!rect.width||!rect.height)return;
  const dx=cx-(rect.left+rect.width/2),dy=cy-(rect.top+rect.height/2);
  const startScale=Math.min(.29,Math.max(.15,origin.height/rect.height*.44));
  const frames=[
   {transform:`translate3d(${dx}px,${dy}px,0) scale(${startScale})`,opacity:.05,offset:0},
   {transform:`translate3d(${dx*.88}px,${dy*.58}px,0) scale(.58)`,opacity:.83,offset:.33},
   {transform:`translate3d(${dx*.21}px,${dy*.12}px,0) scale(.94)`,opacity:1,offset:.78},
   {transform:"translate3d(0,0,0) scale(1)",opacity:1,offset:1}
  ];
  shortcutFlights.push(icon.animate(frames,{duration:570*motionScale(),delay:index*stagger*motionScale(),easing:"cubic-bezier(.2,.7,.3,1)",fill:"backwards"}));
  const label=icon.parentElement.querySelector(".app-text");
  if(label)shortcutFlights.push(label.animate([{opacity:0,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:230*motionScale(),delay:(index*stagger+320)*motionScale(),easing:"ease-out",fill:"backwards"}));
 });
}
window.addEventListener("resize",cancelShortcutFlights,{passive:true});
motionPreference.addEventListener("change",cancelShortcutFlights);
function render(animate=false){
 cancelShortcutFlights();
 tabNav.setAttribute("aria-label",tr("Shortcut categories"));
 for(const [id,b] of tabButtons){b.querySelector(".category-label").textContent=tr(b.dataset.label);b.setAttribute("aria-pressed",String(active===id));}
 syncTabIndicator(animate===true);
 $("groupTitle").textContent=tr(active==="all"?"All shortcuts":categories.find(c=>c.id===active).name);
 const filter=$("filter").value.toLowerCase().trim();
 const matches=state.shortcuts.filter(s=>(active==="all"||s.category===active)&&(!filter||[s.name,tr(s.name),s.url,categories.find(c=>c.id===s.category).name,tr(categories.find(c=>c.id===s.category).name)].join(" ").toLowerCase().includes(filter)));
 $("shortcutCount").textContent=localeCode==="bn"?numeral(matches.length)+"টি শর্টকাট"+(matches.length!==state.shortcuts.length?" / "+numeral(state.shortcuts.length):""):matches.length+" shortcut"+(matches.length===1?"":"s")+(matches.length!==state.shortcuts.length?" of "+state.shortcuts.length:"");
 const sections=$("sections");sections.replaceChildren();
 if(!matches.length){sections.append(el("div","empty",tr("No shortcuts here. Manage apps in Settings or try another search.")));return;}
 for(const c of categories){
  const items=matches.filter(s=>s.category===c.id);if(!items.length)continue;
  const section=el("section"), h=el("h3","section-title"), dot=el("span","category-dot");dot.style.setProperty("--category-color",c.color);h.append(dot,document.createTextNode(tr(c.name)),el("small",null,numeral(items.length)));if(active==="all")section.append(h);
  const grid=el("div","app-grid");grid.style.setProperty("--cols",String(Math.max(4,Math.min(8,items.length))));
  for(const s of items){
   const card=el("div","app-card"), a=el("a","app-link");
   a.href=s.url;a.target=state.settings.openMode==="new"?"_blank":"_self";a.rel="noopener noreferrer";a.title=tr(s.name);
   const icon=makeAppIcon(s),desc=el("span","app-text");
   desc.append(el("strong",null,tr(s.name)),el("small",null,new URL(s.url).hostname.replace(/^www\./,"")));a.append(icon,desc);card.append(a);grid.append(card);
  }section.append(grid);sections.append(section);
 }
 if(animate===true)launchShortcuts(sections);
}
// The launcher is read-only; every shortcut mutation is reached through Settings > Manage apps.
const managerCategory=$("managerCategory"),managerBrowse=$("managerBrowse"),managerEditor=$("managerEditor");
function option(value,label){const o=el("option",null,tr(label));o.dataset.i18n=label;o.value=value;return o;}
function refreshCategories(){const prev=managerCategory.value,editor=$("shortcutCategory").value;categories=[...baseCategories,...state.settings.customCategories];rebuildTabs();managerCategory.replaceChildren();$("shortcutCategory").replaceChildren();for(const c of [categories.find(c=>c.id==="daily"),...categories.filter(c=>c.id!=="daily")]){managerCategory.append(option(c.id,c.name));$("shortcutCategory").append(option(c.id,c.name));}managerCategory.value=categories.some(c=>c.id===prev)?prev:"daily";$("shortcutCategory").value=categories.some(c=>c.id===editor)?editor:managerCategory.value;}
refreshCategories();
$("shortcutShape").append(option("category","Use category shape"));
for(const [id,label] of iconShapes)$("shortcutShape").append(option(id,label));
managerCategory.value="daily";
function commitApps(next){
 const old=state;state=next;if(save())return true;state=old;return false;
}
function renderManager(){
 const category=managerCategory.value,apps=state.shortcuts.filter(s=>s.category===category),label=tr("Category icon shape");
 $("categoryShapes").setAttribute("aria-label",label);managerCategory.setAttribute("aria-label",tr("Category"));
 const shapes=$("categoryShapes");shapes.replaceChildren();
 for(const [id,name] of iconShapes){
  const button=el("button","shape-choice");button.type="button";button.dataset.shape=id;
  button.setAttribute("aria-pressed",String(categoryShape(category)===id));
  const sample=el("span","shape-sample");sample.dataset.shape=id;sample.setAttribute("aria-hidden","true");
  button.append(sample,el("span",null,tr(name)));button.onclick=()=>{
   pendingShapes[category]=id;
   render();renderManager();
   shapes.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };shapes.append(button);
 }
 const list=$("managerList");list.setAttribute("aria-label",tr("Apps in this category"));list.replaceChildren();
 $("managerCount").textContent=numeral(apps.length)+" "+tr(apps.length===1?"app":"apps");
 if(!apps.length)list.append(el("p","manager-empty",tr("No apps in this category.")));
 for(const app of apps){
  const row=el("button","manager-app");row.type="button";row.setAttribute("aria-label",tr("Edit app")+": "+app.name);
  const info=el("span","manager-app-info");info.append(el("strong",null,tr(app.name)),el("small",null,new URL(app.url).hostname));
  row.append(makeAppIcon(app),info,el("span","manager-edit-chevron","›"));row.onclick=()=>openShortcut(app);list.append(row);
 }
}
function updateEditorPreview(){
 const old=state.shortcuts.find(s=>s.id===editing),name=$("shortcutName").value.trim()||tr("New app");
 let url;try{url=validUrl($("shortcutUrl").value);}catch{url=old?.url||"https://example.com/";}
 const app={...old,category:$("shortcutCategory").value,shape:$("shortcutShape").value,name,url,icon:old?.name===name?old.icon:initials(name),bg:old?.bg||"#344964",fg:old?.fg||"#e8f2ff"};
 const preview=$("editorPreview");preview.replaceChildren(makeAppIcon(app,false),el("strong",null,name));
}
function openShortcut(s){
 if(!$("settingsDialog").open)return;
 editing=s?.id||null;managerBrowse.hidden=true;managerEditor.hidden=false;
 $("shortcutTitle").textContent=tr(s?"Edit app":"Add app");$("shortcutName").value=s?.name||"";$("shortcutUrl").value=s?.url||"";
 $("shortcutCategory").value=s?.category||managerCategory.value;$("shortcutShape").value=isShape(s?.shape)?s.shape:"category";
 $("deleteBtn").hidden=!s;$("formError").textContent="";updateEditorPreview();$("shortcutName").focus({preventScroll:true});managerEditor.scrollIntoView({block:"nearest"});
}
function closeShortcutEditor(){
 editing=null;managerEditor.hidden=true;managerBrowse.hidden=false;$("formError").textContent="";renderManager();
}
managerCategory.onchange=renderManager;
$("managerAdd").onclick=()=>openShortcut(null);
$("managerBack").onclick=()=>{closeShortcutEditor();$("managerAdd").focus({preventScroll:true});};
$("shortcutCategory").onchange=updateEditorPreview;$("shortcutShape").onchange=updateEditorPreview;
// Avoid external favicon requests while the user is typing a URL; preview when editing is complete.
$("shortcutUrl").onchange=updateEditorPreview;$("shortcutName").onchange=updateEditorPreview;
$("saveAppBtn").onclick=()=>{
 if(!$("settingsDialog").open||managerEditor.hidden)return;
 try{
  const name=$("shortcutName").value.trim();if(!name)throw Error("Enter a shortcut name.");
  const url=validUrl($("shortcutUrl").value),category=$("shortcutCategory").value,shape=$("shortcutShape").value;
  if(!categories.some(c=>c.id===category)||!(shape==="category"||isShape(shape)))throw Error("Choose a valid category and shape.");
  let shortcuts=[...state.shortcuts];
  if(editing){
   const index=shortcuts.findIndex(x=>x.id===editing);if(index<0)throw Error("Shortcut no longer exists.");
   const old=shortcuts[index];shortcuts[index]={...old,name,url,category,shape,icon:old.name===name?old.icon:initials(name)};
  }else{
   if(shortcuts.length>=1000)throw Error("Shortcut limit reached.");
   shortcuts.push({id:crypto.randomUUID(),name,url,category,shape,icon:initials(name),bg:"#344964",fg:"#e8f2ff"});
  }
  if(!commitApps({...state,shortcuts})){ $("formError").textContent=tr("Could not save settings in this browser.");return;}
  managerCategory.value=category;closeShortcutEditor();render();toast("Shortcut saved.");$("managerAdd").focus({preventScroll:true});
 }catch(err){$("formError").textContent=tr(err.message);}
};
$("deleteBtn").onclick=()=>{
 if(!$("settingsDialog").open||managerEditor.hidden)return;
 const app=state.shortcuts.find(x=>x.id===editing);
 if(!app||!confirm(localeCode==="bn"?app.name+" শর্টকাটটি মুছে ফেলবেন?":"Delete "+app.name+" from your shortcuts?"))return;
 if(!commitApps({...state,shortcuts:state.shortcuts.filter(x=>x.id!==app.id)})){$("formError").textContent=tr("Could not save settings in this browser.");return;}
 managerCategory.value=app.category;closeShortcutEditor();render();toast("Shortcut deleted.");$("managerAdd").focus({preventScroll:true});
};
managerEditor.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("input")){e.preventDefault();$("saveAppBtn").click();}});
document.addEventListener("mek-language",()=>{renderManager();if(!managerEditor.hidden){$("shortcutTitle").textContent=tr(editing?"Edit app":"Add app");updateEditorPreview();}});
$("filter").addEventListener("input",render);
let pendingWallpaper="";
function fillSettings(){pendingShapes={};managerCategory.value=active==="all"?"daily":active;closeShortcutEditor();pendingWallpaper=state.settings.wallpaper;$("language").value=state.settings.language;$("wallpaperFile").value="";$("showSeconds").checked=state.settings.showSeconds;for(const input of $("widgetOptions").querySelectorAll("input"))input.checked=state.settings.widgets.includes(input.value);for(const [id,p] of Object.entries({displayName:"name",theme:"theme",clockFormat:"clockFormat",openMode:"openMode"}))$(id).value=state.settings[p];$("settingsStatus").textContent="";document.dispatchEvent(new Event("mek-settings-fill"));}
for(const [id,name] of Object.entries(widgetNames)){const label=el("label","switch-line"),input=el("input");input.type="checkbox";input.value=id;const text=el("span",null,tr(name));text.dataset.i18n=name;label.append(input,text);$("widgetOptions").append(label);}
$("wallpaperFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2000000){$("settingsStatus").textContent=tr("Choose a PNG, JPG or WebP under 2 MB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>{if(!$("settingsDialog").open||$("wallpaperFile").files[0]!==file)return;pendingWallpaper=reader.result;document.dispatchEvent(new Event("mek-settings-preview"));$("settingsStatus").textContent=tr("Wallpaper ready. Save settings to apply.");};reader.readAsDataURL(file);};
$("clearWallpaper").onclick=()=>{pendingWallpaper="";$("wallpaperFile").value="";document.dispatchEvent(new Event("mek-settings-preview"));$("settingsStatus").textContent=tr("Default wallpaper selected. Save to apply.");};
const settingsPanel=$("settingsDialog"),settingsGear=$("settingsBtn"),settingsSearch=$("settingsSearch");
let settingsTrigger=null,groupsBeforeSearch=null;
function settingsGroups(){return Array.from($("settingsGroups").querySelectorAll(".setting-group"));}
function filterSettings(){
 const q=settingsSearch.value.trim().toLowerCase(),groups=settingsGroups();
 if(q&&!groupsBeforeSearch)groupsBeforeSearch=new Set(groups.filter(g=>g.open).map(g=>g.id));
 let count=0;
 for(const group of groups){
  const match=!q||(group.dataset.keywords+" "+group.textContent).toLowerCase().includes(q);
  group.hidden=!match;if(match)count++;
  if(q)group.open=match;else if(groupsBeforeSearch)group.open=groupsBeforeSearch.has(group.id);
 }
 if(!q)groupsBeforeSearch=null;
 $("settingsEmpty").hidden=count>0;
}
function openSettings(trigger,groupId){
 if(settingsPanel.open){if(groupId){const g=$(groupId);settingsSearch.value="";filterSettings();g.open=true;g.scrollIntoView({block:"nearest",behavior:"smooth"});}return;}
 settingsTrigger=trigger;fillSettings();settingsSearch.value="";groupsBeforeSearch=null;
 for(const g of settingsGroups()){g.hidden=false;g.open=g.id===groupId;}
 $("settingsEmpty").hidden=true;
 settingsPanel.show();document.body.classList.add("settings-open");settingsGear.setAttribute("aria-expanded","true");
 settingsPanel.querySelector(".drawer-close").focus({preventScroll:true});
}
settingsGear.onclick=()=>{if(settingsPanel.open)settingsPanel.close();else openSettings(settingsGear);};
$("widgetSettings").onclick=()=>openSettings($("widgetSettings"),"widgetsGroup");
settingsSearch.addEventListener("input",filterSettings);
settingsPanel.addEventListener("close",()=>{const revert=Object.keys(pendingShapes).length>0;pendingShapes={};if(revert)render();closeShortcutEditor();document.body.classList.remove("settings-open");settingsGear.setAttribute("aria-expanded","false");settingsTrigger?.focus({preventScroll:true});settingsTrigger=null;theme();tick();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&settingsPanel.open&&!document.querySelector("dialog[open]:not(#settingsDialog)")){e.preventDefault();if(!managerEditor.hidden){closeShortcutEditor();$("managerAdd").focus({preventScroll:true});}else settingsPanel.close();}});

$("settingsForm").onsubmit=e=>{e.preventDefault();if(e.submitter!==$("settingsForm").querySelector(".settings-drawer-footer button[type=submit]")&&!managerEditor.hidden){$("saveAppBtn").click();return;}const name=$("displayName").value.trim();const previous=state.settings;state.settings={...previous,iconShapes:{...previous.iconShapes,...pendingShapes},name,language:$("language").value,theme:$("theme").value,clockFormat:$("clockFormat").value,openMode:$("openMode").value,showSeconds:$("showSeconds").checked,widgets:[...$("widgetOptions").querySelectorAll("input:checked")].map(x=>x.value),wallpaper:pendingWallpaper,...(window.mekStudioDraft?.()||{})};const ok=save();if(!ok){state.settings=previous;$("settingsStatus").textContent=tr("Could not save settings in this browser.");return;}pendingShapes={};applyLanguage(state.settings.language);theme();tick();render();reflectConnection();$("settingsDialog").close();toast("Settings saved.");};
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("exportBtn").onclick=()=>{try{const backup=MekData.exportBackup(localStorage,state),blob=new Blob([JSON.stringify(backup)],{type:"application/json"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="MEK-Space-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$("settingsStatus").textContent=tr(e.message);}};
$("importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>8e6)throw Error("Backup is too large.");const imported=MekData.validateBackup(JSON.parse(await file.text()),sanitize);if(!confirm(tr(imported.legacy?"Replace your current shortcuts and settings with this backup?":"Replace your dashboard settings and widget data with this backup?")))return;MekData.restore(localStorage,imported);state=imported.settings;refreshCategories();active="all";$("filter").value="";$("engine").value=state.settings.engine;applyLanguage(state.settings.language);theme();tick();render();reflectConnection();fillSettings();if(!imported.legacy)document.dispatchEvent(new Event("mek-data-restored"));$("settingsStatus").textContent=tr("Backup imported.");}catch(err){$("settingsStatus").textContent=tr(err.message);}finally{e.target.value="";}};

$("engine").value=state.settings.engine;
$("engine").onchange=()=>{state.settings.engine=$("engine").value;save();};
function buildSearchTarget(raw,engine){
 const query=raw.trim();if(!query)return null;let target;
 if(/^https?:\/\//i.test(query)||/^(?:localhost|[a-z\d-]+(?:\.[a-z\d-]+)+)(?::\d+)?(?:[/?#]\S*)?$/i.test(query)){try{target=validUrl(query);}catch{}}
 if(!target){const engines={google:"https://www.google.com/search?q=",bing:"https://www.bing.com/search?q=",duckduckgo:"https://duckduckgo.com/?q="};target=(engines[engine]||engines.google)+encodeURIComponent(query);}
 return target;
}
$("searchForm").onsubmit=e=>{e.preventDefault();const target=buildSearchTarget($("webSearch").value,state.settings.engine);if(target)location.assign(target);};
(()=>{
 const box=$("webSearch"),form=$("searchForm"),list=document.createElement("div"),key="mek-recent-search-v1";
 list.id="recentQueries";list.hidden=true;form.append(list);
 box.setAttribute("aria-controls",list.id);box.setAttribute("aria-expanded","false");
 const bn=()=>document.documentElement.lang==="bn";
 function read(){try{return JSON.parse(localStorage.getItem(key)||"[]").filter(q=>typeof q==="string").slice(0,15)}catch{return []}}
 function hide(){list.hidden=true;box.setAttribute("aria-expanded","false")}
 function show(){
  const q=box.value.trim().toLowerCase(),history=read();
  const items=history.filter(s=>s.toLowerCase().includes(q)).slice(0,5);
  const fallback=bn()?["আজকের আবহাওয়া","বাংলা ক্যালেন্ডার","অনুবাদ"]:["Weather today","Google Translate","World clock"];
  list.replaceChildren();
  function add(label,fn){let b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;list.append(b)}
  const heading=document.createElement("small");heading.textContent=items.length?(bn()?"সাম্প্রতিক সার্চ":"Recent searches"):(bn()?"সাজেশন":"Suggestions");list.append(heading);
  for(const s of items.length?items:q?[box.value.trim()]:fallback)add((items.length?"↶  ":"↗  ")+s,()=>{box.value=s;hide();form.requestSubmit()});
  if(history.length)add(bn()?"সার্চ ইতিহাস মুছুন":"Clear search history",()=>{try{localStorage.removeItem(key)}catch{}box.focus();show()});
  list.hidden=false;box.setAttribute("aria-expanded","true");
 }
 box.addEventListener("focus",show);box.addEventListener("click",show);box.addEventListener("input",show);
 document.addEventListener("pointerdown",e=>{if(!list.contains(e.target)&&e.target!==box)hide()});
 form.addEventListener("focusout",e=>{if(!list.contains(e.relatedTarget)&&e.relatedTarget!==box)hide()});
 form.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!list.hidden){e.preventDefault();box.focus();hide();return}
  if((e.target!==box&&!list.contains(e.target))||!["ArrowDown","ArrowUp"].includes(e.key))return;
  e.preventDefault();if(list.hidden)show();
  const nodes=[box,...list.querySelectorAll("button")];nodes[(nodes.indexOf(e.target)+(e.key==="ArrowDown"?1:-1)+nodes.length)%nodes.length].focus();
 });
 form.addEventListener("submit",()=>{
  const q=box.value.trim();hide();
  if(!q||q.length>150||/^(?:\S+:|\S+\.\S+|localhost\b)/i.test(q)||globalThis.chrome?.extension?.inIncognitoContext)return;
  try{localStorage.setItem(key,JSON.stringify([q,...read().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,15)))}catch{}
 },true);
})();

document.addEventListener("keydown",e=>{if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)&&!document.querySelector("dialog[open]")){e.preventDefault();$("webSearch").focus();}});
window.addEventListener("storage",e=>{
 if(e.key!==key||!e.newValue)return;
 try{state=sanitize(JSON.parse(e.newValue));refreshCategories();$("engine").value=state.settings.engine;applyLanguage(state.settings.language);theme();tick();render();reflectConnection();renderManager();}catch{}
});
let connectionUnverified=false;
function reflectConnection(){const status=MekData.connection(navigator.onLine,connectionUnverified),c=$("connection");$("connectionLabel").textContent=tr(status);c.hidden=!status;c.dataset.status=status==="Offline"?"offline":"unverified";c.title=tr(status==="Connection unverified"?"Weather service could not verify internet access.":"Offline");}
document.addEventListener("mek-connectivity",e=>{connectionUnverified=Boolean(e.detail?.unverified);reflectConnection();});
window.addEventListener("online",()=>{connectionUnverified=false;reflectConnection();});window.addEventListener("offline",reflectConnection);reflectConnection();
function changeLanguage(language,button){
 if(state.settings.language===language)return;
 state.settings.language=language;save();applyLanguage(language);syncThemeButton();tick();render();reflectConnection();if($("settingsDialog").open)$("language").value=language;glassPop(button.querySelector("span"));
}
$("langEn").onclick=()=>changeLanguage("en",$("langEn"));
$("langBn").onclick=()=>changeLanguage("bn",$("langBn"));
$("themeBtn").onclick=()=>{
 state.settings.theme=document.documentElement.dataset.theme==="light"?"dark":"light";save();theme();glassPop($("themeOrb"));
 if($("settingsDialog").open)$("theme").value=state.settings.theme;
};
applyLanguage(state.settings.language);theme();tick();let lastClockMinute=Math.floor(Date.now()/60000);setInterval(()=>{if(document.hidden)return;const minute=Math.floor(Date.now()/60000);if(state.settings.showSeconds||($("settingsDialog").open&&$("showSeconds").checked)||minute!==lastClockMinute){lastClockMinute=minute;tick();}},1000);document.addEventListener("visibilitychange",()=>{if(!document.hidden){lastClockMinute=Math.floor(Date.now()/60000);tick();}});render();reflectConnection();




