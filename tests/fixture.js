"use strict";
(async()=>{
 const qa=parent.MekQA;const script=document.currentScript;
 try{
  const storage=qa.storageFor(window);
  Object.defineProperty(window,"localStorage",{configurable:true,value:storage});
  if(window.localStorage!==storage)throw Error("Could not isolate browser storage");
  // All dialogs apply to fictional QA data only. No interaction with live preferences.
  window.confirm=()=>true;
  window.addEventListener("error",e=>qa.errors.push(e.message||"Script error"));
  window.addEventListener("unhandledrejection",e=>qa.errors.push(String(e.reason)));
  const originalFetch=window.fetch.bind(window);
  window.fetch=async(input,options)=>{
   const url=new URL(typeof input==="string"?input:input.url,location.href);
   if(url.hostname==="api.open-meteo.com"){
    if(qa.weatherMode==="network-error")throw new TypeError("Mock network failure");
    if(qa.weatherMode==="http-error")return new Response("Unavailable",{status:503});
    const offset=21600,day=new Date(Date.now()+offset*1000).toISOString().slice(0,10);
    return new Response(JSON.stringify({utc_offset_seconds:offset,current:{temperature_2m:25,relative_humidity_2m:70,apparent_temperature:27,weather_code:2,wind_speed_10m:10,is_day:1},daily:{sunrise:[day+"T06:30"],sunset:[day+"T17:30"],temperature_2m_min:[18],temperature_2m_max:[28]}}),{headers:{"Content-Type":"application/json"}});
   }
   if(url.hostname==="geocoding-api.open-meteo.com")return new Response(JSON.stringify({results:[{name:"Feni",country:"Bangladesh",admin1:"Chittagong",latitude:23.01,longitude:91.4}]}),{headers:{"Content-Type":"application/json"}});
   return originalFetch(input,options);
  };
  if(document.readyState==="loading")await new Promise(resolve=>document.addEventListener("DOMContentLoaded",resolve,{once:true}));
  for(const source of JSON.parse(script.dataset.scripts)){
   await new Promise((resolve,reject)=>{const node=document.createElement("script");node.src=source;node.onload=resolve;node.onerror=()=>reject(Error("Could not load "+source));document.head.append(node);});
  }
  window.mekQAExport=()=>MekData.exportBackup(localStorage,state);
  const anchorClick=window.HTMLAnchorElement.prototype.click;
  window.HTMLAnchorElement.prototype.click=function(){if(this.download&&this.href.startsWith("blob:")){window.mekQAExported=originalFetch(this.href).then(r=>r.json());return;}return anchorClick.call(this);};
  window.mekQAReady=true;
 }catch(error){window.mekQAError=String(error);qa.errors.push(String(error));}
})();
