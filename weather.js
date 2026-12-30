"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const locationKey="mek-weather-location-v3",cacheKey="mek-weather-cache-v3";
 // A small illustrated shoreline, using the selected city's local daylight.
 const view=document.createElement("canvas"),ctx=view.getContext("2d");
 view.width=720;view.height=320;view.setAttribute("aria-hidden","true");
 document.querySelector(".weather-top").prepend(view);
 let scene,entered=0,frame=0,seen=true,last=-100;
 const quiet=matchMedia("(prefers-reduced-motion: reduce)");
 function landscape(c){
   const key=city.name+":"+c?.weather_code+":"+c?.is_day;
   if(key!==scene?.key)entered=performance.now();
   scene=c?{...c,key}:null;view.hidden=!scene;
   view.parentNode.classList.toggle("scenic",!!scene);startScene();
 }
 function startScene(){
   cancelAnimationFrame(frame);
   if(!scene||!seen||document.hidden)return;
   last=-100;paint(performance.now());
 }
 function paint(now){
   const still=quiet.matches||document.documentElement.dataset.battery==="true";
   if(!still)frame=requestAnimationFrame(paint);
   if(now-last<40)return;last=now;
   const t=still?6:(now-entered)/1000,C=ctx,w=scene.weather_code,night=!scene.is_day,
     mist=w===45||w===48,snow=w>=71&&w<=77||w===85||w===86,rain=w>=51&&!snow,
     cold=scene.apparent_temperature<=12,hot=scene.apparent_temperature>=32,
     cloudy=w>=3,girl=mist||!night,wind=Math.min(2,scene.wind_speed_10m/18);
   C.setTransform(2,0,0,2,0,0);
   function grad(y,h,...colors){let g=C.createLinearGradient(0,y,0,h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
   function dot(x,y,r,color){C.fillStyle=color;C.beginPath();C.arc(x,y,r,0,7);C.fill()}
   function path(d,color,line=0){let p=new Path2D(d);if(line){C.strokeStyle=color;C.lineWidth=line;C.stroke(p)}else{C.fillStyle=color;C.fill(p)}}
   function rect(x,y,a,b,c){C.fillStyle=c;C.fillRect(x,y,a,b)}
   const sky=night?(cloudy?["#18223f","#546783"]:["#07133d","#275abd"]):cloudy?["#435678","#bdcadd"]:hot?["#ae5168","#ffbf75"]:["#1964aa","#8ed8f6"];
   rect(0,0,360,110,grad(0,108,...sky));
   if(night&&!cloudy)for(let i=0;i<63;i++)dot(i*113%357,i*i*17%91,.4+.45*(1+Math.sin(t*2+i)),"#d8eaffaa");
   if(!cloudy){
    let glow=C.createRadialGradient(222,32,6,222,32,48);glow.addColorStop(0,"#ffedbf96");glow.addColorStop(1,"#fff4ce00");dot(222,32,48,glow);
    dot(222,32,11,"#fff9d8");if(night)dot(227,28,10,"#345593");
   }
   if(cloudy||w>0)for(let i=0;i<8;i++){
    C.save();C.translate(((i*123+t*(3+wind*4))%520)-90,15+i*29%65);C.scale(3,1);
    dot(0,0,16,"#dae4ff19");dot(12,3,11,"#eff6ff15");C.restore();
   }
   path("M0 86Q38 65 84 93T173 91Q208 77 237 92T311 84L360 73V108H0Z","#233f6599");
   path("M0 90Q76 72 132 96T268 94L360 85V110H0Z","#183458bd");
   rect(0,102,360,58,grad(102,145,sky[1],"#347499","#163c62"));
   for(let i=0;i<95;i++)rect((i*97%360)+Math.sin(t*1.4+i)*5,104+i*13%29,3+i%25,.8,"#cff1ff65");
   path("M0 129Q85 114 148 139C218 159 261 112 360 127V160H0Z",grad(125,160,snow?"#effaff":"#59837c",snow?"#829bbf":"#11253c"));
   for(let i=0;i<50;i++){let x=234+i*53%130,y=143+5*Math.cos(i)-.09*(x-234);rect(x,y,1,4,"#153f47");dot(x,y,1,i%2?"#ffca85":"#d3b7ff")}
   const walk=Math.max(0,1-t/2.4),step=Math.sin(t*9)*Math.min(1,walk*5),lift=Math.min(1,Math.max(0,(t-2.2)*1.5)),pose=lift*lift*(3-2*lift);
   C.save();C.translate(283+98*walk,133-Math.abs(step)*2+Math.sin(t*2)*.65);C.lineCap="round";C.lineJoin="round";
   const coat=girl?"#8b72bd":"#236078",skin="#ffc5a0";
   for(let side of [-1,1]){
    let x=side*(4+step*10),y=-2-Math.max(0,side*step)*5;
    path('M'+side*3+' -32 L'+(x*.6-3)+' -17 L'+x+' '+y,side<0?"#172741":"#304267",6);
    path('M'+x+' '+y+'h-5',"#111c35",4);
   }
   path('M-6 -50 Q4 -59 8 -48 L'+(girl?16+Math.sin(t*3)*(2+wind):9)+' '+(girl?-17:-29)+' L-10 -29Z',coat);
   path("M-5 -49L-7 -30","#ffffff66",1.5);
   dot(-2,-59,7,skin);dot(-7,-59,1,"#342843");
   path("M-10 -62 Q-7 -71 2 -66Q9 -64 5 -55L1 -54L-3 -63Z","#252036");
   if(girl)path('M3 -62Q10 -64 11 -54L'+(17+Math.sin(t*3)*3)+' -46Q4 -45 3 -62',"#30233f");
   else path("M-14 -63L-8 -65Q-2 -73 5 -66L6 -62Z","#101d37");
   if(cold||snow)path("M-7 -52L6 -51L17 -44","#ec7a65",4);
   let x=-19,y=-60;
   if(mist||hot){x=-10;y=-64}else if(cold||snow){x=-8;y=-44}else if(rain){x=-14;y=-53}
   x=pose*x+(1-pose)*(4+8*step);y=pose*y+(1-pose)*-29;
   path('M2 -48L'+(pose*-14+4)+' '+(-39-pose*4)+'L'+x+' '+y,girl?"#bba3df":"#49869a",5);
   dot(x,y,2.7,skin);
   if(rain){path("M-14 -42V-83","#cbd4ed",1.5);path("M-45 -72Q-15 -102 17 -72Q8 -77 0 -72Q-12 -78 -22 -72Q-33 -77 -45 -72","#fc926e")}
   else if(!cold&&!snow&&!hot&&!mist){rect(x-3,y-10,6,10,"#182038");rect(x-2,y-9,4,7,"#bdf6ff")}
   if(hot&&!rain)dot(7,-54+5*(t%1),1.5,"#b6eeff");
   C.restore();
   if(mist)rect(0,0,360,160,grad(0,160,"#b7caff19","#cde1ff80","#efffff14"));
   if(snow||rain)for(let i=0;i<65;i++){
    let x=(i*73+720-t*(8+wind*10)%360)%360,y=(i*47+t*(snow?19:135))%170;
    if(snow)dot(x+Math.sin(i+t)*4,y,1+i%2,"#ffffffbb");else rect(x,y,1,8,"#bde4ff88");
   }
   let shade=C.createLinearGradient(0,0,245,0);shade.addColorStop(0,"#07152cdc");shade.addColorStop(1,"#07152c00");rect(0,0,360,160,shade);
 }
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;startScene()}).observe(view);
 document.addEventListener("visibilitychange",startScene);quiet.addEventListener("change",startScene);
 new MutationObserver(startScene).observe(document.documentElement,{attributes:true,attributeFilter:["data-battery"]});
 const dhaka={name:"Dhaka",country:"Bangladesh",latitude:23.8103,longitude:90.4125};
 let city=dhaka,cache=null,loading=false,error=false,sequence=0,searchSequence=0,searchController=null;
 function timedSignal(controller){const timeout=setTimeout(()=>controller.abort(),12000);return {signal:controller.signal,clear:()=>clearTimeout(timeout)};}
 function cancelSearch(){searchSequence++;searchController?.abort();searchController=null;}
 const connectivity=unverified=>document.dispatchEvent(new CustomEvent("mek-connectivity",{detail:{unverified}}));
 try{const c=JSON.parse(localStorage.getItem(locationKey));if(c)city=MekData.city(c)||dhaka;const saved=JSON.parse(localStorage.getItem(cacheKey));if(saved?.city?.latitude===city.latitude&&saved?.city?.longitude===city.longitude&&validWeather(saved.data)&&Number.isFinite(saved.fetchedAt))cache=saved;}catch{}
 function validWeather(d){return Boolean(d?.current&&["temperature_2m","relative_humidity_2m","apparent_temperature","weather_code","wind_speed_10m"].every(k=>Number.isFinite(d.current[k])));}
 function weatherType(code,day){
  if(code===0)return ["Clear sky",day?"☀️":"🌙"];if(code===1)return ["Mainly clear",day?"🌤️":"🌙"];if(code===2)return ["Partly cloudy","⛅"];if(code===3)return ["Overcast","☁️"];if([45,48].includes(code))return ["Fog","🌫️"];if([51,53,55,56,57].includes(code))return ["Drizzle","🌦️"];if([61,63,65,66,67].includes(code))return ["Rain","🌧️"];if([71,73,75,77,85,86].includes(code))return ["Snow","🌨️"];if([80,81,82].includes(code))return ["Rain showers","🌧️"];if([95,96,99].includes(code))return ["Thunderstorm","⛈️"];return ["Condition unavailable","☁️"];
 }
 window.mekWeatherSnapshot=()=>cache;
 function render(){
  $("weatherCity").textContent=tr(city.name);$("weatherStatus").textContent=loading?tr("Updating…"):cache?(error||!navigator.onLine||Date.now()-cache.fetchedAt>20*60*1000?tr("Cached"):tr("Live")):error?tr("Weather unavailable"):"";
  $("weatherRefresh").disabled=loading;document.dispatchEvent(new Event("mek-weather-update"));
  if(!cache){landscape(null);$("tempRange").hidden=true;$("weatherTemp").textContent="—°";$("weatherCondition").textContent=error?tr("Weather unavailable"):tr("Loading weather…");$("weatherIcon").textContent="☁";["weatherFeels","weatherHumidity","weatherWind","weatherSun"].forEach(id=>$(id).textContent="—");return;}
  landscape(cache.data.current);const c=cache.data.current,[condition,icon]=weatherType(c.weather_code,c.is_day===1);
  const temp=numeral(Math.round(c.temperature_2m))+"°",tempNode=$("weatherTemp");if(tempNode.textContent!==temp){tempNode.textContent=temp;tempNode.classList.remove("temp-change");void tempNode.offsetWidth;tempNode.classList.add("temp-change");}
  const lo=cache.data.daily?.temperature_2m_min?.[0],hi=cache.data.daily?.temperature_2m_max?.[0],range=$("tempRange");range.hidden=!(Number.isFinite(lo)&&Number.isFinite(hi));if(!range.hidden){$("tempMin").textContent=numeral(Math.round(lo))+"°";$("tempMax").textContent=numeral(Math.round(hi))+"°";$("tempCurrent").style.left=(hi>lo?Math.max(0,Math.min(100,(c.temperature_2m-lo)/(hi-lo)*100)):50)+"%";}

  $("weatherCondition").textContent=tr(condition);$("weatherIcon").textContent=icon;
  $("weatherFeels").textContent=numeral(Math.round(c.apparent_temperature))+"°";$("weatherHumidity").textContent=numeral(Math.round(c.relative_humidity_2m))+"%";$("weatherWind").textContent=numeral(Math.round(c.wind_speed_10m))+" "+tr("km/h");
  const daily=cache.data.daily;
  function localTime(s){if(typeof s!=="string")return "—";const [h,m]=(s.split("T")[1]||"").split(":").map(Number);if(!Number.isFinite(h)||!Number.isFinite(m))return "—";return numeral(String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"));}
  $("weatherSun").textContent="☀ "+localTime(daily?.sunrise?.[0])+" · ☾ "+localTime(daily?.sunset?.[0]);
 }
 async function fetchWeather(){
  const id=++sequence;if(navigator.onLine===false){loading=false;error=true;render();return;}loading=true;error=false;render();
  const q=new URLSearchParams({latitude:String(city.latitude),longitude:String(city.longitude),current:"temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",daily:"sunrise,sunset,temperature_2m_max,temperature_2m_min",timezone:"auto",forecast_days:"1"});
  const pending=timedSignal(new AbortController());
  try{const res=await fetch("https://api.open-meteo.com/v1/forecast?"+q,{signal:pending.signal,credentials:"omit"});if(id!==sequence)return;connectivity(false);if(!res.ok)throw Error("Weather request failed");const d=await res.json();if(!validWeather(d))throw Error("Weather response invalid");if(id!==sequence)return;cache={city:{...city},data:d,fetchedAt:Date.now()};try{localStorage.setItem(cacheKey,JSON.stringify(cache));}catch{}}
  catch(err){if(id!==sequence)return;error=true;if(err instanceof TypeError||err?.name==="TimeoutError"||err?.name==="AbortError")connectivity(true);}finally{pending.clear();if(id===sequence){loading=false;render();}}
 }
 $("weatherLocation").onclick=()=>{cancelSearch();$("weatherQuery").value="";$("weatherResults").replaceChildren();$("weatherError").textContent="";$("weatherDialog").showModal();$("weatherQuery").focus();};
 $("weatherDialog").addEventListener("close",()=>{if(!$("weatherDialog").open)cancelSearch();});
 $("weatherSearchForm").onsubmit=async e=>{
  e.preventDefault();const query=$("weatherQuery").value.trim();if(query.length<2)return;cancelSearch();const id=searchSequence,controller=new AbortController();searchController=controller;const pending=timedSignal(controller);$("weatherResults").replaceChildren();$("weatherError").textContent=tr("Searching…");
  try{const q=new URLSearchParams({name:query,count:"7",language:localeCode,format:"json"});const res=await fetch("https://geocoding-api.open-meteo.com/v1/search?"+q,{signal:pending.signal,credentials:"omit"});if(!res.ok)throw Error();const d=await res.json();if(id!==searchSequence||!$("weatherDialog").open)return;
   const results=(d.results||[]).filter(r=>Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&typeof r.name==="string");
   if(!results.length){$("weatherError").textContent=tr("No cities found.");return;}
   $("weatherError").textContent=tr("Choose a result below.");
   for(const r of results){const b=document.createElement("button");b.type="button";b.className="weather-result";const name=document.createElement("strong"),details=document.createElement("small");name.textContent=r.name;details.textContent=[r.admin1,r.country].filter(Boolean).join(", ");b.append(name,details);b.onclick=()=>{city={name:r.name,country:r.country||"",latitude:r.latitude,longitude:r.longitude};cache=null;try{localStorage.setItem(locationKey,JSON.stringify(city));localStorage.removeItem(cacheKey);}catch{}$("weatherDialog").close();fetchWeather();};$("weatherResults").append(b);}
  }catch{if(id===searchSequence&&$("weatherDialog").open)$("weatherError").textContent=tr("Could not find cities. Try again.");}finally{pending.clear();if(searchController===controller)searchController=null;}
 };
 $("weatherRefresh").onclick=fetchWeather;
 document.addEventListener("mek-language",render);
 window.addEventListener("online",fetchWeather);window.addEventListener("offline",()=>{error=true;render();});
 function restoreWeather(){try{city=MekData.city(JSON.parse(localStorage.getItem(locationKey)))||dhaka;}catch{city=dhaka;}cache=null;fetchWeather();}
 window.addEventListener("storage",e=>{if(e.key===locationKey||e.key===null)restoreWeather();});
 document.addEventListener("mek-data-restored",restoreWeather);
 if(cache&&Date.now()-cache.fetchedAt<15*60*1000)render();else fetchWeather();
 setInterval(()=>{if(!document.hidden)fetchWeather();},15*60*1000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!loading&&(!cache||Date.now()-cache.fetchedAt>=15*60*1000))fetchWeather();});
})();



