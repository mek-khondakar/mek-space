"use strict";
(() => {
  const $=id=>document.getElementById(id),clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const fmt=(n)=>numeral(Math.round(n));
  const dateKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const timeLabel=(h,m)=>numeral(String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"));
  const wallMinutes=s=>{const m=typeof s==="string"&&s.match(/T(\d{2}):(\d{2})/);return m?Number(m[1])*60+Number(m[2]):NaN;};
  function solar(){
    const cache=window.mekWeatherSnapshot?.(),d=cache?.data,offset=d?.utc_offset_seconds;
    const rise=d?.daily?.sunrise?.[0],set=d?.daily?.sunset?.[0],a=wallMinutes(rise),b=wallMinutes(set);
    const local=Number.isFinite(offset)?new Date(Date.now()+offset*1000):null;
    const good=local&&Number.isFinite(a)&&Number.isFinite(b)&&b>a&&rise.slice(0,10)===local.toISOString().slice(0,10)&&set.slice(0,10)===rise.slice(0,10);
    $("solarCity").textContent=cache?.city?.name?tr(cache.city.name):"—";
    $("solarOrb").hidden=!good;
    if(!good){$("solarTime").textContent=$("solarRise").textContent=$("solarSet").textContent="—";$("solarStatus").textContent=tr("Awaiting weather");return;}
    const minute=local.getUTCHours()*60+local.getUTCMinutes()+local.getUTCSeconds()/60,progress=clamp((minute-a)/(b-a));
    $("solarTime").textContent=timeLabel(local.getUTCHours(),local.getUTCMinutes());
    $("solarRise").textContent=numeral(rise.slice(11,16));$("solarSet").textContent=numeral(set.slice(11,16));
    $("solarStatus").textContent=tr(minute<a?"Before sunrise":minute>=b?"After sunset":"In daylight");
    const orb=$("solarOrb");orb.style.setProperty("--solar-x",(progress*100)+"%");orb.style.setProperty("--solar-y",(Math.sqrt(Math.max(0,1-(2*progress-1)**2))*100)+"%");orb.classList.toggle("night",minute<a||minute>=b);orb.textContent=minute<a||minute>=b?"☾":"☀";
  }
  // Mean synodic month, not a source of exact astronomical observation times.
  const lunarEpoch=Date.UTC(2000,0,6,18,14),lunarPeriod=29.530588853*86400000;
  const phases=["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent"];
  let lastMoon=-1, lunarTerrain=null, phaseAngle=0, moonRotation=0, exploring=false, moonVisible=true, moonRAF=0, lastDraw=0, lastTimestamp=0;
  const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
  const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
  function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),tx=smooth(x-ix),ty=smooth(y-iy);return mix(mix(hash(ix,iy),hash(ix+1,iy),tx),mix(hash(ix,iy+1),hash(ix+1,iy+1),tx),ty);}
  function fbm(x,y){let result=0,weight=.53;for(let i=0;i<5;i++){result+=noise(x,y)*weight;x=x*2.07+17.1;y=y*2.11-9.3;weight*=.48;}return result;}
  const maria=[[-.38,-.30,.30,.24,.30],[-.05,-.50,.25,.22,.24],[.32,-.35,.27,.20,.23],[.45,-.08,.18,.24,.19],[-.46,.09,.23,.34,.19],[.11,.16,.19,.15,.10]];
  const craters=[[-.31,.52,.075],[.17,.63,.053],[-.54,.20,.048],[.45,.40,.073],[.64,-.23,.045],[-.10,.09,.038],[.16,-.66,.046],[-.62,-.45,.037]];
  for(let i=0;i<55;i++){const x=hash(i,81)*1.8-.9,y=hash(i,97)*1.8-.9;if(x*x+y*y<.88)craters.push([x,y,.009+hash(i,43)*.031]);}
  function surface(w,h){
    const r=Math.min(w,h)*.45,cx=w/2,cy=h/2,tiles=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const nx=(x+.5-cx)/r,ny=(y+.5-cy)/r,q=nx*nx+ny*ny;if(q>1.02){tiles.push(null);continue;}
      const z=Math.sqrt(Math.max(0,1-q)),u=nx+fbm(nx*5+20,ny*5)*.075,v=ny+fbm(nx*5,ny*5+27)*.075;
      let albedo=.69+.24*(fbm(nx*6+12,ny*6+8)-.44)+.19*(noise(nx*31+1,ny*31)-.5)+.075*(noise(nx*100,ny*100)-.5);
      for(const [mx,my,rx,ry,dark] of maria){const d=((u-mx)/rx)**2+((v-my)/ry)**2;albedo-=dark*Math.exp(-d*1.7);}
      for(const [cx,cy,cr] of craters){const dx=nx-cx,dy=ny-cy;if(Math.abs(dx)>cr*1.6||Math.abs(dy)>cr*1.6)continue;const d=Math.hypot(dx,dy)/cr;const rim=Math.exp(-(((d-1)*7)**2)),bowl=Math.exp(-d*d*3.8),direction=(dx-dy)/(cr*1.5);albedo+=.13*rim+.09*rim*direction-.13*bowl;}
      tiles.push({nx,z,albedo:clamp(albedo,.22,.94),alpha:Math.round(255*clamp((1-Math.sqrt(q))*r+.5))});
    }return tiles;
  }
  const moonCanvas=$("moonDisc"),moonOrbit=$("moonOrbit"),moonExplore=$("moonExplore");
  let renderer=null;moonCanvas.dataset.surface="illustration";
  if(window.MekLunarRenderer){
   renderer=window.MekLunarRenderer.globe(moonCanvas,()=>{ $("moonSource").hidden=false;moonExplore.disabled=false;drawMoon(true);startMoon(); });
   renderer.ready.then(ok=>{if(!ok){moonExplore.disabled=true;updateMoonControls();}});
  }
  moonExplore.disabled=true;
  function updateMoonControls(){
   moonExplore.setAttribute("aria-pressed",String(exploring));
   moonExplore.textContent=tr(motionOff()?"Rotate 45°":exploring?"Return to Moon":"Explore 360°");
   $("moonViewLabel").textContent=tr(exploring?"Illustrative 360° view":"Earth-facing view");
   if(renderer?.failed)$("moonViewLabel").textContent=tr("Illustrative surface");
  }
  function moonWeather(){
   const cache=window.mekWeatherSnapshot?.(),c=cache?.data?.current;
   const code=c?.weather_code,age=Date.now()-(cache?.fetchedAt||0),known=Number.isFinite(code)&&age<60*60*1000;
   let condition="Weather unavailable",haze=0;
   if(known){
    if(code===0){condition="Clear sky";haze=0;}
    else if(code===1){condition="Mainly clear";haze=.07;}
    else if(code===2){condition="Partly cloudy";haze=.34;}
    else if(code===3){condition="Overcast";haze=.7;}
    else if([45,48].includes(code)){condition="Fog";haze=.72;}
    else if([51,53,55,56,57].includes(code)){condition="Drizzle";haze=.55;}
    else if([61,63,65,66,67,80,81,82].includes(code)){condition="Rain";haze=.7;}
    else if([71,73,75,77,85,86].includes(code)){condition="Snow";haze=.65;}
    else if([95,96,99].includes(code)){condition="Thunderstorm";haze=.8;}
   }
   moonOrbit.style.setProperty("--moon-haze",String(exploring?0:haze));
   const cached=known&&(age>20*60*1000||navigator.onLine===false);
   $("moonSky").textContent=tr(condition)+(known&&c.is_day===1?" · "+tr("Daylight"):"")+(cached?" · "+tr("Cached"):"");
  }
  function drawMoon(force=false){
   if(renderer?.available){renderer.draw(phaseAngle,moonRotation);return;}
   const key=Math.round(phaseAngle*3600);if(!force&&key===lastMoon)return;
   const canvas=moonCanvas,ctx=canvas.getContext("2d");if(!ctx)return;lastMoon=key;
   const w=canvas.width,h=canvas.height,img=ctx.createImageData(w,h);if(!lunarTerrain||lunarTerrain.length!==w*h)lunarTerrain=surface(w,h);
   const sx=Math.sin(phaseAngle),sz=-Math.cos(phaseAngle);
   for(let k=0;k<lunarTerrain.length;k++){const t=lunarTerrain[k];if(!t)continue;const sun=Math.max(0,t.nx*sx+t.z*sz),ambient=.065+.035*t.z;const shade=clamp(t.albedo*(ambient+1.15*Math.pow(sun,.36))*(.82+.18*t.z));const i=k*4;img.data[i]=Math.round(255*shade);img.data[i+1]=Math.round(249*shade);img.data[i+2]=Math.round(239*shade+8*(1-sun));img.data[i+3]=t.alpha;}
   ctx.putImageData(img,0,0);
  }
  function stopMoon(){if(moonRAF)cancelAnimationFrame(moonRAF);moonRAF=0;lastTimestamp=0;}
  function moonFrame(t){
   moonRAF=0;
   if(document.hidden||!moonVisible||motionOff()||!renderer?.available)return;
   const delta=lastTimestamp?Math.min(150,t-lastTimestamp):0;lastTimestamp=t;
   if(exploring)moonRotation=(moonRotation+delta*Math.PI*2/80000)%(2*Math.PI);
   else moonRotation=.055*Math.sin(t/12000);
   if(t-lastDraw>90){lastDraw=t;drawMoon();}
   startMoon();
  }
  function startMoon(){if(!moonRAF&&!document.hidden&&moonVisible&&!motionOff()&&renderer?.available)moonRAF=requestAnimationFrame(moonFrame);}
  moonExplore.onclick=()=>{
   if(!renderer?.available)return;
   if(motionOff()){moonRotation=(moonRotation+Math.PI/4)%(Math.PI*2);exploring=moonRotation>.001&&moonRotation<Math.PI*2-.001;if(!exploring)moonRotation=0;}
   else{exploring=!exploring;if(!exploring)moonRotation=0;}
   updateMoonControls();moonWeather();drawMoon(true);startMoon();
  };
  if(typeof IntersectionObserver==="function"){
   const observer=new IntersectionObserver(entries=>{moonVisible=entries.some(e=>e.isIntersecting);if(moonVisible){drawMoon(true);startMoon();}else stopMoon();},{rootMargin:"60px"});
   observer.observe(moonOrbit);
  }
  document.addEventListener("mek-settings-applied",()=>{stopMoon();updateMoonControls();drawMoon(true);startMoon();});
  reduced.addEventListener?.("change",()=>{stopMoon();exploring=false;moonRotation=0;updateMoonControls();moonWeather();drawMoon(true);startMoon();});
  function moon(){
    const f=((Date.now()-lunarEpoch)%lunarPeriod+lunarPeriod)%lunarPeriod/lunarPeriod,angle=f*Math.PI*2,lit=(1-Math.cos(angle))/2;
    $("moonPhase").textContent=tr(phases[Math.round(f*8)%8]);$("moonPercent").textContent=fmt(lit*100)+"%";$("moonProgress").style.width=(f*100)+"%";
    phaseAngle=angle;updateMoonControls();moonWeather();drawMoon();startMoon();
  }
  const journeyKey="mek-journey-v1";let journey=null;
  function readJourney(){try{const j=JSON.parse(localStorage.getItem(journeyKey));journey=j&&typeof j.name==="string"&&Number.isFinite(j.start)&&Number.isFinite(j.target)&&j.target>j.start?j:null;}catch{journey=null;}}
  readJourney();
  function renderJourney(){
    const now=Date.now(),p=journey?clamp((now-journey.start)/(journey.target-journey.start)):0,sec=journey?Math.max(0,Math.ceil((journey.target-now)/1000)):0;
    const remaining=sec>=86400?fmt(Math.floor(sec/86400))+" "+tr("days")+" "+fmt(Math.floor(sec%86400/3600))+" "+tr("hrs"):numeral([Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(x=>String(x).padStart(2,"0")).join(":"));
    $("journeyRemaining").textContent=journey?(sec===0?tr("Arrived!"):remaining):"—";
    $("journeyName").textContent=journey?journey.name:tr("Set a date to begin");
    $("journeyPercent").textContent=fmt(p*100)+"%";$("journeyTrack").style.setProperty("--journey",p*100+"%");
    $("journeyMarker").textContent=journey&&p===1?"✓":"✈";$("journeyTarget").textContent=journey?new Date(journey.target).toLocaleDateString(langLocale(),{month:"short",day:"numeric"}):tr("Goal");
    $("journeyEdit").textContent=tr(journey?"Edit goal":"Set goal");$("journeyReset").disabled=!journey;
  }
  function localDateValue(ms){const d=new Date(ms);return dateKey(d)+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");}
  $("journeyEdit").onclick=()=>{const form=$("journeyForm");form.hidden=!form.hidden;if(!form.hidden){$("journeyLabel").value=journey?.name||"";$("journeyDate").min=localDateValue(Date.now());$("journeyDate").value=localDateValue(journey?.target>Date.now()?journey.target:Date.now()+86400000);$("journeyError").textContent="";$("journeyLabel").focus();}};
  $("journeyReset").onclick=()=>{if(!journey||!confirm(tr("Reset this countdown?")))return;try{localStorage.removeItem(journeyKey);}catch{toast("Could not save widget data.");return;}journey=null;$("journeyForm").hidden=true;$("journeyLabel").value="";$("journeyDate").value="";$("journeyError").textContent="";renderJourney();$("journeyEdit").focus();toast("Countdown reset.");};
  $("journeyCancel").onclick=()=>{$("journeyForm").hidden=true;$("journeyEdit").focus();};
  $("journeyForm").onsubmit=e=>{e.preventDefault();const name=$("journeyLabel").value.trim(),target=new Date($("journeyDate").value).getTime(),now=Date.now();if(!name||!Number.isFinite(target)||target<=now){$("journeyError").textContent=tr("Enter a name and a future date.");return;}let next;try{readJourney();next=MekData.updateJourney(journey,name.slice(0,48),target,now);localStorage.setItem(journeyKey,JSON.stringify(next));journey=next;}catch{ $("journeyError").textContent=tr("Could not save widget data.");return;}$("journeyForm").hidden=true;renderJourney();$("journeyEdit").focus();};
  function activity(){
    const snapshot=window.mekTaskSnapshot?.()||{total:0,done:0,activity:{}},days=[];
    for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push({date:d,count:new Set(snapshot.activity[dateKey(d)]||[]).size});}
    const max=Math.max(1,...days.map(d=>d.count)),total=days.reduce((a,d)=>a+d.count,0),rate=snapshot.total?snapshot.done/snapshot.total:0;
    $("activityTotal").textContent=fmt(total);$("activityRate").textContent=fmt(rate*100)+"%";$("activityCount").textContent=fmt(snapshot.done)+" / "+fmt(snapshot.total);$("activityProgress").style.width=(rate*100)+"%";
    const bars=$("activityBars");bars.replaceChildren();days.forEach((day,i)=>{const col=el("div","activity-day"+(i===6?" today":"")),val=el("small",null,fmt(day.count)),bar=el("div","activity-bar"),label=el("small",null,day.date.toLocaleDateString(langLocale(),{weekday:"short"}));bar.style.height=Math.max(4,day.count/max*65)+"px";col.setAttribute("aria-label",day.date.toLocaleDateString(langLocale(),{weekday:"long"})+": "+fmt(day.count));col.append(val,bar,label);bars.append(col);});
  }
  const phrases=[
   {en:"Good morning",bn:"শুভ সকাল",es:"Buenos días",fr:"Bonjour",de:"Guten Morgen"},
   {en:"Thank you",bn:"ধন্যবাদ",es:"Gracias",fr:"Merci",de:"Danke"},
   {en:"See you soon",bn:"শীঘ্রই দেখা হবে",es:"Hasta pronto",fr:"À bientôt",de:"Bis bald"},
   {en:"How are you?",bn:"কেমন আছেন?",es:"¿Cómo estás?",fr:"Comment allez-vous ?",de:"Wie geht es Ihnen?"},
   {en:"Have a nice day",bn:"আপনার দিনটি সুন্দর হোক",es:"Que tengas un buen día",fr:"Bonne journée",de:"Einen schönen Tag"},
   {en:"Good luck",bn:"শুভকামনা",es:"Buena suerte",fr:"Bonne chance",de:"Viel Glück"}
  ],langTags={en:"en-US",bn:"bn-BD",es:"es-ES",fr:"fr-FR",de:"de-DE"};
  let phraseIndex=0,typingTimer=null;
  const phraseSelect=$("phraseLanguage");try{const saved=localStorage.getItem("mek-phrase-language");if(langTags[saved])phraseSelect.value=saved;}catch{}
  function renderPhrase(animate=true){clearInterval(typingTimer);const lang=phraseSelect.value,source=lang==="en"?"bn":"en",p=phrases[phraseIndex],value=p[lang],out=$("phraseOutput");$("phraseSource").textContent=p[source];$("phraseAccessible").textContent=value;out.lang=lang;out.classList.remove("typing");
    if(!animate||motionOff()||document.hidden){out.textContent=value;return;}const chars=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(lang,{granularity:"grapheme"}).segment(value),s=>s.segment):Array.from(value);let i=0;out.textContent="";out.classList.add("typing");typingTimer=setInterval(()=>{out.textContent=chars.slice(0,++i).join("");if(i>=chars.length){clearInterval(typingTimer);out.classList.remove("typing");}},55*motionScale());
  }
  $("phraseNext").onclick=()=>{phraseIndex=(phraseIndex+1)%phrases.length;renderPhrase();};
  phraseSelect.onchange=()=>{try{localStorage.setItem("mek-phrase-language",phraseSelect.value);}catch{}renderPhrase();};
  $("phraseSpeak").disabled=!("speechSynthesis" in window&&"SpeechSynthesisUtterance" in window);
  $("phraseSpeak").onclick=()=>{if($("phraseSpeak").disabled)return;const lang=phraseSelect.value,u=new SpeechSynthesisUtterance(phrases[phraseIndex][lang]);u.lang=langTags[lang];speechSynthesis.cancel();speechSynthesis.speak(u);};
  let dice=1,rolling=false,rollTimer=null,rollDone=null;
  function diceNumber(){return Math.floor(Math.random()*6)+1;}
  function showDice(n){$("diceRoll").dataset.value=String(n);$("diceValue").textContent=numeral(n);}
  function roll(){if(rolling)return;const result=diceNumber();if(motionOff()){dice=result;showDice(dice);return;}rolling=true;$("diceRoll").classList.add("rolling");$("diceButton").disabled=true;$("diceRoll").disabled=true;rollTimer=setInterval(()=>{$("diceRoll").dataset.value=String(diceNumber());},90*motionScale());rollDone=setTimeout(()=>{clearInterval(rollTimer);dice=result;showDice(dice);$("diceRoll").classList.remove("rolling");$("diceButton").disabled=false;$("diceRoll").disabled=false;rolling=false;},550*motionScale());}
  $("diceRoll").onclick=$("diceButton").onclick=roll;
  document.addEventListener("mek-weather-update",()=>{solar();moonWeather();});document.addEventListener("mek-task-update",activity);
  document.addEventListener("mek-language",()=>{solar();moon();renderJourney();activity();renderPhrase(false);showDice(dice);});
  function refreshMotion(){readJourney();renderJourney();try{phraseSelect.value=MekData.phrase(localStorage.getItem(MekData.keys.phrase))||"bn";}catch{phraseSelect.value="bn";}renderPhrase(false);}
  window.addEventListener("storage",e=>{if(e.key===journeyKey||e.key===MekData.keys.phrase||e.key===null)refreshMotion();});
  document.addEventListener("mek-data-restored",refreshMotion);
  solar();moon();renderJourney();activity();renderPhrase();showDice(dice);
  setInterval(()=>{if(!document.hidden){solar();moon();}},60000);
  setInterval(()=>{if(!document.hidden)renderJourney();},1000);
  setInterval(()=>{if(!document.hidden)activity();},60000);
  setInterval(()=>{if(!document.hidden&&!document.querySelector('[data-widget="phrases"]').hidden&&!document.querySelector('[data-widget="phrases"]').contains(document.activeElement)){phraseIndex=(phraseIndex+1)%phrases.length;renderPhrase();}},30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){solar();moon();renderJourney();activity();renderPhrase(false);}else stopMoon();});
})();

