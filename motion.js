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
  let lastMoon=-1;
  function moon(){
    const f=((Date.now()-lunarEpoch)%lunarPeriod+lunarPeriod)%lunarPeriod/lunarPeriod,angle=f*Math.PI*2,lit=(1-Math.cos(angle))/2;
    $("moonPhase").textContent=tr(phases[Math.round(f*8)%8]);$("moonPercent").textContent=fmt(lit*100)+"%";$("moonProgress").style.width=(f*100)+"%";
    const key=Math.round(f*2000);if(key===lastMoon)return;
    const canvas=$("moonDisc"),ctx=canvas.getContext("2d");if(!ctx)return;lastMoon=key;
    const w=canvas.width,h=canvas.height,r=w*.44,cx=w/2,cy=h/2,img=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const nx=(x-cx)/r,ny=(y-cy)/r,q=nx*nx+ny*ny;if(q>1)continue;
      const z=Math.sqrt(1-q),light=Math.max(0,nx*Math.sin(angle)-z*Math.cos(angle)),texture=1-.11*(Math.sin(nx*22+ny*7)*Math.cos(ny*17-nx*4)+1)-.10*Math.exp(-((nx+.29)**2+(ny+.23)**2)*18);
      const shade=clamp((.11+.89*Math.pow(light,.34))*texture),i=(y*w+x)*4;img.data[i]=Math.round(229*shade);img.data[i+1]=Math.round(235*shade);img.data[i+2]=Math.round(253*shade);img.data[i+3]=255*Math.min(1,(1-q)*r);
    }ctx.putImageData(img,0,0);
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
    $("journeyEdit").textContent=tr(journey?"Edit goal":"Set goal");
  }
  function localDateValue(ms){const d=new Date(ms);return dateKey(d)+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");}
  $("journeyEdit").onclick=()=>{const form=$("journeyForm");form.hidden=!form.hidden;if(!form.hidden){$("journeyLabel").value=journey?.name||"";$("journeyDate").min=localDateValue(Date.now());$("journeyDate").value=localDateValue(journey?.target>Date.now()?journey.target:Date.now()+86400000);$("journeyError").textContent="";$("journeyLabel").focus();}};
  $("journeyCancel").onclick=()=>{$("journeyForm").hidden=true;$("journeyEdit").focus();};
  $("journeyForm").onsubmit=e=>{e.preventDefault();const name=$("journeyLabel").value.trim(),target=new Date($("journeyDate").value).getTime(),now=Date.now();if(!name||!Number.isFinite(target)||target<=now){$("journeyError").textContent=tr("Enter a name and a future date.");return;}journey={name:name.slice(0,48),target,start:now};try{localStorage.setItem(journeyKey,JSON.stringify(journey));}catch{toast("Could not save widget data.");}$("journeyForm").hidden=true;renderJourney();$("journeyEdit").focus();};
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
    if(!animate||reduced.matches||document.hidden){out.textContent=value;return;}const chars=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(lang,{granularity:"grapheme"}).segment(value),s=>s.segment):Array.from(value);let i=0;out.textContent="";out.classList.add("typing");typingTimer=setInterval(()=>{out.textContent=chars.slice(0,++i).join("");if(i>=chars.length){clearInterval(typingTimer);out.classList.remove("typing");}},55);
  }
  $("phraseNext").onclick=()=>{phraseIndex=(phraseIndex+1)%phrases.length;renderPhrase();};
  phraseSelect.onchange=()=>{try{localStorage.setItem("mek-phrase-language",phraseSelect.value);}catch{}renderPhrase();};
  $("phraseSpeak").disabled=!("speechSynthesis" in window&&"SpeechSynthesisUtterance" in window);
  $("phraseSpeak").onclick=()=>{if($("phraseSpeak").disabled)return;const lang=phraseSelect.value,u=new SpeechSynthesisUtterance(phrases[phraseIndex][lang]);u.lang=langTags[lang];speechSynthesis.cancel();speechSynthesis.speak(u);};
  let dice=1,rolling=false,rollTimer=null,rollDone=null;
  function diceNumber(){return Math.floor(Math.random()*6)+1;}
  function showDice(n){$("diceRoll").dataset.value=String(n);$("diceValue").textContent=numeral(n);}
  function roll(){if(rolling)return;const result=diceNumber();if(reduced.matches){dice=result;showDice(dice);return;}rolling=true;$("diceRoll").classList.add("rolling");$("diceButton").disabled=true;$("diceRoll").disabled=true;rollTimer=setInterval(()=>{$("diceRoll").dataset.value=String(diceNumber());},90);rollDone=setTimeout(()=>{clearInterval(rollTimer);dice=result;showDice(dice);$("diceRoll").classList.remove("rolling");$("diceButton").disabled=false;$("diceRoll").disabled=false;rolling=false;},550);}
  $("diceRoll").onclick=$("diceButton").onclick=roll;
  document.addEventListener("mek-weather-update",solar);document.addEventListener("mek-task-update",activity);
  document.addEventListener("mek-language",()=>{solar();moon();renderJourney();activity();renderPhrase(false);showDice(dice);});
  window.addEventListener("storage",e=>{if(e.key===journeyKey){readJourney();renderJourney();}});
  solar();moon();renderJourney();activity();renderPhrase();showDice(dice);
  setInterval(()=>{if(!document.hidden){solar();moon();}},60000);
  setInterval(()=>{if(!document.hidden)renderJourney();},1000);
  setInterval(()=>{if(!document.hidden)activity();},60000);
  setInterval(()=>{if(!document.hidden&&!document.querySelector('[data-widget="phrases"]').hidden&&!document.querySelector('[data-widget="phrases"]').contains(document.activeElement)){phraseIndex=(phraseIndex+1)%phrases.length;renderPhrase();}},30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){solar();moon();renderJourney();activity();renderPhrase(false);}});
})();
