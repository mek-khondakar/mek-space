"use strict";
const MekStudio=(()=>{
 const fonts=["modern","bold","mono","serif","rounded","split","analog","neon","outline","italic","tiles"], backgrounds=["original","sunrise","sunset","night","aurora","rain","ocean","forest"], layouts=["minimal","standard","productivity"], speeds=["slow","normal","fast"];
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

const initialSettings=MekUpgrade.read(localStorage,'mekfull-preview',{});let state={settings:{calendarType:MekUpgrade.cfg(initialSettings).calendarType,clockFormat:initialSettings.h24?'24':'12'}};
"use strict";
const bn={

 "Set up updates": "আপডেট সেটআপ করুন",
 "Manual update (ZIP)": "নিজে আপডেট করুন (ZIP)",
 "One-time Windows setup": "একবারের উইন্ডোজ সেটআপ",
 "Already installed? Choose Connect updater below.": "আগেই ইনস্টল করেছেন? নিচে আপডেটার সংযুক্ত করুন।",
 "Back up your data. Verify the installer before running it from Downloads.": "ব্যাকআপ নিন। ডাউনলোডস থেকে চালানোর আগে ইনস্টলার যাচাই করুন।",
 "Select the exact folder loaded in Chrome, then choose Install updater.": "Chrome-এ লোড করা একই ফোল্ডার বেছে Install updater চাপুন।",
 "Return here, connect and approve Chrome’s permission once.": "এখানে ফিরে সংযুক্ত করুন এবং একবার Chrome-এর অনুমতি দিন।",
 "Verify installer (SHA-256)": "ইনস্টলার যাচাই (SHA-256)",
 "Checking updater connection…": "আপডেটারের সংযোগ পরীক্ষা হচ্ছে…",
 "Updater not connected. Complete setup once.": "আপডেটার সংযুক্ত নেই। একবার সেটআপ করুন।",
 "New files are installed. Reload MEK Space to activate them.": "নতুন ফাইল ইনস্টল হয়েছে। চালু করতে MEK Space রিলোড করুন।",
 "Reload MEK Space": "MEK Space রিলোড করুন",
 "Connection failed. Check the selected Chrome folder and reconnect.": "সংযোগ ব্যর্থ। Chrome-এর ফোল্ডার মিলিয়ে আবার সংযুক্ত করুন।",
 "The updater did not respond. Check the installed version before retrying.": "আপডেটার সাড়া দেয়নি। আবার চেষ্টা করার আগে ইনস্টল করা ভার্সন দেখুন।",
 "Update failed. Check the folder and retry.": "আপডেট হয়নি। ফোল্ডার দেখে আবার চেষ্টা করুন।"
,
 "Audio Orbit":"অডিও অরবিট",
 "Idle":"নীরব",
 "Sound reactive":"শব্দে সাড়া দেয়",
 "Microphone off":"মাইক্রোফোন বন্ধ",
 "Enable microphone":"মাইক্রোফোন চালু",
 "Stop microphone":"মাইক্রোফোন বন্ধ করুন",
 "Cancel microphone request":"অনুমতির অনুরোধ বাতিল",
 "Mic on":"মাইক চালু",
 "Local sound levels only. No recording or upload.":"শুধু স্থানীয় শব্দের মাত্রা। রেকর্ড বা আপলোড হয় না।",
 "Chrome audio and microphone":"Chrome অডিও ও মাইক্রোফোন",
 "Detect Chrome tab audio":"Chrome ট্যাবের অডিও শনাক্ত করুন",
 "Chrome audio uses an activity animation. Microphone mode responds to local sound levels.":"Chrome অডিওর অ্যানিমেশন চলমান অডিও নির্দেশ করে। মাইক্রোফোন মোড স্থানীয় শব্দের মাত্রায় সাড়া দেয়।",
 "Listening locally":"স্থানীয় শব্দ শুনছে",
 "Ambient sound":"চারপাশের শব্দ",
 "Speak or play a sound":"কথা বলুন বা শব্দ করুন",
 "Waiting for permission":"অনুমতির অপেক্ষায়",
 "Allow microphone access in your browser.":"ব্রাউজারে মাইক্রোফোনের অনুমতি দিন।",
 "Microphone permission denied.":"মাইক্রোফোনের অনুমতি দেওয়া হয়নি।",
 "Microphone unavailable.":"মাইক্রোফোন পাওয়া যায়নি।",
 "Microphone stopped when this tab was hidden.":"ট্যাব আড়াল হওয়ায় মাইক্রোফোন বন্ধ হয়েছে।",
 "Microphone paused for battery saver.":"ব্যাটারি সেভারের জন্য মাইক্রোফোন বন্ধ।",
 "Open this dashboard in a secure tab to use the microphone.":"মাইক্রোফোন ব্যবহার করতে ড্যাশবোর্ডটি নিরাপদ ট্যাবে খুলুন।",

 "Now playing":"এখন বাজছে",
 "Animated Chrome audio popup":"অ্যানিমেটেড Chrome অডিও পপ-আপ",
 "Show audio popup automatically":"স্বয়ংক্রিয় অডিও পপ-আপ দেখান",
 "Detects audio in Chrome tabs only. The animation is illustrative, not a measured waveform.":"শুধু Chrome ট্যাবের অডিও শনাক্ত করে। অ্যানিমেশনটি দৃশ্যমান ইফেক্ট, প্রকৃত সাউন্ড ওয়েভ নয়।",
 "Preview animation":"অ্যানিমেশন প্রিভিউ",
 "Preview":"প্রিভিউ",
 "Animation preview":"অ্যানিমেশন প্রিভিউ",
 "No audio is being played":"কোনো অডিও বাজানো হচ্ছে না",
 "Audio playing in Chrome":"Chrome-এ অডিও বাজছে",
 "Chrome audio tab":"Chrome অডিও ট্যাব",
 "Audio tabs playing":"অডিও চলমান ট্যাব",
 "Open audio tab":"অডিও ট্যাব খুলুন",
 "Dismiss audio popup":"অডিও পপ-আপ বন্ধ করুন",
 "Allow tab titles":"ট্যাবের নাম দেখানোর অনুমতি দিন",
 "Remove tab-title access":"ট্যাবের নামের অনুমতি সরান",
 "Tab titles are optional and stay on this device.":"ট্যাবের নাম ঐচ্ছিক এবং এই ডিভাইসেই থাকে।",
 "Automatic audio detection requires the installed Chrome extension.":"অডিও স্বয়ংক্রিয় শনাক্ত করতে Chrome এক্সটেনশন ইনস্টল করতে হবে।",
 "Tab-title permission was not granted.":"ট্যাবের নাম দেখানোর অনুমতি দেওয়া হয়নি।",
 "Could not change tab-title permission.":"ট্যাবের নামের অনুমতি পরিবর্তন করা যায়নি।",
 "Audio tab is no longer available.":"অডিও ট্যাবটি আর নেই।",

 "Optional name":"নাম (ঐচ্ছিক)",
 "Export all data":"সব তথ্য এক্সপোর্ট",
 "Export or import your dashboard and widgets":"ড্যাশবোর্ড ও উইজেটের তথ্য এক্সপোর্ট বা ইমপোর্ট",
 "Replace your dashboard settings and widget data with this backup?":"এই ব্যাকআপ দিয়ে ড্যাশবোর্ডের সেটিংস ও উইজেটের তথ্য পরিবর্তন করবেন?",
 "Invalid widget data in backup.":"ব্যাকআপের উইজেটের তথ্য সঠিক নয়।",
 "Backup restore failed; previous data retained.":"ব্যাকআপ রিস্টোর হয়নি; আগের তথ্য রাখা হয়েছে।",
 "Backup restore failed; some data could not be rolled back.":"ব্যাকআপ রিস্টোর ব্যর্থ; কিছু তথ্য ফেরানো যায়নি।",
 "Backup is too large.":"ব্যাকআপের আকার বেশি।",
 "This is not a valid MEK backup.":"এটি সঠিক MEK ব্যাকআপ নয়।",
 "A shortcut in this backup is invalid.":"ব্যাকআপে একটি শর্টকাট সঠিক নয়।",
 "Backup exceeds the 1,000 shortcut limit.":"ব্যাকআপে ১,০০০টির বেশি শর্টকাট আছে।",
 "Shortcut limit reached.":"শর্টকাটের সর্বোচ্চ সীমা হয়েছে।",
 "Shortcut no longer exists.":"শর্টকাটটি আর নেই।",
 "Connection unverified":"সংযোগ অনিশ্চিত",
 "Weather service could not verify internet access.":"আবহাওয়া সেবা ইন্টারনেট সংযোগ যাচাই করতে পারেনি।",
 "Previous note available":"আগের নোট পাওয়া যাবে",
 "Recover previous note":"আগের নোট ফেরান",
 "Restore the previous note? Your current note will be kept for recovery.":"আগের নোট ফেরাবেন? বর্তমান নোট পুনরুদ্ধারের জন্য রাখা হবে।",
 "Complete task":"কাজ সম্পন্ন করুন",
 "GitHub profile settings":"GitHub প্রোফাইল সেটিংস",
 "LinkedIn network":"LinkedIn নেটওয়ার্ক",
 "New task":"নতুন কাজ",
 "Add task":"কাজ যোগ করুন",
 "Choose weather location":"আবহাওয়ার স্থান নির্বাচন",
 "Refresh weather":"আবহাওয়া আপডেট করুন",
 "Reset timer":"টাইমার রিসেট",
 "Reset countdown":"কাউন্টডাউন রিসেট",
 "Focus duration":"ফোকাসের সময়কাল",
 "Close settings":"সেটিংস বন্ধ করুন",
 "Close":"বন্ধ করুন",
 "Find a setting":"সেটিংস খুঁজুন",
 "Search engine":"সার্চ ইঞ্জিন",
 "Search the web or enter a URL":"ওয়েবে খুঁজুন অথবা লিংক লিখুন",
 "Task completions by day":"দিন অনুযায়ী সম্পন্ন কাজ",
 "Phrase language":"বাক্যের ভাষা",
 "e.g. Dhaka, Feni, London":"যেমন ঢাকা, ফেনী, লন্ডন",
 "e.g. My portfolio":"যেমন আমার পোর্টফোলিও",
 "Good morning":"শুভ সকাল",
 "Good afternoon":"শুভ দুপুর",
 "Good evening":"শুভ সন্ধ্যা",

 "Explore 360°":"৩৬০° দেখুন","Return to Moon":"চাঁদে ফিরুন","Rotate 45°":"৪৫° ঘোরান","Earth-facing view":"পৃথিবীমুখী দৃশ্য","Illustrative 360° view":"চিত্রিত ৩৬০° দৃশ্য","Illustrative surface":"চিত্রিত পৃষ্ঠ",
 "Reset":"রিসেট","Reset this countdown?":"এই কাউন্টডাউনটি রিসেট করবেন?","Countdown reset.":"কাউন্টডাউন রিসেট হয়েছে।",
 "Daylight":"দিনের আলো","Sunrise":"সূর্যোদয়","Sunset":"সূর্যাস্ত","Illustrative path · Open-Meteo times":"চিত্রিত গতিপথ · Open-Meteo সময়","Moon phase":"চাঁদের দশা","Calculated":"গণনাভিত্তিক","Approximate illumination":"আনুমানিক আলোকিত অংশ","New moon":"অমাবস্যা","Waxing crescent":"বর্ধমান অর্ধচন্দ্র","First quarter":"প্রথম চতুর্থাংশ","Waxing gibbous":"বর্ধমান প্রায় পূর্ণ চাঁদ","Full moon":"পূর্ণিমা","Waning gibbous":"ক্ষয়মান প্রায় পূর্ণ চাঁদ","Last quarter":"শেষ চতুর্থাংশ","Waning crescent":"ক্ষয়মান অর্ধচন্দ্র","Countdown journey":"লক্ষ্যের কাউন্টডাউন","Set goal":"লক্ষ্য নির্ধারণ","Set a date to begin":"শুরু করতে তারিখ নির্ধারণ করুন","Goal":"লক্ষ্য","Goal name":"লক্ষ্যের নাম","Target date and time":"লক্ষ্যের তারিখ ও সময়","Save goal":"লক্ষ্য সংরক্ষণ","Exam, project, birthday":"পরীক্ষা, প্রজেক্ট, জন্মদিন","Task activity":"কাজের অগ্রগতি","Last 7 days":"গত ৭ দিন","Task completions logged":"সম্পন্ন কাজের রেকর্ড","Current tasks":"বর্তমান কাজ","Phrase of the moment":"ভাষা শেখা","Next":"পরবর্তী","Phrasebook":"বাক্যভান্ডার","Listen":"শুনুন","Translate text":"অনুবাদ করুন","Quick dice":"ডাইস","Random choice":"এলোমেলো নির্বাচন","Tap to roll":"ট্যাপ করে ঘোরান","Roll dice":"ডাইস ঘোরান","Awaiting weather":"আবহাওয়ার অপেক্ষায়","Before sunrise":"সূর্যোদয়ের আগে","After sunset":"সূর্যাস্তের পরে","In daylight":"দিনের আলোতে","days":"দিন","hrs":"ঘণ্টা","Arrived!":"লক্ষ্যে পৌঁছেছেন!","Edit goal":"লক্ষ্য সম্পাদনা","Enter a name and a future date.":"নাম ও ভবিষ্যতের তারিখ দিন।",
 "Manage apps":"অ্যাপ পরিচালনা","Manage shortcuts and icon shapes by category":"ক্যাটাগরি অনুযায়ী অ্যাপ ও আইকনের শেপ","Preview category shapes here. Choose Save settings to keep them.": "এখানে ক্যাটাগরির শেপ দেখে নিন। রাখতে সেটিংস সেভ করুন।", "Analog": "কাঁটাওয়ালা ঘড়ি", "Neon": "নিয়ন", "Outline": "আউটলাইন", "Italic serif": "বাঁকা সেরিফ", "Dark tiles": "গাঢ় টাইলস","Category icon shape":"ক্যাটাগরির আইকনের শেপ","App icon shape":"এই অ্যাপের আইকনের শেপ","Use category shape":"ক্যাটাগরির শেপ ব্যবহার করুন","Rounded square":"গোল কোণযুক্ত বর্গ","Circle":"বৃত্ত","Hexagon":"ষড়ভুজ","Triangle":"ত্রিভুজ","Bloom":"ফুল","Shield":"ঢাল","Pebble":"নুড়ি","Diamond":"হীরা","Leaf":"পাতা","Clover":"ক্লোভার","Arch":"খিলান","Seal":"সিলমোহর","Add app":"অ্যাপ যোগ","Edit app":"অ্যাপ সম্পাদনা","Remove app":"অ্যাপ সরান","Save app":"অ্যাপ সেভ","New app":"নতুন অ্যাপ","Back":"পেছনে","app":"অ্যাপ","apps":"অ্যাপ","Apps in this category":"এই ক্যাটাগরির অ্যাপ","No apps in this category.":"এই ক্যাটাগরিতে কোনো অ্যাপ নেই।","Icon shape saved.":"আইকনের শেপ সেভ হয়েছে।","No shortcuts here. Manage apps in Settings or try another search.":"এখানে কোনো শর্টকাট নেই। সেটিংসে অ্যাপ পরিচালনা করুন অথবা অন্যভাবে খুঁজুন।","Choose a valid category and shape.":"সঠিক ক্যাটাগরি ও শেপ বেছে নিন।",

 "Switch to light mode":"লাইট মোড চালু করুন","Switch to dark mode":"ডার্ক মোড চালু করুন","Shortcut categories":"শর্টকাটের বিভাগ",

 "Events":"ইভেন্ট","Week":"সপ্তাহ","Month":"মাস","Calendar view":"ক্যালেন্ডার ভিউ","Previous period":"আগের সময়কাল","Next period":"পরের সময়কাল","Previous week":"আগের সপ্তাহ","Next week":"পরের সপ্তাহ","Previous month":"আগের মাস","Next month":"পরের মাস","Choose a date":"তারিখ বাছুন","Add event":"ইভেন্ট যোগ করুন","Edit event":"ইভেন্ট সম্পাদনা","Event title":"ইভেন্টের নাম","What are you planning?":"কী পরিকল্পনা করছেন?","Time (optional)":"সময় (ঐচ্ছিক)","Save event":"ইভেন্ট সেভ করুন","Nothing planned":"কোনো পরিকল্পনা নেই","All day":"সারাদিন","Event saved.":"ইভেন্ট সেভ হয়েছে।","Event deleted.":"ইভেন্ট মুছে ফেলা হয়েছে।","Delete this event?":"ইভেন্টটি মুছে ফেলবেন?","Enter an event title.":"ইভেন্টের নাম লিখুন।","Event limit reached.":"ইভেন্টের সর্বোচ্চ সীমা পূর্ণ হয়েছে।",

 "Settings":"সেটিংস","Find a setting…":"সেটিংস খুঁজুন…","Language & identity":"ভাষা ও পরিচয়","Name and interface language":"নাম ও ইন্টারফেসের ভাষা","Theme and color style":"থিম ও রঙের ধরন","Wallpaper":"ওয়ালপেপার","Choose your background image":"ব্যাকগ্রাউন্ডের ছবি নির্বাচন","Time format and link behavior":"সময় ও লিংক খোলার ধরন","Choose which dashboard cards appear":"ড্যাশবোর্ডে কোন উইজেট থাকবে","Export or import your settings":"সেটিংস এক্সপোর্ট বা ইমপোর্ট","No matching settings":"কোনো সেটিংস পাওয়া যায়নি","Saved on this device":"এই ডিভাইসে সেভ হয়",

 "AI tools":"এআই টুলস","Daily essentials":"দৈনন্দিন","Developer tools":"ডেভেলপার","Study & productivity":"পড়াশোনা ও কাজ","Social & entertainment":"সামাজিক ও বিনোদন","Personal":"ব্যক্তিগত","All links":"সব লিংক","All shortcuts":"সব শর্টকাট","Add link":"লিংক যোগ","My workspace":"আমার কর্মক্ষেত্র","Customize":"সাজান","Tasks":"কাজের তালিকা","Focus session":"ফোকাস সেশন","Quick notes":"দ্রুত নোট","Calendar":"ক্যালেন্ডার","World clock":"বিশ্বঘড়ি","Weather":"আবহাওয়া","Location":"স্থান","Feels like":"অনুভূত","Humidity":"আর্দ্রতা","Wind":"বাতাস","Loading weather…":"আবহাওয়া লোড হচ্ছে…","Choose your city":"আপনার শহর নির্বাচন করুন","Search city":"শহর খুঁজুন","Find city":"শহর খুঁজুন","No cities found.":"কোনো শহর পাওয়া যায়নি।","Searching…":"খোঁজা হচ্ছে…","Choose a result below.":"নিচ থেকে একটি শহর নির্বাচন করুন।","Could not find cities. Try again.":"শহর খুঁজে পাওয়া যায়নি। আবার চেষ্টা করুন।","Weather unavailable":"আবহাওয়া পাওয়া যাচ্ছে না","Live":"লাইভ","Cached":"আগের তথ্য","Updating…":"আপডেট হচ্ছে…","Offline":"অফলাইন","Online":"অনলাইন",
 "Clear completed":"সম্পন্ন কাজ সরান","Copy":"কপি","Today":"আজ","Saved locally":"ডিভাইসে সেভ হয়েছে","Not saved":"সেভ হয়নি","Local times":"স্থানীয় সময়","Focus time":"মনোযোগের সময়","Stay focused":"মনোযোগ ধরে রাখুন","Complete":"শেষ","Start":"শুরু","Pause":"বিরতি","Restart":"আবার শুরু","No tasks yet.":"এখনও কোনো কাজ নেই।","characters":"অক্ষর","Search":"খুঁজুন","Close dialog":"ডায়ালগ বন্ধ","Good morning":"শুভ সকাল","Good afternoon":"শুভ দুপুর","Good evening":"শুভ সন্ধ্যা","Add shortcut":"শর্টকাট যোগ","Edit shortcut":"শর্টকাট সম্পাদনা","Name":"নাম","Website URL":"ওয়েবসাইটের ঠিকানা","Category":"ক্যাটাগরি","Delete":"মুছুন","Cancel":"বাতিল","Save shortcut":"শর্টকাট সেভ","Personalize your space":"নিজের মতো সাজান","Make your new tab feel like home.":"আপনার নতুন ট্যাব নিজের মতো সাজান।","Appearance":"ডিজাইন","Your name":"আপনার নাম","Theme":"থিম","Language":"ভাষা","Custom wallpaper":"নিজস্ব ওয়ালপেপার","PNG, JPG or WebP, up to 2 MB":"PNG, JPG অথবা WebP, সর্বোচ্চ ২ এমবি","Restore default wallpaper":"আগের ওয়ালপেপার ফেরান","Clock & shortcuts":"ঘড়ি ও শর্টকাট","Clock format":"ঘড়ির ধরন","Open links":"লিংক খুলুন","Show seconds":"সেকেন্ড দেখান","Widgets":"উইজেট","Backup & restore":"ব্যাকআপ ও রিস্টোর","Export shortcuts & settings":"শর্টকাট ও সেটিংস এক্সপোর্ট","Import":"ইমপোর্ট","Save settings":"সেটিংস সেভ","Aurora night":"অরোরা রাত","Deep blue":"গভীর নীল","Soft daylight":"নরম দিনের আলো","Follow system":"সিস্টেম অনুযায়ী","12-hour":"১২ ঘণ্টা","24-hour":"২৪ ঘণ্টা","This tab":"এই ট্যাবে","New tab":"নতুন ট্যাবে","15 min":"১৫ মিনিট","25 min":"২৫ মিনিট","50 min":"৫০ মিনিট","Search the web or enter a URL…":"ওয়েবে খুঁজুন অথবা লিংক লিখুন…","Find a shortcut":"শর্টকাট খুঁজুন","What needs to get done?":"কোন কাজটি করতে হবে?","Capture an idea, reminder or anything on your mind…":"আইডিয়া, কাজ বা মনে রাখার বিষয় লিখুন…",
 "Clear sky":"পরিষ্কার আকাশ","Mainly clear":"প্রায় পরিষ্কার","Partly cloudy":"আংশিক মেঘলা","Overcast":"মেঘাচ্ছন্ন","Fog":"কুয়াশা","Drizzle":"গুঁড়ি গুঁড়ি বৃষ্টি","Rain":"বৃষ্টি","Snow":"তুষারপাত","Rain showers":"বৃষ্টির ঝাপটা","Thunderstorm":"বজ্রঝড়","Mixed precipitation":"মিশ্র বৃষ্টিপাত","Condition unavailable":"অবস্থা অজানা","Dhaka":"ঢাকা","London":"লন্ডন","New York":"নিউ ইয়র্ক","km/h":"কিমি/ঘণ্টা","Cached data":"আগের তথ্য",
 "Shortcut saved.":"শর্টকাট সেভ হয়েছে।","Shortcut deleted.":"শর্টকাট মুছে ফেলা হয়েছে।","Settings saved.":"সেটিংস সেভ হয়েছে।","Note copied.":"নোট কপি হয়েছে।","Focus session complete!":"ফোকাস সেশন শেষ!","No shortcuts here. Add a shortcut or try another search.":"এখানে কোনো লিংক নেই। লিংক যোগ করুন অথবা আবার খুঁজুন।","Could not save settings in this browser.":"সেটিংস সেভ করা যায়নি।","Full screen is unavailable.":"ফুলস্ক্রিন চালু করা যায়নি।","Remove completed tasks?":"সম্পন্ন কাজগুলো সরিয়ে দেবেন?","Task limit reached.":"কাজের সর্বোচ্চ সীমা পূর্ণ হয়েছে।","Could not save widget data.":"উইজেটের তথ্য সেভ করা যায়নি।","Select and copy your note.":"নোট নির্বাচন করে কপি করুন।","Please enter a name.":"নাম লিখুন।","Backup imported.":"ব্যাকআপ ইমপোর্ট হয়েছে।","Choose a PNG, JPG or WebP under 2 MB.":"২ এমবির ছোট PNG, JPG বা WebP নির্বাচন করুন।","Wallpaper ready. Save settings to apply.":"ওয়ালপেপার প্রস্তুত। প্রয়োগ করতে সেভ করুন।","Default wallpaper selected. Save to apply.":"ডিফল্ট ওয়ালপেপার নির্বাচন হয়েছে। প্রয়োগ করতে সেভ করুন।","Imported for this session only.":"শুধু এই সেশনের জন্য ইমপোর্ট হয়েছে।","Replace your current shortcuts and settings with this backup?":"এই ব্যাকআপ দিয়ে বর্তমান শর্টকাট ও সেটিংস পরিবর্তন করবেন?","Enter a shortcut name.":"শর্টকাটের নাম লিখুন।","Enter a website address.":"ওয়েবসাইটের ঠিকানা লিখুন।","Please enter a valid HTTP or HTTPS website address.":"সঠিক HTTP বা HTTPS ঠিকানা লিখুন।","(calc.)":"(গণনা অনুযায়ী)"
};
Object.assign(bn,{"Reminders": "রিমাইন্ডার", "Reminder": "রিমাইন্ডার", "Add reminder": "রিমাইন্ডার যোগ", "Enable browser alerts": "ব্রাউজার নোটিফিকেশন চালু", "Calendar system": "ক্যালেন্ডারের ধরন", "Gregorian": "ইংরেজি ক্যালেন্ডার", "Bangla calendar": "বাংলা ক্যালেন্ডার", "Hijri (calculated)": "হিজরি (গণনা অনুযায়ী)", "Arrange": "সাজান", "Done arranging": "সাজানো শেষ", "Drag widget": "উইজেট টেনে সরান", "Move earlier": "আগে নিন", "Move later": "পরে নিন", "Toggle card width": "কার্ডের প্রস্থ বদলান", "Drag cards or use the arrows.": "কার্ড টানুন অথবা তীর চিহ্ন ব্যবহার করুন।", "Clock style": "ঘড়ির ফন্ট", "Modern": "আধুনিক", "Bold": "মোটা", "Digital": "ডিজিটাল", "Classic serif": "ক্লাসিক সেরিফ", "Soft rounded": "গোলাকার", "Glass segments": "গ্লাস বক্স", "Background theme": "ব্যাকগ্রাউন্ড থিম", "Original landscape": "মূল ল্যান্ডস্কেপ", "Sunrise": "সূর্যোদয়", "Sunset": "সূর্যাস্ত", "Midnight": "মধ্যরাত", "Aurora": "অরোরা", "Rainy sky": "বৃষ্টির আকাশ", "Ocean": "সমুদ্র", "Forest": "বন", "Live weather animation": "আবহাওয়ার লাইভ অ্যানিমেশন", "Weather effects follow your selected city.": "নির্বাচিত শহরের আবহাওয়া অনুযায়ী অ্যানিমেশন হবে।", "Preview weather": "আবহাওয়া প্রিভিউ", "Live conditions": "বর্তমান আবহাওয়া", "Heat": "গরম", "Sunlight": "সূর্যালোক", "Layout preset": "লেআউট প্রিসেট", "Minimal": "মিনিমাল", "Standard": "স্ট্যান্ডার্ড", "Productivity": "কাজের লেআউট", "Shortcut icon size": "শর্টকাট আইকনের আকার", "Shortcut spacing": "শর্টকাটের ব্যবধান", "Animation speed": "অ্যানিমেশনের গতি", "Slow": "ধীর", "Normal": "স্বাভাবিক", "Fast": "দ্রুত", "Battery saver": "ব্যাটারি সেভার", "Battery saver pauses decorative animation.": "ব্যাটারি সেভার সাজসজ্জার অ্যানিমেশন বন্ধ রাখে।", "Welcome setup": "প্রাথমিক সেটআপ", "Accent color": "অ্যাকসেন্ট রং", "Default": "ডিফল্ট", "Lavender": "ল্যাভেন্ডার", "Mint": "মিন্ট", "Sky blue": "আকাশি", "Peach": "পিচ", "Rose": "গোলাপি", "Gold": "সোনালি", "Card opacity": "কার্ডের অস্বচ্ছতা", "Layout & motion": "লেআউট ও অ্যানিমেশন", "Adjust spacing, presets and performance": "ব্যবধান, প্রিসেট ও পারফরম্যান্স", "Custom categories": "নিজস্ব ক্যাটাগরি", "Create and organize shortcut groups": "শর্টকাটের গ্রুপ তৈরি ও সাজান", "New category name": "নতুন ক্যাটাগরির নাম", "Create category": "ক্যাটাগরি তৈরি", "Category name": "ক্যাটাগরির নাম", "Rename": "নাম বদলান", "Remove": "সরান", "Remove category? Its links will move to Personal.": "ক্যাটাগরিটি সরাবেন? লিংকগুলো ব্যক্তিগত বিভাগে যাবে।", "Enter a name; up to 12 custom categories.": "নাম লিখুন; সর্বোচ্চ ১২টি নতুন ক্যাটাগরি।", "Category created.": "ক্যাটাগরি তৈরি হয়েছে।", "Bookmark manager": "বুকমার্ক ম্যানেজার", "Import and export your links": "লিংক ইমপোর্ট ও এক্সপোর্ট", "Import copies links; your Chrome bookmarks remain unchanged.": "লিংকের কপি তৈরি হবে; Chrome বুকমার্ক অপরিবর্তিত থাকবে।", "Import Chrome bookmarks": "Chrome বুকমার্ক ইমপোর্ট", "Import bookmarks HTML": "বুকমার্ক HTML ইমপোর্ট", "Export bookmarks HTML": "বুকমার্ক HTML এক্সপোর্ট", "links imported (duplicates skipped).": "লিংক ইমপোর্ট হয়েছে (ডুপ্লিকেট বাদ)।", "Install the extension or import an HTML bookmarks file.": "এক্সটেনশন ইনস্টল করুন অথবা HTML বুকমার্ক ফাইল ইমপোর্ট করুন।", "Could not import bookmarks.": "বুকমার্ক ইমপোর্ট করা যায়নি।", "Cloud sync": "ক্লাউড সিঙ্ক", "Sync across signed-in Chrome devices": "সাইন ইন করা Chrome ডিভাইসগুলোতে সিঙ্ক", "Chrome Sync uses your signed-in browser account. Images stay local.": "Chrome Sync আপনার সাইন ইন করা অ্যাকাউন্ট ব্যবহার করে। ছবি ডিভাইসেই থাকে।", "Upload to Chrome Sync": "Chrome Sync-এ আপলোড", "Restore from Chrome Sync": "Chrome Sync থেকে ফেরান", "Chrome Sync is available in the installed extension only.": "Chrome Sync শুধুমাত্র ইনস্টল করা এক্সটেনশনে কাজ করে।", "Upload your dashboard, notes and events to Chrome Sync?": "ড্যাশবোর্ড, নোট ও ইভেন্ট Chrome Sync-এ আপলোড করবেন?", "Replace your local data with the synced backup?": "সিঙ্ক করা ব্যাকআপ দিয়ে বর্তমান তথ্য বদলাবেন?", "Cloud backup saved.": "ক্লাউড ব্যাকআপ সেভ হয়েছে।", "Cloud backup restored.": "ক্লাউড ব্যাকআপ ফেরানো হয়েছে।", "No cloud backup found.": "ক্লাউড ব্যাকআপ পাওয়া যায়নি।", "Cloud backup is incomplete.": "ক্লাউড ব্যাকআপ অসম্পূর্ণ।", "Cloud sync failed.": "ক্লাউড সিঙ্ক ব্যর্থ হয়েছে।", "Sync backup is too large. Use local export instead.": "ব্যাকআপ বড়। লোকাল এক্সপোর্ট ব্যবহার করুন।", "No reminders yet.": "এখনও রিমাইন্ডার নেই।", "Mark reminder complete": "রিমাইন্ডার সম্পন্ন করুন", "Due": "সময় হয়েছে", "Reminder title": "রিমাইন্ডারের নাম", "Date and time": "তারিখ ও সময়", "Save reminder": "রিমাইন্ডার সেভ", "Enter a valid reminder; limit 50.": "সঠিক রিমাইন্ডার দিন; সর্বোচ্চ ৫০টি।", "Delete this reminder?": "রিমাইন্ডারটি মুছবেন?", "Dashboard alerts work while this page is open. Install the extension for browser alerts.": "পেজ খোলা থাকলে ড্যাশবোর্ডে সতর্কতা পাবেন। ব্রাউজার নোটিফিকেশনের জন্য এক্সটেনশন ইনস্টল করুন।", "Browser alerts enabled.": "ব্রাউজার নোটিফিকেশন চালু হয়েছে।", "Could not enable browser alerts.": "ব্রাউজার নোটিফিকেশন চালু করা যায়নি।", "Welcome to MEK Space": "MEK Space-এ স্বাগতম", "Choose a few preferences to make this space yours.": "কিছু পছন্দ বেছে নিজের মতো সাজান।", "Skip": "এড়িয়ে যান", "Get started": "শুরু করুন"});
Object.assign(bn, {
 "Software updates":"সফটওয়্যার আপডেট",
 "Check for new MEK Space versions":"MEK Space-এর নতুন সংস্করণ খুঁজুন",
 "Installed version":"বর্তমান সংস্করণ",
 "Check for updates automatically":"স্বয়ংক্রিয়ভাবে আপডেট খুঁজুন",
 "Check for updates":"আপডেট খুঁজুন",
 "Checking for updates…":"আপডেট খোঁজা হচ্ছে…",
 "You are up to date.":"আপনি সর্বশেষ সংস্করণ ব্যবহার করছেন।",
 "Could not check for updates. Try again.":"আপডেট পরীক্ষা করা যায়নি। আবার চেষ্টা করুন।",
 "You are offline. Try again when connected.":"আপনি অফলাইনে আছেন। ইন্টারনেট সংযোগ হলে আবার চেষ্টা করুন।",
 "A new update is available!":"নতুন আপডেট এসেছে!",
 "Download update":"আপডেট ডাউনলোড",
 "Remind me later":"পরে মনে করিয়ে দিন",
 "Installation instructions":"ইনস্টল করার নিয়ম",
 "GitHub updates are downloaded and installed manually.":"GitHub-এর আপডেট ডাউনলোড করে নিজে ইনস্টল করতে হবে।"
});
Object.assign(bn, {
  "Update Now": "এখনই আপডেট করুন",
  "Connect updater": "আপডেটার সংযুক্ত করুন",
  "Download Windows installer": "Windows ইনস্টলার ডাউনলোড",
  "Windows 10/11: run the installer once, then connect. You can also use the ZIP manually.": "Windows 10/11-এ একবার ইনস্টলার চালিয়ে সংযোগ দিন। চাইলে ZIP দিয়েও আপডেট করতে পারবেন।",
  "Download ZIP": "ZIP ডাউনলোড",
  "Downloading and verifying the update…": "আপডেট ডাউনলোড ও যাচাই করা হচ্ছে…",
  "Connecting to the Windows updater…": "Windows আপডেটারের সঙ্গে সংযোগ করা হচ্ছে…",
  "Updater permission was not granted.": "আপডেটারের অনুমতি দেওয়া হয়নি।",
  "Release verification failed. Check for updates again.": "রিলিজ যাচাই করা যায়নি। আবার আপডেট খুঁজুন।",
  "Another update is running.": "আরেকটি আপডেট চলছে।",
  "Folder unavailable. Close open files and retry.": "ফোল্ডারটি ব্যবহার করা যাচ্ছে না। খোলা ফাইল বন্ধ করে আবার চেষ্টা করুন।",
  "Download failed. Check your connection and retry.": "ডাউনলোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
  "Run the Windows installer, then connect the updater again.": "Windows ইনস্টলার চালিয়ে সেটিংস থেকে আপডেটার আবার সংযুক্ত করুন।",
  "Version mismatch. Reload MEK Space in Chrome and check again.": "সংস্করণ মিলছে না। Chrome-এ MEK Space রিলোড করে আবার দেখুন।",
  "Windows updater connected.": "Windows আপডেটার সংযুক্ত হয়েছে।",
  "Update installed. Reloading MEK Space…": "আপডেট ইনস্টল হয়েছে। MEK Space রিলোড হচ্ছে…",
  "MEK Space updated successfully.": "MEK Space সফলভাবে আপডেট হয়েছে।"
});
Object.assign(bn,{"Typography": "টাইপোগ্রাফি", "Entire workspace": "সম্পূর্ণ ওয়ার্কস্পেস", "Greeting": "শুভেচ্ছা", "Date": "তারিখ", "Clock font": "ঘড়ির ফন্ট", "Weather animation": "আবহাওয়ার অ্যানিমেশন", "Arrange widgets": "কার্ড সাজান", "Reset order": "ক্রম রিসেট করুন", "Focus demo": "ফোকাস ডেমো", "Pattern Pulse": "প্যাটার্ন পালস", "Laser Logic": "লেজার লজিক", "Language lab": "ভাষা শিক্ষা"});
Object.assign(bn,{"Midnight lake":"তারাভরা হ্রদ","Tea valley":"চা উপত্যকা","Amber river":"সোনালি নদী","Coral bay":"প্রবাল সৈকত","Studio view":"স্টুডিও ভিউ","Enable Chrome tab audio":"ক্রোম ট্যাব অডিও চালু করুন","Permission granted":"অনুমতি দেওয়া হয়েছে","Permission not granted":"অনুমতি দেওয়া হয়নি","links imported":"লিংক ইমপোর্ট হয়েছে","My photo":"আমার ছবি","Original":"অরিজিনাল","Inherit":"মূল ফন্ট"});
let localeCode="en";
const tr=s=>localeCode==="bn"?(bn[s]||s):s;
const langLocale=()=>localeCode==="bn"?"bn-BD":"en-US";
const numeral=n=>localeCode==="bn"?String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[Number(d)]):String(n);

const motionOff=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,motionScale=()=>1,toast=m=>window.flash?.(m),commitApps=n=>{state=n;try{const cfg=MekUpgrade.read(localStorage,"mekfull-preview",{});cfg.calendarType=n.settings.calendarType;localStorage.setItem("mekfull-preview",JSON.stringify(cfg));window.mekCalendarChanged?.(cfg.calendarType)}catch{}return true};
function el(t,c,v){let a=document.createElement(t);if(c)a.className=c;if(v!=null)a.textContent=v;return a}
"use strict";
(() => {
  const $=id=>document.getElementById(id), key="lab-cal";
  const limit=500, minYear=1900, maxYear=2100;
  // Local civil dates, not UTC strings, to avoid dates shifting with time zones.
  const civil=(d=new Date())=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);
  const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
  const keyFor=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  const dateFormat=(date,options)=>new Intl.DateTimeFormat(langLocale(),options).format(date);
  const monday=d=>addDays(d,-((d.getDay()+6)%7));
  const isValidDate=k=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;const [y,m,d]=k.split("-").map(Number);return y>=minYear&&y<=maxYear&&keyFor(new Date(y,m-1,d,12))===k;};
  const validTime=t=>t===""||/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  function read(){
    try{
      const list=JSON.parse(localStorage.getItem(key)||"[]");
      return Array.isArray(list)?list.filter(e=>e&&typeof e.id==="string"&&typeof e.date==="string"&&isValidDate(e.date)&&typeof e.title==="string"&&e.title.trim()&&e.title.length<=100&&typeof e.time==="string"&&validTime(e.time)).slice(0,limit):[];
    }catch{return [];}
  }
  let events=read(), selected=civil(), view="week", editingId=null, editingDate=null, lastToday=keyFor(civil()), gridSignature="", lastSelected="", lastEventsSignature="";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const highlight=$("calMarker"), cells=$("calCells"), grid=$("calendar");
  const timeLabel=t=>{if(!t)return tr("All day");const [h,m]=t.split(":").map(Number);const d=new Date(2000,0,1,h,m);return dateFormat(d,{hour:"numeric",minute:"2-digit",hour12:state.settings.clockFormat==="12"});};
  function save(next){
    try{localStorage.setItem(key,JSON.stringify(next));events=next;return true;}
    catch{$("calError").textContent=tr("Could not save widget data.");return false;}
  }
  function range(){
    if(view==="week")return {start:monday(selected),count:7};
    const bounds=MekStudio.monthBounds(selected,state.settings.calendarType);const start=monday(bounds.start);
    const end=bounds.end;
    return {start,count:(Math.round((monday(end)-start)/604800000)+1)*7};
  }
  function renderCalendar({animate=true,focusDate=false}={}){
    const selectedKey=keyFor(selected),todayKey=keyFor(civil()),{start,count}=range();
    const byDate=new Map();
    for(const event of events){if(!byDate.has(event.date))byDate.set(event.date,[]);byDate.get(event.date).push(event);}
    const observances={'02-21':'Language Martyrs’ Day','03-26':'Independence Day','04-14':'Bangla New Year','05-01':'May Day','12-16':'Victory Day','12-25':'Christmas'};for(let i=0;i<count;i++){let date=keyFor(addDays(start,i)),title=observances[date.slice(5)];if(title){let list=byDate.get(date)||[];list.push({title,time:'',kind:'Holiday',fixed:true});byDate.set(date,list)}}const type=state.settings.calendarType;const signature=[view,keyFor(start),count,localeCode,type].join("|");
    const rebuild=signature!==gridSignature;
    $("calSwitch").dataset.view=view;
    $("calWeek").setAttribute("aria-pressed",String(view==="week"));$("calMonth").setAttribute("aria-pressed",String(view==="month"));
    $("calSwitch").setAttribute("aria-label",tr("Calendar view"));cells.setAttribute("aria-label",tr("Choose a date"));
    $("prevMonth").setAttribute("aria-label",tr(view==="week"?"Previous week":"Previous month"));
    $("nextMonth").setAttribute("aria-label",tr(view==="week"?"Next week":"Next month"));
    $("calAdd").setAttribute("aria-label",tr("Add event"));$("calAdd").title=tr("Add event");
    $("calDay").textContent=numeral(MekStudio.calendarParts(selected,type).day);$("calWeekday").textContent=dateFormat(selected,{weekday:"long"});$("monthLabel").textContent=MekStudio.calendarLabel(selected,type,langLocale());
    if(animate&&lastSelected&&lastSelected!==selectedKey&&!motionOff()){
      $("calDay").animate([{opacity:.4,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:250*motionScale(),easing:"ease-out"});
    }
    if(rebuild){
      gridSignature=signature;
      $("calWeekdays").replaceChildren();
      for(let i=0;i<7;i++)$("calWeekdays").append(el("span",null,dateFormat(addDays(start,i),{weekday:"short"})));
      cells.replaceChildren();
      for(let i=0;i<count;i++){
        const d=addDays(start,i),button=el("button","cal-cell");button.type="button";button.dataset.date=keyFor(d);
        button.append(el("span","cal-number",numeral(MekStudio.calendarParts(d,type).day)),el("span","cal-dot"));
        button.addEventListener("click",()=>select(d,true));cells.append(button);
      }
    }
    grid.style.setProperty("--rows",String(count/7));
    let chosen;
    for(const [i,button] of [...cells.children].entries()){
      const d=addDays(start,i),k=button.dataset.date,active=k===selectedKey,hasEvent=byDate.has(k);
      button.classList.toggle("is-other",view==="month"&&MekStudio.calendarParts(d,type).month!==MekStudio.calendarParts(selected,type).month);
      if(hasEvent)button.lastElementChild.style.background=({Study:'#8df4cb',Holiday:'#ffb290',Birthday:'#ff99dc',Meeting:'#80cdff'})[byDate.get(k)[0].kind]||'var(--accent)';button.classList.toggle("has-event",hasEvent);button.classList.toggle("is-today",k===todayKey);
      button.setAttribute("aria-label",dateFormat(d,{dateStyle:"full"})+(hasEvent?", "+numeral(byDate.get(k).length)+" "+tr("Events"):""));
      button.setAttribute("aria-pressed",String(active));button.tabIndex=active?0:-1;
      if(k===todayKey)button.setAttribute("aria-current","date");else button.removeAttribute("aria-current");
      if(active){chosen=button;highlight.style.setProperty("--column",String(i%7));highlight.style.setProperty("--row",String(Math.floor(i/7)));}
    }
    if(focusDate&&chosen)chosen.focus({preventScroll:true});
    const dayEvents=(byDate.get(selectedKey)||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)||a.title.localeCompare(b.title));
    const agendaSignature=JSON.stringify([selectedKey,localeCode,state.settings.clockFormat,dayEvents]);
    if(agendaSignature!==lastEventsSignature){
      lastEventsSignature=agendaSignature;
      $("calEvents").replaceChildren();
      if(!dayEvents.length)$("calEvents").append(el("p","cal-empty",tr("Nothing planned")));
      for(const event of dayEvents){
        const button=el("button","cal-event");button.type="button";
        const text=el("span","cal-event-text");text.append(el("strong",null,event.title),el("small",null,timeLabel(event.time)));
        button.append(text,el("span","cal-event-edit","›"));button.setAttribute("aria-label",tr("Edit event")+": "+event.title);
        button.onclick=()=>event.fixed?toast(event.title):openEditor(event);$("calEvents").append(button);
      }
      if(animate&&lastSelected&&!motionOff())$("calEvents").animate([{opacity:.35,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],{duration:220*motionScale(),easing:"ease-out"});
    }
    lastSelected=selectedKey;
    $("prevMonth").disabled=selected.getFullYear()===minYear&&(view==="month"?selected.getMonth()===0:addDays(selected,-7).getFullYear()<minYear);
    $("nextMonth").disabled=selected.getFullYear()===maxYear&&(view==="month"?selected.getMonth()===11:addDays(selected,7).getFullYear()>maxYear);
  }
  function select(d,focusDate=false){
    if(d.getFullYear()<minYear||d.getFullYear()>maxYear)return;
    selected=civil(d);renderCalendar({focusDate});
  }
  function navigate(direction){
    if(view==="week"){select(addDays(selected,direction*7));return;}
    const bounds=MekStudio.monthBounds(selected,state.settings.calendarType),next=direction<0?addDays(bounds.start,-1):addDays(bounds.end,1);const target=MekStudio.monthBounds(next,state.settings.calendarType);select(addDays(target.start,Math.min(MekStudio.calendarParts(selected,state.settings.calendarType).day-1,Math.round((target.end-target.start)/86400000))));
  }
  $("calendarType").value=state.settings.calendarType;$("calendarType").onchange=()=>{const type=$("calendarType").value;if(commitApps({...state,settings:{...state.settings,calendarType:type}}))renderCalendar();};
  document.addEventListener("mek-settings-applied",()=>{$("calendarType").value=state.settings.calendarType;renderCalendar({animate:false});});
  function switchView(next){
    if(view===next)return;
    const opening=next==="month";
    const speed=motionOff()||typeof cells.animate!=="function"?0:motionScale();
    const card=cells.closest(".calendar-widget");
    card.style.setProperty("--calendar-duration",((opening?680:520)*speed)+"ms");
    view=next;
    renderCalendar();
    if(!speed)return;
    for(const [i,cell] of [...cells.children].entries()){
      const delay=opening?Math.floor(i/7)*86+(i%7)*9:i*16;
      cell.animate([
        {opacity:0,translate:opening?"0 -9px":"0 7px"},
        {opacity:1,translate:"0 0"}
      ],{delay:delay*speed,duration:(opening?450:380)*speed,
         easing:"cubic-bezier(.2,.7,.2,1)",fill:"backwards"});
    }
  }
  $("calWeek").onclick=()=>switchView("week");
  $("calMonth").onclick=()=>switchView("month");
  $("prevMonth").onclick=()=>navigate(-1);$("nextMonth").onclick=()=>navigate(1);
  $("todayBtn").onclick=()=>select(civil());
  cells.addEventListener("keydown",e=>{
    const offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
    if(e.key in offsets){e.preventDefault();select(addDays(selected,offsets[e.key]),true);}
    else if(e.key==="Home"||e.key==="End"){e.preventDefault();select(addDays(monday(selected),e.key==="End"?6:0),true);}
  });
  function openEditor(event){if(event?.fixed){toast(event.title);return}
    $("calNotify").checked=$("sendCal").checked=false;$("eventType").value=event?.kind||'Personal';editingId=event?.id||null;editingDate=event?.date||keyFor(selected);
    const heading=$("calDialogTitle");heading.dataset.i18n=event?"Edit event":"Add event";heading.textContent=tr(heading.dataset.i18n);
    $("calFormDate").textContent=dateFormat(selected,{dateStyle:"full"});$("calTitle").value=event?.title||"";$("calTime").value=event?.time||"";
    $("calDelete").hidden=!event;$("calError").textContent="";$("calDialog").showModal();$("calTitle").focus();
  }
  $("calAdd").onclick=()=>openEditor(null);
  $("calForm").onsubmit=e=>{
    e.preventDefault();$("calError").textContent="";
    const title=$("calTitle").value.trim(),time=$("calTime").value;
    if(!title){$("calError").textContent=tr("Enter an event title.");return;}
    const latest=read();
    if(!editingId&&latest.length>=limit){$("calError").textContent=tr("Event limit reached.");return;}
    const event={id:editingId||crypto.randomUUID(),date:editingDate,title,time,kind:$("eventType").value};
    const next=[...latest.filter(item=>item.id!==event.id),event];
    if(save(next)){$("calDialog").close();renderCalendar();toast("Event saved.");window.calLink(event);}
  };
  $("calDelete").onclick=()=>{
    if(!editingId||!confirm(tr("Delete this event?")))return;
    if(save(read().filter(event=>event.id!==editingId))){$("calDialog").close();renderCalendar();toast("Event deleted.");}
  };
  window.addEventListener("storage",e=>{if(e.key===key||e.key===null){events=read();renderCalendar();}});
  document.addEventListener("mek-language",()=>renderCalendar({animate:false}));
  document.addEventListener("mek-data-restored",()=>{events=read();renderCalendar({animate:false});});
  setInterval(()=>{const today=keyFor(civil());if(today!==lastToday){if(keyFor(selected)===lastToday)selected=civil();lastToday=today;renderCalendar({animate:false});}},30000);
  renderCalendar({animate:false});
})();

