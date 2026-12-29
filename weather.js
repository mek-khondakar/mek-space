"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const locationKey="mek-weather-location-v3",cacheKey="mek-weather-cache-v3";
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
  if(!cache){$("tempRange").hidden=true;$("weatherTemp").textContent="—°";$("weatherCondition").textContent=error?tr("Weather unavailable"):tr("Loading weather…");$("weatherIcon").textContent="☁";["weatherFeels","weatherHumidity","weatherWind","weatherSun"].forEach(id=>$(id).textContent="—");return;}
  const c=cache.data.current,[condition,icon]=weatherType(c.weather_code,c.is_day===1);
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



