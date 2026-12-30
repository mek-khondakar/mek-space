"use strict";
const MekStudio=(()=>{
 const fonts=["modern","bold","mono","serif","rounded","split","analog","neon","outline","italic","tiles"], backgrounds=["original","sunrise","sunset","night","aurora","rain","ocean","forest","lake","tea","river","coral"], layouts=["minimal","standard","productivity"], speeds=["slow","normal","fast"];
 const palettes={default:"",lavender:"#d6c7ff",mint:"#a6e8ce",sky:"#9ac9ff",peach:"#ffbf9c",rose:"#f5b4d1",gold:"#f5d58c"};
 const choice=(v,values,fallback)=>values.includes(v)?v:fallback;
 const clamp=(n,min,max,def)=>Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n))):def;
 function categories(value){const seen=new Set();return (Array.isArray(value)?value:[]).filter(c=>c&&/^custom-[a-f0-9-]{10,40}$/.test(c.id)&&typeof c.name==="string"&&c.name.trim()&&!seen.has(c.id)&&(seen.add(c.id),true)).slice(0,12).map(c=>({id:c.id,name:c.name.trim().slice(0,32),color:/^#[0-9a-f]{6}$/i.test(c.color)?c.color:"#a6e8ce"}));}
 function reminders(value){const seen=new Set();return (Array.isArray(value)?value:[]).filter(r=>r&&typeof r.id==="string"&&r.id.length<=100&&!seen.has(r.id)&&typeof r.title==="string"&&r.title.trim()&&Number.isFinite(r.at)&&r.at>0&&r.at<8640000000000000&&(seen.add(r.id),true)).slice(0,50).map(r=>({id:r.id,title:r.title.trim().slice(0,100),at:r.at,done:r.done===true}));}
 function settings(d,widgets){const order=[...new Set((Array.isArray(d.widgetOrder)?d.widgetOrder:[]).filter(w=>widgets.includes(w)))];if(order.length&&widgets.includes("audio")&&!order.includes("audio"))order.splice(Math.max(0,order.indexOf("weather")+1),0,"audio");return {clockFont:choice(d.clockFont,fonts,"modern"),background:choice(d.background,backgrounds,"original"),weatherEffects:d.weatherEffects===true,layout:choice(d.layout,layouts,"standard"),iconSize:clamp(d.iconSize,40,78,56),iconSpacing:clamp(d.iconSpacing,6,24,12),motionSpeed:choice(d.motionSpeed,speeds,"normal"),batterySaver:d.batterySaver===true,showAudioPopup:d.showAudioPopup!==false,accent:choice(d.accent,Object.keys(palettes),"default"),glassOpacity:clamp(d.glassOpacity,55,95,72),widgetOrder:[...order,...widgets.filter(w=>!order.includes(w))],widgetSizes:Object.fromEntries(widgets.map(w=>[w,d.widgetSizes?.[w]==="wide"?"wide":"normal"])),customCategories:categories(d.customCategories),reminders:reminders(d.reminders),welcomeDone:d.welcomeDone===true,calendarType:choice(d.calendarType,["gregory","bangla","islamic-civil"],"gregory")};}
 function weather(data,now=Date.now()){
  const c=data?.data?.current;if(!c||!Number.isFinite(data.fetchedAt)||now-data.fetchedAt>3600000)return "none";
  const code=c.weather_code,t=c.temperature_2m,day=c.is_day===1;
  if([71,73,75,77,85,86].includes(code)||t<=0)return "snow";
  if([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code))return "rain";
  if(t>=35)return "heat";
  if([45,48,3].includes(code))return "mist";
  if(!day)return "night";
  const offset=data.data.utc_offset_seconds||0,local=new Date(now+offset*1000).toISOString().slice(0,16),rise=data.data.daily?.sunrise?.[0],set=data.data.daily?.sunset?.[0];
  if(rise&&Math.abs(Date.parse(local+"Z")-Date.parse(rise+"Z"))<=75*60000)return "dawn";
  if(set&&Math.abs(Date.parse(local+"Z")-Date.parse(set+"Z"))<=60*60000)return "dusk";
  return code<=2?"sun":"mist";
 }
 const bnNames=["বৈশাখ","জ্যৈষ্ঠ","আষাঢ়","শ্রাবণ","ভাদ্র","আশ্বিন","কার্তিক","অগ্রহায়ণ","পৌষ","মাঘ","ফাল্গুন","চৈত্র"],enNames=["Boishakh","Joishtho","Ashar","Srabon","Bhadro","Ashwin","Kartik","Agrahayan","Poush","Magh","Falgun","Chaitra"];
 const utc=(y,m,d)=>Date.UTC(y,m,d);
 function bangla(date){const y=date.getFullYear(),m=date.getMonth(),day=date.getDate(),startYear=m<3||m===3&&day<14?y-1:y;let n=Math.round((utc(y,m,day)-utc(startYear,3,14))/86400000);const leap=new Date(Date.UTC(startYear+1,1,29)).getUTCMonth()===1,lengths=[31,31,31,31,31,31,30,30,30,30,leap?30:29,30];let month=0;while(month<11&&n>=lengths[month])n-=lengths[month++];return {year:startYear-593,month:month+1,day:n+1};}
 function calendarParts(date,type){if(type==="bangla")return bangla(date);if(type==="islamic-civil"){const f=new Intl.DateTimeFormat("en-US-u-ca-islamic-civil-nu-latn",{year:"numeric",month:"numeric",day:"numeric"});return Object.fromEntries(f.formatToParts(date).filter(p=>["year","month","day"].includes(p.type)).map(p=>[p.type,+p.value]));}return {year:date.getFullYear(),month:date.getMonth()+1,day:date.getDate()};}
 const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
 function monthBounds(date,type){const p=calendarParts(date,type),start=add(date,1-p.day);let end=add(start,27);for(let i=0;i<6&&calendarParts(add(end,1),type).month===p.month;i++)end=add(end,1);return {start,end};}
 function calendarLabel(date,type,locale,full=false){if(type==="bangla"){const p=bangla(date),n=x=>new Intl.NumberFormat(locale,{useGrouping:false}).format(x),name=(locale.startsWith("bn")?bnNames:enNames)[p.month-1];return (full?n(p.day)+" ":"")+name+" "+n(p.year);}return new Intl.DateTimeFormat(locale,{calendar:type,year:"numeric",month:"long",...(full?{day:"numeric"}:{})}).format(date);}
 function chunks(payload){const str=JSON.stringify(payload),enc=new TextEncoder(),parts=[];let part="",size=0;for(const ch of str){const count=enc.encode(JSON.stringify(ch).slice(1,-1)).length;if(size+count>6500){parts.push(part);part="";size=0;}part+=ch;size+=count;}if(part)parts.push(part);if(parts.reduce((n,p)=>n+enc.encode(JSON.stringify(p)).length,0)>85000)throw Error("Sync backup is too large. Use local export instead.");return parts;}
 return {fonts,backgrounds,layouts,speeds,palettes,settings,categories,reminders,weather,bangla,calendarParts,monthBounds,calendarLabel,chunks};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=MekStudio;
