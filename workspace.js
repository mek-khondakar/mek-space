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

let state={settings:{calendarType:'gregory',clockFormat:'12'}};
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
let localeCode="en";
const tr=s=>localeCode==="bn"?(bn[s]||s):s;
const langLocale=()=>localeCode==="bn"?"bn-BD":"en-US";
const numeral=n=>localeCode==="bn"?String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[Number(d)]):String(n);

const motionOff=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,motionScale=()=>1,toast=m=>window.flash?.(m),commitApps=n=>(state=n,true);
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


(()=>{
window.MekLunarRenderer=(()=>{
 const baseURL=null;
 let mapsPromise=null;
 const TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 function texture(url){
  return new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>{try{const c=document.createElement("canvas");c.width=image.naturalWidth;c.height=image.naturalHeight;
    const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);
    resolve({width:c.width,height:c.height,data:ctx.getImageData(0,0,c.width,c.height).data});
   }catch(e){reject(e);}};
   image.onerror=()=>reject(Error("Lunar texture unavailable"));image.src=url;
  });
 }
 function sample(map,u,v,channel){
  const x=((u%1+1)%1)*map.width-.5,y=clamp(v*map.height-.5,0,map.height-1);
  const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
  const x0=(ix+map.width)%map.width,x1=(ix+1+map.width)%map.width,y1=Math.min(iy+1,map.height-1);
  const a=(iy*map.width+x0)*4+channel,b=(iy*map.width+x1)*4+channel,c=(y1*map.width+x0)*4+channel,d=(y1*map.width+x1)*4+channel;
  return (map.data[a]*(1-tx)+map.data[b]*tx)*(1-ty)+(map.data[c]*(1-tx)+map.data[d]*tx)*ty;
 }
 function colorPixel(map,u,v,out,i,shade,light){
  const x=((u%1+1)%1)*map.width-.5,y=clamp(v*map.height-.5,0,map.height-1);
  const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy,rx=1-tx,ry=1-ty;
  const x0=(ix+map.width)%map.width,x1=(ix+1+map.width)%map.width,y1=Math.min(iy+1,map.height-1);
  const a=(iy*map.width+x0)*4,b=(iy*map.width+x1)*4,c=(y1*map.width+x0)*4,d=(y1*map.width+x1)*4;
  const wa=rx*ry,wb=tx*ry,wc=rx*ty,wd=tx*ty,src=map.data;
  for(let j=0;j<3;j++)out[i+j]=clamp((src[a+j]*wa+src[b+j]*wb+src[c+j]*wc+src[d+j]*wd)*shade+(j===2?7*(1-light):0),0,255);
 }
 function globe(canvas,onReady){
  const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,r=Math.min(w,h)*.465;
  const pixels=ctx?.createImageData(w,h),points=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const nx=(x+.5-w/2)/r,ny=(y+.5-h/2)/r,dist=Math.hypot(nx,ny);
   if(dist>1+1/r)continue;
   const z=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
   points.push({i:(y*w+x)*4,nx,ny,z,u:.5+Math.atan2(nx,z)/TAU,v:.5+Math.asin(clamp(ny,-1,1))/Math.PI,alpha:Math.round(255*clamp((1-dist)*r+.5))});
  }
  let color=null,height=null,failed=false;
  const ready=(mapsPromise??=Promise.all([texture("assets/moon-color.jpg"),texture("assets/moon-elevation.jpg").catch(()=>null)])).then(([c,h])=>{
   color=c;height=h;canvas.dataset.surface="nasa-lro";onReady?.();return true;
  }).catch(()=>{failed=true;canvas.dataset.surface="illustration";return false;});
  function draw(phase,rotation=0){
   if(!ctx||!pixels||!color)return false;
   const sx=Math.sin(phase),sz=-Math.cos(phase),shift=rotation/TAU,data=pixels.data;
   for(const p of points){
    const u=p.u+shift,v=p.v,ix=p.i;
    // A subtle elevation-derived directional relief term, strongest near the terminator.
    let incidence=p.nx*sx+p.z*sz;
    if(height&&p.z>.06&&incidence>-.16&&incidence<.68){
     const du=1/height.width,dv=1/height.height;
     const slopeX=(sample(height,u+du,v,0)-sample(height,u-du,v,0))/255;
     const slopeY=(sample(height,u,v+dv,0)-sample(height,u,v-dv,0))/255;
     incidence+=.16*(slopeX*sx-.25*slopeY)*Math.min(1,p.z*3);
    }
    const light=Math.max(0,incidence),shade=.055+.025*p.z+1.17*Math.pow(light,.52);
    // Small neutral/cool Earthshine, with a softer limb and warm neutral regolith.
    const limb=.84+.16*p.z;
    colorPixel(color,u,v,data,ix,shade*limb,light);data[ix+3]=p.alpha;
   }
   ctx.putImageData(pixels,0,0);return true;
  }
  return {ready,draw,get available(){return Boolean(color)},get failed(){return failed}};
 }
 return {globe};
})();

(()=>{
const z=document.querySelector('#zen'),q=id=>z.querySelector('#'+id),tabs=[...z.querySelectorAll('nav button')];
let data={duration:25,target:120,volume:30,sound:0,bell:true,goal:'',log:{}};
try{Object.assign(data,JSON.parse(localStorage.getItem('labfocus')))}catch{}
function save(){try{localStorage.setItem('labfocus',JSON.stringify(data))}catch{}}
const day=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
function summary(){
 let d=new Date(),today=data.log[day(d)]||[0,0],streak=0;
 if(!today[0])d.setDate(d.getDate()-1);
 while(data.log[day(d)]?.[0]){streak++;d.setDate(d.getDate()-1)}
 q('streak').textContent='✦ '+streak+' day streak';
 q('stats').textContent='Today · '+today[0]+' session'+(today[0]===1?'':'s');
 q('target').textContent=today[1]+' / '+data.target+' min';
 q('track').firstElementChild.style.width=Math.min(100,100*today[1]/data.target)+'%';
}
let ac,master,sources=[],pulse;
function init(){try{ac??=new AudioContext();ac.resume()}catch{}}
function stop(){clearInterval(pulse);for(let s of sources)s.stop();sources=[];master?.disconnect();master=null}
function tone(hz,duration,to,out,level){
 const osc=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;
 osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 v.gain.value=.0001;v.gain.exponentialRampToValueAtTime(level,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(v).connect(out);osc.start();osc.stop(t+duration)
}
function sound(){
 stop();let n=data.sound;if(!end||!n||!ac)return;
 master=ac.createGain();master.gain.value=data.volume/100;master.connect(ac.destination);
 function noise(freq,amount,kind){
 let buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 let s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.loop=true;
 f.type=kind;f.frequency.value=freq;g.gain.value=amount;s.connect(f).connect(g).connect(master);s.start();sources.push(s);return {g,f}}
 if(n===1){noise(4400,.22,'highpass');noise(800,.3,'lowpass')}
 if(n===2){let {g}=noise(950,.55,'lowpass'),l=ac.createOscillator(),a=ac.createGain();a.gain.value=.38;l.frequency.value=.14;l.connect(a).connect(g.gain);l.start();sources.push(l)}
 if(n===3){noise(900,.12,'lowpass');pulse=setInterval(()=>{if(Math.random()>.42)tone(1850+Math.random()*1400,.24,3850,master,.083)},540)}
 if(n===4){let bands=[340,580,900].map(f=>noise(f,.29,'bandpass'));pulse=setInterval(()=>{for(let {f,g} of bands){f.frequency.setTargetAtTime(250+Math.random()*760,ac.currentTime,.1);g.gain.setTargetAtTime(.12+.32*Math.random(),ac.currentTime,.09)}if(Math.random()<.08)tone(1820,.18,1710,master,.065)},240)}
}
let mode=0,total,left,end=0,demo=false;
function paint(){
 let growth=1-left/total;q('grove').textContent=growth>.84?'🌳':growth>.4?'🌿':'🌱';q('grove').style.transform='scale('+(.6+growth*.6)+')';let sec=Math.ceil(left/1000),f=left/total;
 q('digits').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 q('digits').style.fontSize=sec>=6000?'26px':'32px';
 q('arc').style.strokeDashoffset=100*(1-f);
 q('planet').style.transform='rotate('+360*(1-f)+'deg)';
 q('water').style.top=(100-68*f)+'%';
 q('run').textContent=end?'Ⅱ Pause':left<total?'▶ Resume':'▶ Start';
 q('caption').textContent=demo?'DEMO':end?['IN FOCUS','SHORT BREAK','LONG BREAK'][mode]:left<total?'PAUSED':['FOCUS TIME','SHORT BREAK','LONG BREAK'][mode]
}
function reset(m,trial=false){
 stop();end=0;demo=trial;mode=m;left=total=trial?10000:[data.duration,5,15][m]*60000;
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));q('finish').hidden=true;paint()
}
function tick(){
 if(!end)return;
 left=Math.max(0,end-Date.now());paint();if(left)return;
 stop();end=0;
 if(data.bell&&ac&&data.volume)tone(790,1.1,790,ac.destination,.18*data.volume/100);
 let today=data.log[day(new Date())]||[0,0];
 if(!mode&&!demo){today[0]++;today[1]+=total/60000;window.sessionLog(data.goal,total/60000);data.log[day(new Date())]=today;save();summary()}
 q('panel').hidden=true;q('finish').hidden=false;q('done').textContent=mode?'Break complete':'Focus complete';
 q('result').textContent=demo?'Demo · no stats recorded':mode?'Ready for another session?':data.duration+' minutes · Nice work!';
 q('next').replaceChildren();
 for(let m of mode?[0]:today[0]&&today[0]%4===0?[2,1]:[1,2]){
 let b=document.createElement('button');b.textContent=m?[0,5,15][m]+' min break':'Focus again';b.onclick=()=>{reset(m);toggle()};q('next').append(b)}
}
function toggle(){
 init();if(end){tick();if(!end)return;end=0;stop()}else{end=Date.now()+left;sound()}paint()
}
tabs.forEach((b,i)=>b.onclick=()=>{if(i!==mode&&(!end||confirm('Reset this timer and switch?')))reset(i)});
q('run').onclick=toggle;q('restart').onclick=()=>reset(mode);q('dismiss').onclick=()=>reset(0);
q('goal').value=data.goal;q('goal').oninput=e=>{data.goal=e.target.value;save()};
q('solo').onclick=()=>q('solo').setAttribute('aria-pressed',String(z.closest('.demo').classList.toggle('isolate')));
q('prefs').onclick=()=>{
 q('hours').value=Math.floor(data.duration/60);q('mins').value=data.duration%60;q('daily').value=data.target;
 q('sound').selectedIndex=data.sound;q('bell').checked=data.bell;q('volume').value=data.volume;
 q('hint').textContent='Changing duration resets focus time.';q('panel').hidden=false
};
q('closePanel').onclick=()=>q('panel').hidden=true;
q('custom').onsubmit=e=>{
 e.preventDefault();let duration=+q('hours').value*60 + +q('mins').value;
 if(!duration){q('hint').textContent='Choose at least one minute.';return}
 let changed=duration!==data.duration;
 Object.assign(data,{duration,target:+q('daily').value,volume:+q('volume').value,bell:q('bell').checked,sound:q('sound').selectedIndex});save();
 if(changed&&!mode)reset(0);else if(end){init();sound()}
 summary();q('panel').hidden=true
};
document.querySelector('#trial').onclick=()=>{if(end&&!confirm('Replace current timer with demo?'))return;q('panel').hidden=true;reset(0,true);toggle();z.scrollIntoView({block:'nearest'})};
window.setFocus=(name,n)=>{if(end&&!confirm("Replace timer?"))return;data.goal=q("goal").value=name;if(n)data.duration=n;reset(0);save();z.scrollIntoView({block:"center"});toggle()};reset(0);summary();setInterval(tick,100);setInterval(summary,60000);
})();

const $=id=>document.getElementById(id),grid=document.querySelector('.widgets'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),pick=(a,v)=>a.map(x=>'<option '+(x==v?'selected':'')+'>'+esc(x)+'</option>').join(''),btn=(t,f,cl='')=>'<button class="'+cl+'" data-act="'+f+'">'+t+'</button>',A={},B={},paint={},cards={},uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let D={tasks:[],log:[],notes:[],trash:[],alarms:[],goals:[],fav:[],cities:['Dhaka','London','New York'],theme:{},hide:[],weather:0,place:['Feni','Shah Ali'],profile:'Galaxy',words:0},to;
try{Object.assign(D,JSON.parse(localStorage.getItem('mekLab14')))}catch{}
const save=()=>{try{localStorage.setItem('mekLab14',JSON.stringify(D))}catch{flash('Storage unavailable · session only')}};
window.flash=t=>{clearTimeout(to);$('msg').textContent=t;to=setTimeout(()=>$('msg').textContent='',3200)};
const close=()=>$('sheet').close(),panel=(title,body)=>{$('title').textContent=title;$('pane').innerHTML=body;if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0};
$('exit').onclick=close;
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(a){let [key,...args]=a.dataset.act.split(':');A[key]?.(...args)}});
const names={weather:'☁ Weather',audio:'◉ Audio Orbit',tasks:'✓ Tasks',focus:'◴ Focus session',notes:'✎ Quick notes',calendar:'▦ Calendar',world:'◎ World clock',daylight:'☀ Daylight',moon:'☾ Moon phase',countdown:'↗ Countdown journey',activity:'▥ Task activity',phrases:'文 Language lab',dice:'⚄ Decision maker',reminders:'◷ Reminders',game:'✦ Drift Relay'};
for(let [id,label] of Object.entries(names)){
 let el=id==='focus'?$('zen'):grid.querySelector('[data-widget="'+id+'"]');
 if(!el){el=document.createElement('article');el.className='box widget glass';el.dataset.widget=id;el.innerHTML='<header><b><i>'+label[0]+'</i>'+label.slice(2)+'</b><div>'+btn('⤢','zoom:'+id)+' '+btn('⚙','settings:'+id)+'</div></header><main></main>';B[id]=el.lastElementChild}
 cards[id]=el;grid.append(el);el.style.setProperty('--tone',D.theme[id]||'#adceff')
}
A.zoom=id=>{cards[id].classList.toggle('zoom')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheet').open)document.querySelector('.zoom')?.classList.remove('zoom')});
const visible=new Set();let page='All';const groups={All:Object.keys(cards),Plan:['tasks','focus','notes','calendar','reminders','activity','countdown'],Sky:['weather','daylight','moon','world'],Play:['game','audio','phrases','dice']};
A.page=k=>{page=k;$('navs').innerHTML=Object.keys(groups).map(x=>btn(x,'page:'+x,x===k?'sel':'')).join('');for(let id in cards)cards[id].hidden=!groups[k].includes(id)||D.hide.includes(id)};
A.page(page);
function layout(){videoState();document.body.classList.toggle('eco',!!D.eco);grid.style.gridTemplateColumns=D.mini?'repeat(auto-fit,minmax(min(260px,100%),1fr))':''}
layout();$('options').onclick=()=>{
 panel('Workspace',btn(D.eco?'✓ Battery saver':'Battery saver','eco')+btn(D.mini?'✓ Mini layout':'Mini layout','mini')+'<small>Choose visible cards · Settings saved locally</small>'+Object.keys(cards).map(id=>'<label>'+names[id]+'<input type="checkbox" data-vis="'+id+'" '+(D.hide.includes(id)?'':'checked')+'></label>').join('')+btn('Reset appearance','resetLook'));
 $('pane').onchange=e=>{let id=e.target.dataset.vis;if(!id)return;D.hide=D.hide.filter(i=>i!==id);if(!e.target.checked)D.hide.push(id);save();A.page(page)}
};
for(let x of ['mini','eco'])A[x]=()=>{D[x]=!D[x];save();layout();$('options').click()};
A.resetLook=()=>{D.hide=[];D.mini=D.eco=false;D.theme={};for(let el of Object.values(cards))el.style.setProperty('--tone','#adceff');save();layout();A.page('All');close()};
A.settings=id=>{panel(names[id],'<label>Accent<input type=color id=tint value="'+(D.theme[id]||'#adceff')+'"></label>'+btn('Reset colour','colour:'+id));$('tint').oninput=e=>{cards[id].style.setProperty('--tone',D.theme[id]=e.target.value);save()}};
A.colour=id=>{cards[id].style.setProperty('--tone',D.theme[id]='#adceff');save();close()};
const repaint=(...ids)=>{save();for(let id of ids)paint[id]?.()};
function log(type,name,value=1){D.log.push({type,name,value,time:Date.now()});repaint('activity')}
window.sessionLog=(title,n)=>log('focus',title||'Focus',n);
let drag;
paint.tasks=()=>{
 let a=D.tasks;
 B.tasks.innerHTML='<form id=addTask class=line><input class=grow id=taskName placeholder="What needs to get done?" required maxlength=100><button class=hot>＋</button></form><small>'+a.filter(t=>t.done).length+' / '+a.length+' done · Drag to reorder</small><div class=list>'+a.map((t,i)=>'<div class=row draggable=true data-index="'+i+'">'+btn(t.done?'✓':'○','check:'+i)+'<span class=grow style="color:'+({High:'#ffaca3',Low:'#85dfce'}[t.priority]||'inherit')+';text-decoration:'+(t.done?'line-through':'none')+'">'+esc(t.name)+'<br><small>'+esc(t.due?.replace('T',' '))+' '+(t.sub?.length?t.sub.filter(x=>x.done).length+'/'+t.sub.length:'')+'</small></span>'+btn('▶','work:'+i)+btn('…','edit:'+i)+'</div>').join('')+'</div>'+btn('Move unfinished to tomorrow','tomorrow');
 $('addTask').onsubmit=e=>{e.preventDefault();if($('taskName').value.trim())A.edit('new')};
 B.tasks.querySelectorAll('[draggable]').forEach(r=>{r.ondragstart=e=>{drag=+r.dataset.index;e.dataTransfer.setData('text/plain',String(drag))};r.ondragover=e=>e.preventDefault();r.ondrop=e=>{e.preventDefault();if(drag==null)return;a.splice(+r.dataset.index,0,a.splice(drag,1)[0]);drag=null;repaint('tasks')};r.ondragend=()=>drag=null})
};
A.edit=i=>{
 let t=D.tasks[i]||{name:$('taskName').value.trim(),sub:[],priority:'Normal'};
 panel('Task details','<input id=tn value="'+esc(t.name)+'"><select id=priority>'+pick(['High','Normal','Low'],t.priority)+'</select><input type=datetime-local id=due value="'+esc(t.due)+'">'+t.sub.map((s,j)=>'<label>'+esc(s.name)+'<input id=sub'+j+' type=checkbox '+(s.done?'checked':'')+'></label>').join('')+'<textarea id=sub placeholder="New subtasks · one per line"></textarea>'+'<label>Also add to calendar<input id=linkTask type=checkbox></label>'+btn('Save task','taskSave','hot')+(i==='new'?'':btn('Delete task','deleteTask:'+i)));
 A.taskSave=()=>{if(!$('tn').value.trim())return;Object.assign(t,{name:$('tn').value.trim(),priority:$('priority').value,due:$('due').value});t.sub.forEach((x,j)=>x.done=$('sub'+j).checked);t.sub.push(...$('sub').value.split('\n').filter(Boolean).map(name=>({name})));if($('linkTask').checked&&t.due){try{let a=JSON.parse(localStorage.getItem('lab-cal')||'[]');a.push({id:crypto.randomUUID(),title:t.name,date:t.due.slice(0,10),time:t.due.slice(11),kind:'Study'});localStorage.setItem('lab-cal',JSON.stringify(a));document.dispatchEvent(new Event('mek-data-restored'))}catch{flash('Calendar storage unavailable')}}if(i==='new')D.tasks.push(t);close();repaint('tasks','activity')}
};
A.deleteTask=i=>{D.tasks.splice(i,1);close();repaint('tasks','activity')};
A.check=i=>{let t=D.tasks[i];if(t.done=!t.done){log('task',t.name);flash('✓ '+t.name)}repaint('tasks','activity');if(t.done&&!D.eco)B.tasks.querySelectorAll('.row')[i].animate([{opacity:.3,transform:'translateX(-7px)'},{opacity:1}],400)};
A.work=i=>{A.page('Plan');cards.focus.hidden=false;setFocus(D.tasks[i].name)};
A.tomorrow=()=>{let d=new Date();d.setDate(d.getDate()+1);D.tasks.filter(t=>!t.done).forEach(t=>t.due=day(d)+'T'+(t.due?.slice(11)||'09:00'));repaint('tasks')};
let span=7;
A.span=n=>{span=+n;paint.activity()};
paint.activity=()=>{
 let a=Array.from({length:span},(_,i)=>{let d=new Date();d.setDate(d.getDate()-span+1+i);return day(d)}),score=d=>D.log.filter(x=>day(new Date(x.time))===d&&x.type==='task').length,vals=a.map(score),tot=vals.reduce((a,b)=>a+b,0),best=Math.max(...vals),focus=D.log.filter(x=>x.type==='focus'&&a.includes(day(new Date(x.time)))).reduce((s,x)=>s+x.value,0),pct=Math.round(100*D.tasks.filter(t=>t.done).length/(D.tasks.length||1)),prior=a.reduce((s,x)=>{let d=new Date(x+'T12:00');d.setDate(d.getDate()-span);return s+score(day(d))},0);
 B.activity.innerHTML='<div class=line>'+[1,7,30,84].map(n=>btn(n+'d','span:'+n,span===n?'hot':'')).join('')+'</div><div class=line><div><strong>'+tot+'</strong> tasks · '+focus+' min<br><small>Previous period · '+prior+'</small></div><div style="background:conic-gradient(var(--tone) '+pct+'%,#ffffff12 0);border-radius:50%;padding:5px"><div style="background:#182239;border-radius:50%;padding:10px">'+pct+'%</div></div></div><div style="display:grid;flex:1;gap:3px;grid-template-columns:repeat('+(span===84?12:span)+',1fr);align-items:end">'+a.map((d,i)=>'<button title="'+d+' · '+vals[i]+'" data-act="report:'+d+'" style="padding:0;border-radius:4px;background:var(--tone);opacity:'+(vals[i]?.95:.2)+';height:'+(span===84?100:Math.max(6,100*vals[i]/(best||1)))+'%"></button>').join('')+'</div><small>'+(best?'Best day · '+a[vals.indexOf(best)]:'Complete a task to start your chart')+'</small>'+btn('Session history','report:all')
};
A.report=d=>panel(d==='all'?'Focus history':d,D.log.filter(x=>d==='all'?x.type==='focus':day(new Date(x.time))===d).reverse().map(x=>'<div>'+esc(x.name)+' · '+(x.type==='focus'?x.value+' min':'✓')+'<br><small>'+new Date(x.time).toLocaleString()+'</small></div>').join('')||'No entries');
let ni=0;
const blank=()=>({text:'',history:[],color:'#263451'});
function clean(s){let t=document.createElement('template');t.innerHTML=s;for(let e of [...t.content.querySelectorAll('*')]){if(!['B','I','U','DIV','P','BR','MARK','STRONG','EM'].includes(e.tagName))e.replaceWith(...e.childNodes);else for(let a of [...e.attributes])e.removeAttribute(a.name)}return t.innerHTML}
paint.notes=()=>{
 if(!D.notes.length)D.notes.push(blank());let n=D.notes[ni]||D.notes[ni=0];
 B.notes.innerHTML='<div class=line>'+btn('‹','flip:-1')+'<small>'+(ni+1)+' / '+D.notes.length+'</small>'+btn('›','flip:1')+btn('＋','newnote')+btn('☰','notelist')+'</div><div class=line>'+btn('<b>B</b>','fmt:bold')+btn('<i>I</i>','fmt:italic')+btn('Mark','fmt:mark')+btn('☐','fmt:box')+btn(n.pin?'★':'☆','pin')+'<input type=color id=paper value="'+n.color+'"></div><div id=editText class=editor contenteditable=true>'+clean(n.text)+'</div><div class=line>'+btn('Copy','copy')+btn('TXT','txt')+btn('PDF','pdf')+btn('Trash','trash')+'</div>';
 let e=$('editText');e.onpaste=evt=>{evt.preventDefault();document.execCommand('insertText',false,evt.clipboardData.getData('text/plain'))};e.ondrop=evt=>evt.preventDefault();e.style.background=n.color;e.onfocus=()=>{if(n.history.at(-1)!==n.text)n.history=[...n.history,n.text].slice(-10)};e.oninput=()=>{n.text=clean(e.innerHTML);save()};$('paper').oninput=x=>{n.color=e.style.backgroundColor=x.target.value;save()};
 B.notes.querySelectorAll('[data-act^="fmt"]').forEach(b=>b.onmousedown=e=>e.preventDefault())
};
A.fmt=k=>{let e=$('editText');e.focus();if(k==='mark')document.execCommand('insertHTML',false,'<mark>'+esc(String(getSelection())||'Highlight')+'</mark>');else if(k==='box')document.execCommand('insertText',false,'☐ ');else document.execCommand(k);e.oninput()};
A.flip=i=>{ni=(ni+Number(i)+D.notes.length)%D.notes.length;paint.notes();if(!D.eco)$('editText').animate([{transform:'perspective(400px) rotateY(48deg)',opacity:.3},{transform:'none',opacity:1}],380)};
A.pin=()=>{let n=D.notes[ni];n.pin=!n.pin;D.notes.sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));ni=D.notes.indexOf(n);repaint('notes')};
A.newnote=()=>{ni=D.notes.push(blank())-1;repaint('notes')};A.trash=()=>{D.trash.push(...D.notes.splice(ni,1));ni=0;repaint('notes')};
A.notelist=()=>{panel('Notebook','<input id=findnote placeholder="Search notes"><div id=found></div>Previous versions'+D.notes[ni].history.map((s,i)=>btn(esc(s.replace(/<[^>]*>/g,'').slice(0,40))||'Blank','restore:'+i)).join('')+'Recycle bin'+D.trash.map((n,i)=>btn('Restore · '+esc(n.text.replace(/<[^>]*>/g,'').slice(0,30)),'recover:'+i)).join(''));$('findnote').oninput=()=>$('found').innerHTML=D.notes.map((n,i)=>n.text.toLowerCase().includes($('findnote').value.toLowerCase())?btn((n.pin?'★ ':'')+esc(n.text.replace(/<[^>]*>/g,'').slice(0,35)||'Untitled'),'goNote:'+i):'').join(' ');$('findnote').oninput()};
A.goNote=i=>{ni=+i;close();repaint('notes')};A.restore=i=>{let n=D.notes[ni];n.history.push(n.text);n.text=n.history[i];A.goNote(ni)};A.recover=i=>A.goNote(D.notes.push(...D.trash.splice(i,1))-1);
A.copy=async()=>{try{await navigator.clipboard.writeText($('editText').innerText);flash('Copied')}catch{flash('Select text and copy manually')}};
function download(text,file){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
A.txt=()=>download($('editText').innerText,'note.txt');A.pdf=()=>{document.body.classList.add('printing');print();document.body.classList.remove('printing')};
let AC;
A.alerts=async()=>{try{AC??=new AudioContext();await AC.resume();flash(await Notification.requestPermission())}catch{flash('In-page reminders only')}};
function alarm(name,when,repeat='Once',tone='Bell'){D.alarms.push({name,when,repeat,tone});repaint('reminders')}
window.calLink=e=>{if($('sendCal').checked){let date=e.date.replaceAll('-',''),start=date+'T'+(e.time||'09:00').replace(':','')+'00';let end=new Date(e.date+'T'+(e.time||'09:00')+':00Z');end.setMinutes(end.getMinutes()+30);window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(e.title)+'&dates='+start+'/'+end.toISOString().slice(0,19).replace(/[-:]/g,''),'_blank','noopener,noreferrer')}if($('calNotify').checked){alarm(e.title,new Date(e.date+'T'+(e.time||'09:00')).getTime());$('calNotify').checked=false}};
A.alarm=()=>{panel('New reminder','<input id=what placeholder="Reminder"><input type=datetime-local id=when><select id=repeat>'+pick(['Once','Daily','Weekly','Monthly','Every hour'])+'</select><select id=tone>'+pick(['Bell','Soft','Silent'])+'</select>'+'<select id=alarmKind>'+pick(['Personal','Prayer','Meeting','Assignment','Birthday'])+'</select>'+btn('Water · hourly','water')+btn('Save','setalarm','hot'))};
A.water=()=>{alarm('Drink water',Date.now()+3600000,'Every hour');close()};
A.setalarm=()=>{let d=Date.parse($('when').value);if(!(d>Date.now())||!$('what').value.trim())return $('what').placeholder='Enter title and future time';alarm($('alarmKind').value+' · '+$('what').value,d,$('repeat').value,$('tone').value);close()};
paint.reminders=()=>B.reminders.innerHTML='<div class=line>'+btn('＋ Add','alarm','hot')+btn('Enable alerts','alerts')+btn('History','reportAlarms')+'</div><div class=list>'+D.alarms.map((a,i)=>'<div class=row><span class=grow>'+esc(a.name)+'<br><small>'+new Date(a.when).toLocaleString()+' · '+a.repeat+'</small>'+(a.rang?'<br>Snooze '+[5,10,15].map(n=>btn(n+'m','snooze:'+i+':'+n)).join(' '):'')+'</span>'+btn('✓','finishAlarm:'+i)+btn('×','drop:'+i)+'</div>').join('')+'</div><small>Keep Studio open for alerts.</small>';
A.reportAlarms=()=>panel('History',D.log.filter(x=>x.type==='alarm').map(x=>esc(x.name)+' · '+new Date(x.time).toLocaleString()).join('<br>')||'No reminders yet');
A.drop=i=>{D.alarms.splice(i,1);repaint('reminders')};A.snooze=(i,n)=>{Object.assign(D.alarms[i],{rang:false,when:Date.now()+n*60000});repaint('reminders')};
A.finishAlarm=i=>{let a=D.alarms[i],d=new Date(a.when);log('alarm',a.name);if(a.repeat==='Once')return A.drop(i);do{if(a.repeat==='Monthly')d.setMonth(d.getMonth()+1);else if(a.repeat==='Every hour')d.setHours(d.getHours()+1);else d.setDate(d.getDate()+(a.repeat==='Daily'?1:7))}while(+d<Date.now());a.when=+d;a.rang=false;repaint('reminders')};
function checkAlarm(){for(let a of D.alarms)if(!a.rang&&a.when<=Date.now()){a.rang=true;flash(a.name);try{if(Notification.permission==='granted')new Notification(a.name)}catch{}if(AC&&a.tone!=='Silent'){let o=AC.createOscillator(),g=AC.createGain();o.frequency.value=a.tone==='Bell'?860:490;g.gain.value=.08;o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.35)}repaint('reminders')}}
let gi=0;
A.goal=()=>panel('Countdown','<input id=gName placeholder="Goal name"><input id=gTime type=datetime-local><select id=vehicle>'+pick(['✈ Travel','🚀 Launch','🚗 Journey','🎓 Graduation','🎂 Birthday','⌛ Deadline','🌱 Growth'])+'</select>'+btn('Start countdown','go','hot'));
A.go=()=>{if(!(Date.parse($('gTime').value)>Date.now()))return $('gName').placeholder='Choose a future date';gi=D.goals.push({name:$('gName').value||$('vehicle').value,start:Date.now(),end:Date.parse($('gTime').value),icon:$('vehicle').value.split(' ')[0]})-1;close();repaint('countdown')};
A.resetGoal=()=>{if(D.goals[gi]&&confirm('Remove this countdown?')){D.goals.splice(gi,1);gi=0;repaint('countdown')}};
A.cycle=n=>{gi=(gi+Number(n)+D.goals.length)%(D.goals.length||1);paint.countdown()};
paint.countdown=()=>{let g=D.goals[gi];B.countdown.innerHTML='<div class=line>'+btn('‹','cycle:-1')+btn('＋ Set goal','goal','hot')+btn('Reset','resetGoal')+btn('›','cycle:1')+'</div><div class=motion-stat><strong id=left>—</strong><span class=motion-chip id=percent>0%</span></div><div class=journey-name>'+esc(g?.name||'Set a date to begin')+'</div><div id=journeyTrack class=journey-track><div class=journey-line><span></span><b id=vehicleIcon>'+esc(g?.icon||'✈')+'</b></div><div class=journey-points>'+'<i></i>'.repeat(9)+'</div></div><div class=motion-ends><small>Start</small><small>'+(g?new Date(g.end).toLocaleDateString():'Goal')+'</small></div><small id=checkpoint>25%　·　50%　·　75%　·　100%</small>' ;count()};
function count(){let g=D.goals[gi];if(!g||!$('left'))return;let n=Math.max(0,Math.ceil((g.end-Date.now())/1000)),p=Math.min(1,(Date.now()-g.start)/(g.end-g.start));$('left').textContent=n?Math.floor(n/86400)+'d '+new Date(n%86400*1000).toISOString().slice(11,19):'🎉 Goal reached';$('journeyTrack').style.setProperty('--journey',p*100+'%');$('percent').textContent=Math.floor(p*100)+'%';$('checkpoint').textContent=[25,50,75,100].map(n=>(p*100>=n?'✓ ':'○ ')+n+'%').join('　');if(!n&&!g.done){if(!D.eco)$('left').animate([{opacity:.2,scale:.6},{scale:1.08},{scale:1}],900);g.done=true;save();flash('🎉 '+g.name)}}
function swipe(el,key){let x;el.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});el.addEventListener('touchend',e=>{let diff=x-e.changedTouches[0].clientX;if(Math.abs(diff)>60)A[key](Math.sign(diff))},{passive:true})}
swipe(B.countdown,'cycle');swipe(B.weather,'location');
const zones={'Dhaka':'Asia/Dhaka','London':'Europe/London','New York':'America/New_York','Tokyo':'Asia/Tokyo','Paris':'Europe/Paris','Dubai':'Asia/Dubai','Sydney':'Australia/Sydney','Toronto':'America/Toronto','Berlin':'Europe/Berlin','Singapore':'Asia/Singapore','Delhi':'Asia/Kolkata','Los Angeles':'America/Los_Angeles'},flags='🇧🇩 🇬🇧 🇺🇸 🇯🇵 🇫🇷 🇦🇪 🇦🇺 🇨🇦 🇩🇪 🇸🇬 🇮🇳 🇺🇸'.split(' ');
let shift=0;const cityTemps={};
A.city=()=>{panel('Meeting planner','<select id=cityPick>'+pick(Object.keys(zones))+'</select>'+btn('Add clock','addcity')+'<label>Meeting time<input id=meet type=datetime-local></label>'+btn('Compare','compare')+btn('Back to now','now'))};
A.addcity=()=>{let x=$('cityPick').value;if(!D.cities.includes(x))D.cities.push(x);close();repaint('world')};
A.compare=()=>{if(!$('meet').value)return;shift=Date.parse($('meet').value);close();paint.world()};A.now=()=>{shift=0;close();paint.world()};
A.removeCity=i=>{D.cities.splice(i,1);repaint('world')};A.clock=()=>{D.analog=!D.analog;repaint('world')};
paint.world=()=>{
 let date=new Date(shift||Date.now()),at=c=>date.toLocaleTimeString('en-GB',{timeZone:zones[c],hour:'2-digit',minute:'2-digit'}),stamp=c=>Date.parse(date.toLocaleString('sv-SE',{timeZone:zones[c]}).replace(' ','T')+'Z');
 B.world.innerHTML='<div class=line><div id=labEarth></div>'+btn(shift?'Live time':'＋ City · Meeting',shift?'now':'city','hot')+btn('◷','clock')+btn('°C','citiesTemp')+'</div><div class=list>'+D.cities.map((c,i)=>{let [h,m]=at(c).split(':').map(Number);return '<div class=row><span class=grow>'+flags[Object.keys(zones).indexOf(c)]+' '+c+'<br><small>'+date.toLocaleDateString('en-GB',{timeZone:zones[c],weekday:'short'})+' · '+((stamp(c)-stamp('Dhaka'))/36e5)+'h vs Dhaka</small></span>'+(cityTemps[c]||'')+(h>=6&&h<18?'☀':'☾')+(D.analog?'<svg width="39" height="39" viewBox="-20 -20 40 40"><circle r="18" fill="#253853" stroke="#87b9ce"/><path d="M0 0V-10" transform="rotate('+(30*h+m/2)+')" stroke="white" stroke-width="3"/><path d="M0 0V-15" transform="rotate('+6*m+')" stroke="cyan"/></svg>':'<b style="font-size:18px">'+at(c)+'</b>')+btn('×','removeCity:'+i)+'</div>'}).join('')+'</div><small>'+(shift?'Meeting preview':'Local times · Sun icons use 06–18h')+'</small>'
};
const studioWeather=(()=>{
 let city={name:'Weather'};

 const view=document.createElement("canvas"),ctx=view.getContext("2d");
 view.width=720;view.height=320;view.setAttribute("aria-hidden","true");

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

 return c=>{document.getElementById("shore").prepend(view);scene=null;landscape(c)}
})();
let live=null,request=0;
A.location=n=>{D.weather=(D.weather+Number(n)+D.place.length)%D.place.length;live=null;request++;repaint('weather','daylight');syncFX();if(pref.fx==='Auto')A.fetch()};
A.places=()=>panel('Saved cities',D.place.map((x,i)=>btn(esc(x),'choose:'+i)).join('')+'<input id=placeName placeholder="City name">'+btn('Add and fetch weather','newplace','hot'));
A.choose=i=>{close();A.location(+i-D.weather);if(pref.fx!=='Auto')A.fetch()};
A.newplace=()=>{let c=$('placeName').value.trim();if(c){D.place.push(c);A.choose(D.place.length-1)}};
const getJSON=async url=>{let r=await fetch(url,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();return r.json()};
A.fetch=async()=>{
 let id=++request;$('fetchWeather').textContent='Loading…';
 try{
 let loc=(await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(D.place[D.weather]))).results[0],q='?latitude='+loc.latitude+'&longitude='+loc.longitude+'&timezone=auto&forecast_days=2';
 let [r,a]=await Promise.all([getJSON('https://api.open-meteo.com/v1/forecast'+q+'&current=temperature_2m,is_day,weather_code,relative_humidity_2m,wind_speed_10m&daily=sunrise,sunset&hourly=temperature_2m,precipitation_probability'),getJSON('https://air-quality-api.open-meteo.com/v1/air-quality'+q+'&current=us_aqi,uv_index').catch(()=>null)]);
 if(request!==id)return;live={...r,loc,air:a?.current};paint.weather();paint.daylight();syncFX()
 }catch{if(id===request){$('fetchWeather').textContent='Retry live';flash('City or network unavailable · check the source label')}}
};
paint.weather=()=>{
 let c=live?.current,night=c?!c.is_day:D.weather%2===0,temp=c?Math.round(c.temperature_2m):night?18:20,w=c?.weather_code??(night?0:45),snow=(w>=71&&w<=77)||w===85||w===86,rain=w>=51&&!snow,start=c?live.hourly.time.findIndex(t=>t>=c.time):0,temps=c?live.hourly.temperature_2m.slice(start,start+24):[],prob=c?Math.max(...live.hourly.precipitation_probability.slice(start,start+6)):0;
 B.weather.innerHTML='<div class=line>'+btn('‹','location:-1')+btn(esc(D.place[D.weather]),'places')+'<button id=fetchWeather data-act="fetch">Live ↻</button>'+btn('›','location:1')+'</div><div class="scene pad"><div id=shore></div><div class=wash></div><strong>'+temp+'°</strong><br>'+(snow?'Snow':rain?'Rain / storm':w>=45?'Fog':w>1?'Cloudy':night?'Clear night':'Clear sky')+'<br><small>'+(c?'Open-Meteo · '+esc(live.loc.country_code):'Sample scene')+'</small>'+(rain||snow?Array.from({length:27},(_,i)=>'<i class=flake style="left:'+i*3.7+'%;animation-delay:-'+i*.27+'s">'+(snow?'•':'╱')+'</i>').join(''):'')+'</div><small>'+(c?'Humidity '+c.relative_humidity_2m+'% · '+c.wind_speed_10m+' km/h · AQI '+(live.air?.us_aqi??'—')+' · UV '+(live.air?.uv_index??'—'):'Live ↻ for forecast, humidity, wind, AQI & UV')+'</small>'+(temps.length?'<div style="display:flex;height:30px;gap:3px;align-items:end">'+temps.map((x,i)=>'<div title="+'+(i+1)+'h · '+x+'°" style="flex:1;background:#83d9ea;border-radius:4px;height:'+(20+78*(x-Math.min(...temps))/(Math.max(...temps)-Math.min(...temps)||1))+'%"></div>').join('')+'</div><small>24h · Rain next 6h up to '+prob+'%</small>':'')+btn('↻ Replay scene','replay');
 studioWeather({weather_code:w,is_day:night?0:1,apparent_temperature:temp,wind_speed_10m:c?.wind_speed_10m||8});
 if(prob>=70)flash('Rain likely · '+prob+'%')
};
A.replay=()=>paint.weather();
let sunPreview=null;
A.sun=()=>{sunPreview=sunPreview===null?6:sunPreview===6?12:sunPreview===12?17:sunPreview===17?22:null;paint.daylight()};
paint.daylight=()=>{
 let mins=s=>+s.slice(11,13)*60+Number(s.slice(14,16)),rise=live?mins(live.daily.sunrise[0]):360,set=live?mins(live.daily.sunset[0]):1080,now=sunPreview!==null?sunPreview*60:live?Math.floor((Date.now()/1000+live.utc_offset_seconds)%86400/60):new Date().getHours()*60+new Date().getMinutes(),p=(now-rise)/(set-rise),night=p<0||p>1,gold=p<.12||p>.86,fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),x=night?230:22+256*p,y=night?38:109-82*Math.sin(p*Math.PI);
 B.daylight.innerHTML='<div class=line><b>'+fmt(now)+' · '+(night?'Night':gold?'Golden light':'Daytime')+'</b>'+btn('Cycle sky','sun')+'</div><div class=scene id=sunLake style="background-image:var(--wall'+(night?1:gold?3:p<.5?2:4)+')"></div><div class=line>↑ '+fmt(rise)+' <small>'+fmt(set-rise)+' daylight</small> ↓ '+fmt(set)+'</div><small>'+(sunPreview!==null?'Illustration':live?esc(live.loc.name):'Local sample · 06–18')+(!night?' · Sunset in '+fmt(set-now):'')+'</small>'
};
B.moon.innerHTML='<div class=line>'+btn('Explore 360°','spin')+btn('Dates','dates')+'</div>'+"<div class=\"lunar-body\"><div class=\"moon-orbit\" id=\"moonOrbit\"><i></i><i></i><i></i><canvas id=\"luna\" width=\"200\" height=\"200\" aria-hidden=\"true\"></canvas><span class=\"moon-haze\" aria-hidden=\"true\"></span></div><div class=\"lunar-info\"><strong id=\"phase\">\u2014</strong><span id=\"moonPercent\">\u2014</span><small class=\"muted\" data-i18n=\"Approximate illumination\">Approximate illumination</small><small class=\"moon-sky-status\" id=\"lunar\">\u2014</small></div></div><div class=\"moon-attribution\"><span id=\"moonViewLabel\" data-i18n=\"Earth-facing view\">Earth-facing view</span><a id=\"moonSource\" href=\"https://science.nasa.gov/svs/cgi-moon-kit/\" target=\"_blank\" rel=\"noopener noreferrer\">NASA \u00b7 LRO</a></div>\n      <div class=\"lunar-track\" aria-hidden=\"true\"><span id=\"moonProgress\"></span></div><div class=\"motion-ends tiny muted\"><span data-i18n=\"New moon\">New moon</span><span data-i18n=\"Full moon\">Full moon</span><span data-i18n=\"New moon\">New moon</span></div>\n    ";
let rot=0,spin=false,moonRenderer,angle=0;
function moon(){let period=29.530588853,age=((Date.now()-Date.UTC(2000,0,6,18,14))/86400000%period+period)%period;angle=age/period*Math.PI*2;$('phase').textContent=['New','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][Math.round(age/period*8)%8];$('moonProgress').style.width=age/period*100+'%';$('moonPercent').textContent=Math.round((1-Math.cos(angle))*50)+'%';let full=(period*1.5-age)%period;$('lunar').textContent='Full in '+full.toFixed(1)+'d · New in '+(period-age).toFixed(1)+'d';A.dates=()=>panel('Lunar calendar',lunarInfo()+Array.from({length:6},(_,i)=>'<div>Full · '+new Date(Date.now()+(full+i*period)*86400000).toLocaleDateString()+'　 New · '+new Date(Date.now()+(period-age+i*period)*86400000).toLocaleDateString()+'</div>').join(''));moonRenderer?.draw(angle,rot)}
moon();A.spin=()=>spin=!spin;
$('luna').onpointerdown=e=>$('luna').setPointerCapture(e.pointerId);$('luna').onpointermove=e=>{if($('luna').hasPointerCapture(e.pointerId)){rot+=e.movementX*.018;moonRenderer?.draw(angle,rot)}};
const words=[['Resilient','ঘুরে দাঁড়াতে সক্ষম','She stayed resilient after the setback.','strong','fragile'],['Curious','কৌতূহলী','Stay curious about the world.','inquisitive','indifferent'],['Diligent','পরিশ্রমী','A diligent student checks each result.','hardworking','lazy'],['Calm','শান্ত','The sea is calm today.','peaceful','restless'],['Precise','নির্ভুল','Use precise measurements.','exact','vague'],['Thrive','সমৃদ্ধ হওয়া','Plants thrive in sunlight.','flourish','decline'],['Expand','প্রসারিত করা','Reading expands your vocabulary.','grow','shrink'],['Brief','সংক্ষিপ্ত','Keep the meeting brief.','short','lengthy'],['Generous','উদার','She is generous with her time.','giving','selfish'],['Ancient','প্রাচীন','The city has ancient walls.','old','modern']];
words.push(...[["Hello", "হ্যালো"], ["Welcome", "স্বাগতম"], ["Please", "অনুগ্রহ করে"], ["Thanks", "ধন্যবাদ"], ["Sorry", "দুঃখিত"], ["Goodbye", "বিদায়"], ["Yes", "হ্যাঁ"], ["No", "না"], ["Maybe", "হয়তো"], ["Sure", "অবশ্যই"], ["Really", "সত্যিই"], ["Okay", "ঠিক আছে"], ["Who", "কে"], ["What", "কী"], ["When", "কখন"], ["Where", "কোথায়"], ["Why", "কেন"], ["How", "কীভাবে"], ["Which", "কোনটি"], ["Whose", "কার"], ["Today", "আজ"], ["Tomorrow", "আগামীকাল"], ["Yesterday", "গতকাল"], ["Morning", "সকাল"], ["Afternoon", "বিকেল"], ["Evening", "সন্ধ্যা"], ["Night", "রাত"], ["Noon", "দুপুর"], ["Midnight", "মধ্যরাত"], ["Now", "এখন"], ["Later", "পরে"], ["Soon", "শীঘ্রই"], ["Already", "ইতিমধ্যে"], ["Again", "আবার"], ["Always", "সবসময়"], ["Often", "প্রায়ই"], ["Sometimes", "মাঝেমধ্যে"], ["Never", "কখনোই না"], ["Usually", "সাধারণত"], ["Early", "তাড়াতাড়ি"], ["Late", "দেরি"], ["Before", "আগে"], ["After", "পরে"], ["First", "প্রথম"], ["Last", "শেষ"], ["Next", "পরবর্তী"], ["Here", "এখানে"], ["There", "সেখানে"], ["Inside", "ভিতরে"], ["Outside", "বাইরে"], ["Near", "কাছে"], ["Far", "দূরে"], ["Left", "বাম"], ["Right", "ডান"], ["Straight", "সোজা"], ["Above", "উপরে"], ["Below", "নিচে"], ["Between", "মাঝখানে"], ["Behind", "পেছনে"], ["Together", "একসঙ্গে"], ["Alone", "একা"], ["Home", "বাড়ি"], ["Room", "ঘর"], ["Door", "দরজা"], ["Window", "জানালা"], ["Kitchen", "রান্নাঘর"], ["Bathroom", "গোসলখানা"], ["Bed", "বিছানা"], ["Chair", "চেয়ার"], ["Table", "টেবিল"], ["Key", "চাবি"], ["Bag", "ব্যাগ"], ["Phone", "ফোন"], ["Charger", "চার্জার"], ["Money", "টাকা"], ["Price", "দাম"], ["Bill", "বিল"], ["Change", "খুচরা টাকা"], ["Shop", "দোকান"], ["Market", "বাজার"], ["Street", "রাস্তা"], ["Bus", "বাস"], ["Train", "ট্রেন"], ["Ticket", "টিকিট"], ["Station", "স্টেশন"], ["Office", "অফিস"], ["School", "স্কুল"], ["College", "কলেজ"], ["Hospital", "হাসপাতাল"], ["Doctor", "ডাক্তার"], ["Family", "পরিবার"], ["Friend", "বন্ধু"], ["Mother", "মা"], ["Father", "বাবা"], ["Brother", "ভাই"], ["Sister", "বোন"], ["Child", "শিশু"], ["Neighbor", "প্রতিবেশী"], ["Teacher", "শিক্ষক"], ["Student", "শিক্ষার্থী"], ["Water", "পানি"], ["Tea", "চা"], ["Coffee", "কফি"], ["Milk", "দুধ"], ["Rice", "ভাত"], ["Bread", "রুটি"], ["Egg", "ডিম"], ["Fish", "মাছ"], ["Meat", "মাংস"], ["Fruit", "ফল"], ["Vegetable", "সবজি"], ["Sugar", "চিনি"], ["Salt", "লবণ"], ["Breakfast", "সকালের নাশতা"], ["Lunch", "দুপুরের খাবার"], ["Dinner", "রাতের খাবার"], ["Hungry", "ক্ষুধার্ত"], ["Thirsty", "তৃষ্ণার্ত"], ["Delicious", "সুস্বাদু"], ["Enough", "যথেষ্ট"], ["Come", "আসা"], ["Go", "যাওয়া"], ["Stay", "থাকা"], ["Wait", "অপেক্ষা করা"], ["Stop", "থামা"], ["Start", "শুরু করা"], ["Finish", "শেষ করা"], ["Eat", "খাওয়া"], ["Drink", "পান করা"], ["Sleep", "ঘুমানো"], ["Wake", "জাগা"], ["Walk", "হাঁটা"], ["Run", "দৌড়ানো"], ["Sit", "বসা"], ["Stand", "দাঁড়ানো"], ["Speak", "কথা বলা"], ["Talk", "আলাপ করা"], ["Tell", "বলা"], ["Ask", "জিজ্ঞাসা করা"], ["Answer", "উত্তর দেওয়া"], ["Listen", "মন দিয়ে শোনা"], ["Hear", "শুনতে পাওয়া"], ["Look", "তাকানো"], ["See", "দেখা"], ["Watch", "লক্ষ্য করা"], ["Read", "পড়া"], ["Write", "লেখা"], ["Learn", "শেখা"], ["Teach", "শেখানো"], ["Understand", "বোঝা"], ["Know", "জানা"], ["Think", "ভাবা"], ["Believe", "বিশ্বাস করা"], ["Remember", "মনে রাখা"], ["Forget", "ভুলে যাওয়া"], ["Need", "প্রয়োজন হওয়া"], ["Want", "চাওয়া"], ["Like", "পছন্দ করা"], ["Love", "ভালোবাসা"], ["Feel", "অনুভব করা"], ["Help", "সাহায্য করা"], ["Try", "চেষ্টা করা"], ["Find", "খুঁজে পাওয়া"], ["Lose", "হারানো"], ["Keep", "রাখা"], ["Give", "দেওয়া"], ["Take", "নেওয়া"], ["Bring", "নিয়ে আসা"], ["Send", "পাঠানো"], ["Receive", "গ্রহণ করা"], ["Buy", "কেনা"], ["Sell", "বিক্রি করা"], ["Pay", "মূল্য পরিশোধ করা"], ["Save", "সঞ্চয় করা"], ["Spend", "খরচ করা"], ["Open", "খোলা"], ["Close", "বন্ধ করা"], ["Call", "ফোন করা"], ["Meet", "দেখা করা"], ["Visit", "বেড়াতে যাওয়া"], ["Leave", "চলে যাওয়া"], ["Arrive", "পৌঁছানো"], ["Return", "ফিরে আসা"], ["Choose", "বেছে নেওয়া"], ["Wash", "ধোয়া"], ["Clean", "পরিষ্কার করা"], ["Cook", "রান্না করা"], ["Drive", "গাড়ি চালানো"], ["Carry", "বহন করা"], ["Show", "দেখানো"], ["Explain", "ব্যাখ্যা করা"], ["Repeat", "পুনরাবৃত্তি করা"], ["Agree", "একমত হওয়া"], ["Decide", "সিদ্ধান্ত নেওয়া"], ["Share", "ভাগ করে নেওয়া"], ["Work", "কাজ করা"], ["Study", "পড়াশোনা করা"], ["Play", "খেলা"], ["Rest", "বিশ্রাম নেওয়া"], ["Enjoy", "উপভোগ করা"], ["Good", "ভালো"], ["Bad", "খারাপ"], ["Happy", "খুশি"], ["Sad", "মন খারাপ"], ["Angry", "রাগান্বিত"], ["Tired", "ক্লান্ত"], ["Busy", "ব্যস্ত"], ["Free", "অবসর"], ["Ready", "প্রস্তুত"], ["Easy", "সহজ"], ["Difficult", "কঠিন"], ["Important", "গুরুত্বপূর্ণ"], ["Possible", "সম্ভব"], ["Necessary", "প্রয়োজনীয়"], ["Hot", "গরম"], ["Cold", "ঠান্ডা"], ["Warm", "উষ্ণ"], ["Cool", "শীতল"], ["Big", "বড়"], ["Small", "ছোট"], ["Long", "লম্বা"], ["Short", "ছোট দৈর্ঘ্যের"], ["New", "নতুন"], ["Old", "পুরোনো"], ["Beautiful", "সুন্দর"], ["Fast", "দ্রুত"], ["Slow", "ধীর"], ["Cheap", "সস্তা"], ["Expensive", "দামি"], ["Safe", "নিরাপদ"], ["Careful", "সতর্ক"], ["Sick", "অসুস্থ"], ["Better", "আরও ভালো"], ["Best", "সেরা"], ["True", "সত্য"], ["False", "মিথ্যা"], ["Same", "একই"], ["Different", "ভিন্ন"], ["Correct", "সঠিক"], ["Wrong", "ভুল"], ["Because", "কারণ"], ["Although", "যদিও"], ["But", "কিন্তু"], ["Also", "এছাড়াও"], ["Still", "এখনও"], ["Almost", "প্রায়"], ["Exactly", "ঠিক তাই"], ["Actually", "আসলে"], ["Probably", "সম্ভবত"], ["Finally", "অবশেষে"]]);let wi=Math.floor(Date.now()/86400000)%words.length,flip=false;
paint.phrases=()=>{let [w,b,x,s,a]=words[wi];B.phrases.innerHTML='<div class=line>'+btn('★ '+D.fav.length,'favorites')+btn(D.pauseWord?'▶':'Ⅱ','autoWord')+'<small>'+D.words+' learned · '+(D.streak||0)+' day streak</small>'+btn(D.fav.includes(wi)?'★':'☆','favorite')+'</div><button id=flashcard class=fill data-act="flipWord"><strong>'+esc(w)+'</strong><br><br><span id=meaning>'+esc(b)+'</span><br>'+(x?(flip?s+' ↔ '+a:x):((wi+1)+' / '+words.length))+'<br><br><small>'+(x?'Tap to flip':'Tap for next word')+'</small></button><div class=line>'+btn('Listen','listen')+btn('Quiz','quiz','hot')+btn('Next →','word')+'</div>'};
A.flipWord=()=>{if(!words[wi][2])return A.word();flip=!flip;paint.phrases();if(!D.eco)$('flashcard').animate([{transform:'rotateY(80deg)'},{transform:'none'}],300)};
A.word=i=>{wi=i===undefined?(wi+1)%words.length:+i;flip=false;close();paint.phrases()};A.listen=()=>{try{let u=new SpeechSynthesisUtterance(words[wi][0]);u.lang='en-US';speechSynthesis.speak(u)}catch{flash('Voice unavailable')}};
A.favorite=()=>{D.fav=D.fav.includes(wi)?D.fav.filter(n=>n!==wi):[...D.fav,wi];repaint('phrases')};
A.favorites=()=>panel('Favourite words',D.fav.map(i=>btn(words[i][0],'word:'+i)).join('')||'Star a word first');
A.quiz=()=>panel(words[wi][0],[wi,(wi+1)%words.length,(wi+4)%words.length].sort(()=>Math.random()-.5).map(i=>btn(words[i][1],'answer:'+i)).join(''));
A.answer=i=>{close();if(+i===wi){let yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);if(D.last!==day())D.streak=D.last===day(yesterday)?D.streak+1:1;D.last=day();D.learned=[...new Set([...(D.learned||[]),wi])];D.words=D.learned.length;flash('✓ Correct');A.word();save()}else flash('Try again');paint.phrases()};
const modes=['Dice','Coin','Wheel','Number','Name picker','Yes / No'];let choice=0;
paint.dice=()=>{B.dice.innerHTML='<select id=selectMode>'+pick(modes,modes[choice])+'</select><div class="fill center" style="display:grid;overflow:hidden"><strong id=outcome style="overflow-wrap:anywhere;font-size:24px;max-width:215px"></strong></div>'+(choice===2||choice===4?'<input id=items placeholder="Options separated by commas" value="'+esc(D.items||'Study, Read, Walk, Rest')+'">':choice===3?'<div class=line><input id=lo type=number value=1 class=grow><input id=hi type=number value=100 class=grow></div>':'')+btn('Go ↻','roll','hot');$('selectMode').onchange=e=>{choice=e.target.selectedIndex;paint.dice()};$('outcome').textContent=['⚄','◉','◒','1–100','?','Yes / No'][choice];if(choice===0)$('outcome').innerHTML=die(5);if(choice<3)$('outcome').style.fontSize='75px'};
A.roll=()=>{let o=$('outcome'),r=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,values=$('items')?.value.split(',').map(v=>v.trim()).filter(Boolean)||[],lo=Number($('lo')?.value),hi=Number($('hi')?.value);
if($('items')){if(!values.length)return;D.items=$('items').value;save()}
if(choice===3&&(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo>hi))return flash('Check number range');
let result=['⚀⚁⚂⚃⚄⚅'[Math.floor(r*6)],r<.5?'Heads':'Tails',values[Math.floor(r*values.length)],Math.floor(r*(hi-lo+1))+lo,values[Math.floor(r*values.length)],r<.5?'Yes':'No'][choice];
o.textContent=result;if(choice===0)o.innerHTML=die(1+Math.floor(r*6));o.style.fontSize=choice===0?'90px':'24px';o.style.cssText+=';display:grid;place-items:center;text-align:center;'+(choice===2?'width:140px;height:140px;border-radius:50%;background:repeating-conic-gradient(#523b91 0deg 45deg,#18647c 45deg 90deg);font-size:16px;':'');
if(!D.eco)o.animate([{transform:choice===2?'rotate(-1080deg)':'perspective(300px) rotateX(720deg) rotateY(360deg)'},{transform:'none'}],{duration:950,easing:'ease-out'})};
let audioCtx,mic,analyser,bins,level=0,sim=false;
B.audio.innerHTML='<div class=line><div id=visualWrap><select id=visual>'+pick(['Galaxy','Liquid','Neon','Particles','Heartbeat','Classic'],D.profile)+'</select></div><input type=color id=hue value="'+(D.hue||'#a29cff')+'"><small id=source>Idle</small></div><canvas width=560 height=300 id=wave style="width:100%;height:154px"></canvas><div class=line><small>Sensitivity</small><input type=range min=1 max=6 id=sens value=3></div><div class=line>'+btn('Microphone','mic','hot')+btn('Demo','simulate')+btn('Stop','stop')+'</div><small>Live mic · No recording · Demo uses simulated levels</small>';
$('visual').onchange=e=>{D.profile=e.target.value;save()};$('hue').onchange=e=>{D.hue=e.target.value;save()};
A.stop=()=>{mic?.getTracks().forEach(t=>t.stop());audioCtx?.close();audioCtx=mic=analyser=null;sim=false;$('source').textContent='Idle'};
A.simulate=()=>{A.stop();sim=true;$('source').textContent='Demo'};
let micToken=0;const stopMic=A.stop;A.stop=()=>{micToken++;stopMic()};A.mic=async()=>{A.stop();let token=micToken;try{audioCtx=new AudioContext();await audioCtx.resume();let stream=await navigator.mediaDevices.getUserMedia({audio:true});if(token!==micToken){stream.getTracks().forEach(t=>t.stop());return}mic=stream;analyser=audioCtx.createAnalyser();analyser.fftSize=256;bins=new Uint8Array(128);audioCtx.createMediaStreamSource(mic).connect(analyser);$('source').textContent='Mic on'}catch{A.stop();flash('Mic unavailable · try Demo')}};
window.addEventListener('pagehide',A.stop);
let ctx=$('wave').getContext('2d');
function wave(t){ctx.drawn=true;
 if(analyser)analyser.getByteFrequencyData(bins);
 level+=(Math.min(1,(analyser?bins.reduce((a,b)=>a+b,0)/18000:sim?.4+.24*Math.sin(t*5):0)*$('sens').value/3)-level)*.22;
 ctx.clearRect(0,0,560,300);ctx.save();ctx.translate(280,150);ctx.strokeStyle=ctx.fillStyle=$('hue').value;ctx.lineWidth=4;
 let k=$('visual').selectedIndex;
 if(k===5){const pen=ctx,mic=!!analyser,still=D.eco,energy=level||.06;ctx.scale(2,2);let core=ctx.createRadialGradient(-8,-9,1,0,0,33);core.addColorStop(0,'white');core.addColorStop(.6,'#aabaff');core.addColorStop(1,'#6a67ff00');ctx.fillStyle=core;ctx.fillRect(-35,-35,70,70);
  const ink=pen.createLinearGradient(-49,-35,46,42);
  ink.addColorStop(0,"#36d8fb");ink.addColorStop(.5,"#a996ff");ink.addColorStop(1,"#ff8bb8");
  pen.strokeStyle=ink;pen.lineWidth=1;
  for(let j=0;j<10;j++){
   pen.beginPath();pen.globalAlpha=.22+.054*j;
   for(let k=0;k<=144;k++){
    const a=k*Math.PI/72,b=mic&&!still?Number(bins[Math.floor(k/4)%36]/255):0;
    const r=35+j*1.25+(3+energy*6)*Math.sin(a*3+t*1.3+j*.22)+Math.cos(5*a-t*1.7+j*.19)*(2+energy*3)+b*8;
    pen.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }
   pen.closePath();pen.stroke();
  }
  pen.globalAlpha=1;
 }
 else if(k===0||k===3){let r=55+level*29,g=ctx.createRadialGradient(-15,-15,3,0,0,r);g.addColorStop(0,'white');g.addColorStop(.42,$('hue').value);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.fillStyle=$('hue').value;
 for(let i=0;i<84;i++){let a=i*Math.PI/42+t*.12,d=r+10+level*15*Math.sin(i*4+t),h=5+level*34*(analyser?bins[i]/180:.6+.4*Math.cos(i+t*6));ctx.save();ctx.rotate(a);ctx.globalAlpha=.65+.35*Math.sin(i+t);ctx.fillRect(d,0,k?3:h,3);ctx.restore()}}
 else{ctx.beginPath();for(let i=0;i<=100;i++){let x=i*5-250,y=(10+level*95)*(k===4?Math.exp(-x*x/1900)*Math.sin(x*.14+t*4):Math.sin(i*.2+t*3)*Math.cos(i*.13-t));if(k===2)ctx.fillRect(x,-Math.abs(y),3,2*Math.abs(y)+4);else ctx.lineTo(x,y)}ctx.stroke()}ctx.restore()
}
let last=0,mp=0;
const observer=new IntersectionObserver(entries=>{for(let e of entries){let id=e.target.dataset.widget;e.target.classList.toggle('off',!e.isIntersecting);if(e.isIntersecting)visible.add(id);else visible.delete(id);if(id==='weather')videoState();if(id==='moon'&&e.isIntersecting&&!moonRenderer)moonRenderer=MekLunarRenderer.globe($('luna'),moon)}});Object.values(cards).forEach(el=>observer.observe(el));
function videoState(){document.documentElement.dataset.battery=String(!!D.eco)}
function frame(t){playFrame(t);atmosphere(t);if(!document.hidden&&t-last>(D.eco?180:42)){last=t;if(visible.has('audio')&&(sim||analyser||!D.eco||level>.001||!ctx.drawn))wave(t/1000);if(spin&&visible.has('moon')&&t-mp>(D.eco?300:100)){mp=t;rot+=.025;moonRenderer?.draw(angle,rot)}}requestAnimationFrame(frame)}
function die(n){return '<span id=die>'+Array.from({length:9},(_,i)=>'<i style="opacity:'+Number(['','4','08','048','0268','02468','023568'][n].includes(i))+'"></i>').join('')+'</span>'}
A.autoWord=()=>{D.pauseWord=!D.pauseWord;repaint('phrases')};
setInterval(()=>{if(document.hidden||!visible.has('phrases')||D.pauseWord||$('sheet').open||B.phrases.matches(':hover'))return;wi=(wi+1)%words.length;flip=false;paint.phrases()},10000);

for(let id of Object.keys(paint))try{paint[id]()}catch(e){console.error(id,e);B[id].textContent='Unable to load '+id}
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('sleep',document.hidden);videoState()});
setInterval(()=>{checkAlarm();if(visible.has('countdown'))count()},1000);
setInterval(()=>{if(!document.hidden){paint.world();paint.daylight();moon()}},60000);requestAnimationFrame(frame);
A.profiles=()=>{let stats={};try{stats=JSON.parse(localStorage.getItem('labfocus')||'{}')}catch{}let n=Object.values(stats.log||{}).reduce((s,x)=>s+x[0],0);panel('Focus presets',btn('Study · 25 min','preset:Study:25')+btn('Coding · 50 min','preset:Coding:50')+btn('Reading · 15 min','preset:Reading:15')+'<b>✦ '+n+' sessions · '+(n>=20?'Master':n>=5?'Explorer':n?'First steps':'Start a session')+'</b>'+btn('History','report:all'))};
A.preset=(name,n)=>{close();setFocus(name,+n)};
A.citiesTemp=async()=>{flash('Open-Meteo · Checking temperatures');for(let c of D.cities.slice()){try{let {latitude,longitude}=(await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(c))).results[0];cityTemps[c]=Math.round((await getJSON('https://api.open-meteo.com/v1/forecast?current=temperature_2m&latitude='+latitude+'&longitude='+longitude)).current.temperature_2m)+'°'}catch{cityTemps[c]='—'}paint.world()}};
// Low-precision geocentric lunar orbit. Rise/set are sampled at the selected
// location over the next 24 hours, not intended for navigation.
function lunarInfo(){
 const rad=Math.PI/180,lat=(live?.loc.latitude??23.81)*rad,lon=live?.loc.longitude??90.41;
 function pos(t){
 const d=t/864e5-10957.5,L=(218.316+13.176396*d)*rad,M=(134.963+13.064993*d)*rad,F=(93.272+13.22935*d)*rad,l=L+6.289*rad*Math.sin(M),b=5.128*rad*Math.sin(F),eps=23.439*rad;
 let ra=Math.atan2(Math.sin(l)*Math.cos(eps)-Math.tan(b)*Math.sin(eps),Math.cos(l)),dec=Math.asin(Math.sin(b)*Math.cos(eps)+Math.cos(b)*Math.sin(eps)*Math.sin(l)),H=(280.46+360.985647*d+lon)*rad-ra;
 return [Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H)-.002,Math.round(385001-20905*Math.cos(M))]
 }
 let t=Date.now(),[y,km]=pos(t),list=[];
 for(let i=1;i<=144;i++){let u=t+i*600000,x=pos(u)[0];if(y*x<0)list.push((y<0?'Moonrise':'Moonset')+' · '+new Date(u-600000*x/(x-y)).toLocaleString('en-GB',{timeZone:live?.timezone||'Asia/Dhaka',weekday:'short',hour:'2-digit',minute:'2-digit'}));y=x}
 return '<b>'+esc(live?.loc.name||'Dhaka')+' · ~'+km.toLocaleString()+' km</b><small>Approximate · next 24 hours</small>'+list.join('<br>')
}
const extra=document.createElement('div');extra.id='labMenu';extra.textContent='MEK Space · Studio has separate local data. Return to Classic for your existing dashboard and software updates.';grid.after(extra);

const faces=["system-ui", "DM Sans", "Caveat", "Lora", "DM Mono", "Jost", "Nunito", "Playfair Display", "Space Grotesk", "Oswald", "Fraunces", "Raleway", "Poppins"];
B.game.innerHTML='<div class=line><b id=points>0 • 3 lives</b><small id=best></small>'+btn('Ⅱ','pause')+'</div><button id=pilot aria-label="Play Drift Relay. Tap to switch lanes"><canvas id=skyway width=660 height=390></canvas></button><small>Tap / Space · Switch lanes. Catch cyan stars, dodge coral mines. Five in a row restores one shield.</small>';
const gc=$('skyway').getContext('2d'),G={mode:'ready'},stars=Array.from({length:75},()=>[Math.random()*660,Math.random()*390,Math.random()*2+.2]);
function newGame(){Object.assign(G,{mode:'play',score:0,hp:3,combo:0,time:0,y:130,lane:0,items:[],sparks:[],next:.35,flash:0});hud()}
function hud(){$('points').textContent=(G.score||0)+' pts  ·  '+ '♥'.repeat(G.hp??3)+'  ×'+(G.combo||0);$('best').textContent='Best '+(D.record||0)}
function hit(){if(G.mode==='pause')G.mode='play';else if(G.mode!=='play')newGame();else G.lane=1-G.lane}
$('pilot').onclick=hit;
A.pause=()=>{if(G.mode==='play')G.mode='pause';else hit();drawGame()};
function step(dt){
 if(G.mode!=='play')return;
 G.time+=dt;G.flash=Math.max(0,G.flash-dt);
 const speed=Math.min(510,230+G.time*5);
 G.y+=(130+130*G.lane-G.y)*(1-Math.exp(-19*dt));
 if(G.time>=G.next){let lane=Math.random()<.5?0:1;G.items.push({x:700,lane,star:true});if(Math.random()<.65||G.time>18)G.items.push({x:700,lane:1-lane,star:false});G.next+=Math.max(.62,1.28-G.time*.013)}
 for(let obj of G.items){
 obj.x-=speed*dt;if(obj.used||obj.x>111)continue;
 if(Math.hypot(obj.x-89,130+130*obj.lane-G.y)<36){
 obj.used=true;
 if(obj.star){G.combo++;G.score+=10+Math.min(10,G.combo);if(G.combo%5===0)G.hp=Math.min(3,G.hp+1)}
 else{G.hp--;G.combo=0;G.flash=.25}
 for(let i=0;i<16;i++)G.sparks.push({x:92,y:G.y,dx:Math.random()*380-190,dy:Math.random()*380-190,l:.48,color:obj.star?'#84fff1':'#ff718a'});
 if(G.hp<=0){G.mode='over';D.record=Math.max(D.record||0,G.score);save();hud();break}hud()
 }else if(obj.x<53){obj.used=true;if(obj.star){G.combo=0;hud()}}
 }
 G.items=G.items.filter(o=>!o.used);G.sparks=G.sparks.filter(o=>(o.l-=dt)>0)
 for(let o of G.sparks){o.x+=o.dx*dt;o.y+=o.dy*dt}
}
function drawGame(){
 let c=gc,t=G.time||0,y=G.y||130;
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 let g=c.createLinearGradient(0,0,570,390);g.addColorStop(0,'#070f29');g.addColorStop(.6,'#25204f');g.addColorStop(1,'#12506a');c.fillStyle=g;c.fillRect(0,0,660,390);
 for(let [x,a,r] of stars)dot((x+660-(r*23*t)%660)%660,a,r,'#c3ecffb0');
 c.save();c.translate(493,83);c.rotate(-.3);let p=c.createLinearGradient(0,-55,0,60);p.addColorStop(0,'#e9c3ff');p.addColorStop(.6,'#8967df');p.addColorStop(1,'#382e72');dot(0,0,55,p);c.beginPath();c.strokeStyle='#dac1ff99';c.lineWidth=6;c.ellipse(0,0,95,13,0,0,Math.PI*2);c.stroke();c.restore();
 for(let a of [130,260]){c.fillStyle='#8ce9ff0c';c.fillRect(0,a-32,660,64);c.fillStyle='#a1c5ff66';for(let x=-(t*100%48);x<660;x+=48)c.fillRect(x,a,22,2)}
 for(let o of G.items||[]){c.save();c.translate(o.x,130+130*o.lane);c.rotate(t*2);c.fillStyle=c.shadowColor=o.star?'#57ffde':'#ff547e';c.shadowBlur=18;c.beginPath();let n=o.star?8:18;for(let i=0;i<n;i++){let a=i*2*Math.PI/n,r=i%2?10:23;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();dot(0,0,6,o.star?'white':'#6e153d');c.restore()}
 c.save();c.translate(89,y);c.rotate(((G.lane||0)*130+130-y)*.004);c.fillStyle='#71eaff';c.beginPath();c.moveTo(-20,-7);c.lineTo(-68-12*Math.sin(t*38),0);c.lineTo(-20,7);c.fill();c.fillStyle='#efffff';c.beginPath();c.moveTo(31,0);c.lineTo(-28,-21);c.lineTo(-18,0);c.lineTo(-28,21);c.fill();dot(2,0,7,'#5164af');c.restore();
 for(let o of G.sparks||[])dot(o.x,o.y,o.l*9,o.color);
 if(G.flash>0){c.fillStyle='rgba(255,55,100,'+G.flash+')';c.fillRect(0,0,660,390)}
 if(G.mode!=='play'){c.fillStyle='#080e2280';c.fillRect(0,0,660,390);c.textAlign='center';c.fillStyle='white';c.font='bold 46px system-ui';c.fillText(G.mode==='ready'?'Drift Relay':G.mode==='pause'?'Paused':'Score · '+G.score,330,193);c.fillStyle='#9df7ee';c.font='23px system-ui';c.fillText(G.mode==='pause'?'Tap to resume':G.mode==='ready'?'Tap to launch':'Tap to retry',330,236)}
}
let prevGame=0;
function playFrame(t){if(G.mode==='play'){if(!visible.has('game')||document.hidden||$('sheet').open||$('calDialog').open)G.mode='pause';else step(Math.min(.04,(t-prevGame)/1000));drawGame()}prevGame=t}
hud();drawGame();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play')A.pause()});

const apps=[{"category": "ai", "name": "ChatGPT", "url": "https://chatgpt.com/", "id": "id0", "src": "logos/default-0.png", "surface": "paper", "bgBase": ""}, {"category": "ai", "name": "Claude", "url": "https://claude.ai/", "id": "id1", "src": "data:image/png;base64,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", "surface": "clay", "bgBase": ""}, {"category": "ai", "name": "Gemini", "url": "https://gemini.google.com/", "id": "id2", "src": "logos/default-2.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "Perplexity", "url": "https://www.perplexity.ai/", "id": "id3", "src": "logos/default-3.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "Copilot", "url": "https://copilot.microsoft.com/", "id": "id4", "src": "logos/default-4.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "DeepSeek", "url": "https://chat.deepseek.com/", "id": "id5", "src": "logos/default-5.png", "surface": "paper", "bgBase": ""}, {"category": "ai", "name": "Grok", "url": "https://grok.com/", "id": "id6", "src": "logos/default-6.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "NotebookLM", "url": "https://notebooklm.google.com/", "id": "id7", "src": "logos/default-7.png", "surface": "paper", "bgBase": ""}, {"category": "daily", "name": "Gmail", "url": "https://mail.google.com/", "id": "id8", "src": "logos/default-8.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Drive", "url": "https://drive.google.com/", "id": "id9", "src": "logos/default-9.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Calendar", "url": "https://calendar.google.com/", "id": "id10", "src": "logos/default-10.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Maps", "url": "https://maps.google.com/", "id": "id11", "src": "logos/default-11.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "WhatsApp", "url": "https://web.whatsapp.com/", "id": "id12", "src": "logos/default-12.png", "surface": "paper", "bgBase": ""}, {"category": "daily", "name": "Google Translate", "url": "https://translate.google.com/", "id": "id13", "src": "logos/default-13.png", "surface": "", "bgBase": ""}, {"category": "dev", "name": "GitHub", "url": "https://github.com/", "id": "id14", "src": "logos/default-14.png", "surface": "paper", "bgBase": ""}, {"category": "dev", "name": "Stack Overflow", "url": "https://stackoverflow.com/", "id": "id15", "src": "logos/default-15.png", "surface": "solid", "bgBase": "#ff5e00"}, {"category": "dev", "name": "MDN Web Docs", "url": "https://developer.mozilla.org/", "id": "id16", "src": "logos/default-16.png", "surface": "solid", "bgBase": "#15141a"}, {"category": "dev", "name": "CodePen", "url": "https://codepen.io/", "id": "id17", "src": "logos/default-17.png", "surface": "solid", "bgBase": "#181921"}, {"category": "dev", "name": "Vercel", "url": "https://vercel.com/", "id": "id18", "src": "logos/default-18.png", "surface": "solid", "bgBase": "#000000"}, {"category": "dev", "name": "Netlify", "url": "https://app.netlify.com/", "id": "id19", "src": "logos/default-19.png", "surface": "solid", "bgBase": "#131619"}, {"category": "study", "name": "Google Docs", "url": "https://docs.google.com/", "id": "id20", "src": "logos/default-20.png", "surface": "", "bgBase": ""}, {"category": "study", "name": "Google Sheets", "url": "https://sheets.google.com/", "id": "id21", "src": "logos/default-21.png", "surface": "", "bgBase": ""}, {"category": "study", "name": "Notion", "url": "https://www.notion.so/", "id": "id22", "src": "logos/default-22.png", "surface": "paper", "bgBase": ""}, {"category": "study", "name": "Canva", "url": "https://www.canva.com/", "id": "id23", "src": "data:image/png;base64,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", "surface": "lagoon", "bgBase": ""}, {"category": "study", "name": "W3Schools", "url": "https://www.w3schools.com/", "id": "id24", "src": "logos/default-24.png", "surface": "paper", "bgBase": ""}, {"category": "study", "name": "freeCodeCamp", "url": "https://www.freecodecamp.org/", "id": "id25", "src": "logos/default-25.png", "surface": "solid", "bgBase": "#0a0a23"}, {"category": "social", "name": "YouTube", "url": "https://www.youtube.com/", "id": "id26", "src": "logos/default-26.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "LinkedIn", "url": "https://www.linkedin.com/", "id": "id27", "src": "logos/default-27.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Facebook", "url": "https://www.facebook.com/", "id": "id28", "src": "logos/default-28.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Instagram", "url": "https://www.instagram.com/", "id": "id29", "src": "logos/default-29.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Messenger", "url": "https://www.messenger.com/", "id": "id30", "src": "logos/default-30.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Spotify", "url": "https://open.spotify.com/", "id": "id31", "src": "logos/default-31.png", "surface": "", "bgBase": ""}, {"category": "personal", "name": "GitHub profile settings", "url": "https://github.com/settings/profile", "id": "id32", "src": "logos/default-32.png", "surface": "paper", "bgBase": ""}, {"category": "personal", "name": "LinkedIn network", "url": "https://www.linkedin.com/mynetwork/", "id": "id33", "src": "logos/default-33.png", "surface": "", "bgBase": ""}],shapeDefs=[["rounded","Rounded square"],["circle","Circle"],["hexagon","Hexagon"],["triangle","Triangle"],["bloom","Bloom"],["shield","Shield"],["pebble","Pebble"],["diamond","Diamond"],["leaf","Leaf"],["clover","Clover"],["arch","Arch"],["seal","Seal"]];
const cats={daily:['⌂','Daily essentials','দৈনন্দিন অ্যাপ','#8ff2e7'],ai:['✦','AI tools','এআই টুলস','#c8a1ff'],dev:['‹/›','Developer tools','ডেভেলপার','#8bbaff'],study:['✎','Study & productivity','পড়াশোনা','#ffcc8f'],social:['♫','Social & entertainment','বিনোদন','#fea4d6'],personal:['◉','Personal','ব্যক্তিগত','#9beaba'],all:['▦','All links','সব লিংক','#aaaaff']};
let cfg={cat:'daily',shapes:{},single:{},custom:[],lang:'en',clock:'Classic',seconds:true,engine:'Google',recent:[],size:56,h24:false},draft;
try{
 const native=JSON.parse(localStorage.getItem('mek-new-tab-v3'))?.settings;
 if(native){cfg.light=native.theme==='light'||(native.theme==='system'&&matchMedia('(prefers-color-scheme:light)').matches);cfg.lang=native.language||'en';cfg.shapes=native.iconShapes||{}}
 Object.assign(cfg,JSON.parse(localStorage.getItem('mekfull-preview')))
}catch{}
function persist(){try{localStorage.setItem('mekfull-preview',JSON.stringify(cfg))}catch{flash('Storage unavailable')}}
const lang=()=>cfg.lang==='bn',T=(en,bd)=>lang()?bd:en,allApps=()=>apps.concat(cfg.custom);
function address(v){try{let a=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);if(!['http:','https:'].includes(a.protocol)||!a.hostname.includes('.')||a.username||a.password)return;return a.href}catch{}}

let pref={ui:'DM Sans',greet:'Inherit',date:'Inherit',clock:'Inherit',wall:0,fx:'Off',person:'Emran'};
try{
 const native=JSON.parse(localStorage.getItem('mek-new-tab-v3'))?.settings;
 if(native){pref.person=native.name||'';pref.wall=Math.max(0,['original','lake','tea','river','coral','sunrise','sunset','night','aurora','rain','ocean','forest'].indexOf(native.background));if(native.wallpaper){pref.custom=native.wallpaper;pref.wall=12}}
 Object.assign(pref,JSON.parse(localStorage.getItem('mek-looks')))
}catch{}
const wallNames=['Original','Midnight lake','Tea valley','Amber river','Coral bay','Sunrise','Sunset','Midnight','Aurora','Rainy sky','Ocean','Forest'];
const root=document.documentElement;
function hero(){
 let d=new Date(),hour=d.getHours();$('heroTime').textContent=d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).replace(/ (AM|PM)$/,'');
 $('greeting').textContent='Good '+(hour<5?'night':hour<12?'morning':hour<17?'afternoon':'evening')+(pref.person?', '+pref.person:'');
 $('stamp').textContent=d.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'});clockFace()
}
const walls=()=>pref.custom?[...wallNames,'My photo']:wallNames;
function applyLooks(){
 for(let key of ['ui','greet','date','clock'])root.style.setProperty('--'+key,pref[key]==='Inherit'?'var(--ui)':pref[key]);
 $('scenery').style.backgroundImage=pref.wall===12?'url("'+pref.custom+'")':'var(--wall'+pref.wall+')';
 hero();syncFX()
}
let snapshot=null,commit=false;
function looks(){
 if(!snapshot){snapshot={...pref};commit=false}
 panel('Appearance','<b>Typography</b><label>Name<input id=person maxlength=30 value="'+esc(pref.person)+'"></label>'+['ui','greet','date','clock'].map((k,i)=>'<label>'+['Entire workspace','Greeting','Date','Clock'][i]+'<select id="face'+k+'">'+pick(i?['Inherit',...faces]:faces,pref[k])+'</select></label>').join('')+'<b>Wallpaper</b><div class=wallGrid>'+walls().map((x,i)=>btn(x,'wall:'+i,'swatch'+(i===pref.wall?' active':''))).join('')+'</div><label class=upload>＋ Choose photo<input type=file accept="image/jpeg,image/png,image/webp" id=upload hidden></label><small id=uploadHint>Local JPG, PNG or WebP · up to 2 MB</small><label>Weather animation<select id=fx>'+pick(['Off','Auto','Rain','Snow','Heat','Sunlight'],pref.fx)+'</select></label><small>Auto uses the Weather card’s selected city. Change it there. Network access required.</small>'+btn('Save changes','saveLooks','hot'));
 for(let k of ['ui','greet','date','clock']){let s=$('face'+k);s.style.setProperty('font-family',pref[k],'important');s.onchange=()=>{pref[k]=s.value;applyLooks();s.style.setProperty('font-family',pref[k],'important')}}
 $('person').oninput=e=>{pref.person=e.target.value.trim();hero()};
 $('fx').onchange=e=>{pref.fx=e.target.value;syncFX()};
 $('pane').querySelectorAll('.swatch').forEach((e,i)=>e.style.backgroundImage='linear-gradient(#09112933,#09112999),'+(i===12?'url("'+pref.custom+'")':'var(--wall'+i+')'));
 $('upload').onchange=e=>{let file=e.target.files[0];if(!file)return;if(file.size>2097152||!['image/png','image/jpeg','image/webp'].includes(file.type))return $('uploadHint').textContent='Choose a supported image below 2 MB';
 let reader=new FileReader;reader.onload=()=>{if(!snapshot)return;pref.custom=reader.result;A.wall(12)};reader.readAsDataURL(file)}
}
A.wall=n=>{pref.wall=Number(n);applyLooks();looks()};
A.saveLooks=()=>{try{localStorage.setItem('mek-looks',JSON.stringify(pref))}catch{return $('uploadHint').textContent='Storage full. Try a smaller photo.'}commit=true;close();if(pref.fx==='Auto')A.fetch()};
$('sheet').addEventListener('close',()=>{if(snapshot){if(!commit){pref=snapshot;applyLooks()}snapshot=null}});
$('looks').onclick=looks;
let effect='',atoms=[],weatherTime=0;
const sky=$('atmos'),brush=sky.getContext('2d');
function fitSky(){sky.width=Math.min(innerWidth,1600);sky.height=Math.round(sky.width*innerHeight/innerWidth);atoms=Array.from({length:Math.min(145,Math.ceil(sky.width/9))},()=>[Math.random()*sky.width,Math.random()*sky.height,Math.random()+.45])}
function syncFX(){
 const v=live?.current,w=v?.weather_code??0,t=v?.temperature_2m;
 effect=pref.fx==='Auto'?(!v?'Off':w>=71&&w<=77||[85,86].includes(w)||t<=4?'Snow':w>=51?'Rain':t>=34?'Heat':v.is_day&&w<3?'Sunlight':'Off'):pref.fx;
 $('conditions').textContent=pref.fx==='Auto'?(v?live.loc.name+' · '+t+'°C · '+effect:'Auto · live data unavailable'):effect==='Off'?'':effect+' · preview';
 fitSky()
}
function atmosphere(ms){
 if(document.hidden||effect==='Off'||ms-weatherTime<(D.eco?100:35))return;
 let dt=Math.min(.12,(ms-weatherTime)/1000);weatherTime=ms;
 let w=sky.width,h=sky.height,c=brush;c.clearRect(0,0,w,h);
 if(effect==='Heat'||effect==='Sunlight'){
 let hot=effect==='Heat',g=c.createRadialGradient(w*.75,h*(hot?.85:.07),5,w*.75,h*(hot?.85:.07),w*.76);
 g.addColorStop(0,hot?'#ff8d2d85':'#fff3adac');g.addColorStop(1,'#ffb43800');c.globalAlpha=.8+.17*Math.sin(ms*.002);c.fillStyle=g;c.fillRect(0,0,w,h);c.globalAlpha=1;
 if(!hot)return
 }
 let rain=effect==='Rain',snow=effect==='Snow';
 for(let a of atoms){
 let r=a[2];a[1]+=r*dt*(rain?790:snow?68:-49);a[0]+=dt*(rain?-127:20*Math.cos(ms*.001+r*31));
 if(a[1]>h+20||a[1]<-25||a[0]<-10||a[0]>w+10){a[1]=effect==='Heat'?h:-12;a[0]=Math.random()*w}
 let [x,y]=a;c.beginPath();if(rain){c.strokeStyle='#c9eaff99';c.lineWidth=r;c.moveTo(x,y);c.lineTo(x-3,y+18*r);c.stroke()}else{c.fillStyle=snow?'#ffffffcd':'#ffc57088';c.arc(x,y,r*(snow?2.5:2),0,Math.PI*2);c.fill()}
 }
}
window.addEventListener('resize',fitSky);applyLooks();setInterval(hero,1000);
if(pref.fx==='Auto')A.fetch();setInterval(()=>{if(!document.hidden&&pref.fx==='Auto')A.fetch()},900000);

function showDock(){
 $('dock').innerHTML=Object.entries(cats).map(([k,v])=>'<button data-key="'+k+'" aria-pressed="'+(k===cfg.cat)+'" style="--tag:'+v[3]+'"><i>'+v[0]+'</i>'+T(v[1],v[2])+'</button>').join('');
 $('dock').onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg.cat=b.dataset.key;persist();$('appFilter').value='';for(let x of $('dock').children)x.setAttribute('aria-pressed',String(x===b));drawApps(b)};
 drawApps()
}
function drawApps(origin){
 const box=$('rack'),text=$('appFilter').value.trim().toLowerCase(),c=draft||cfg;
 box.style.setProperty('--diam',c.size+'px');box.replaceChildren();
 for(let x of allApps()){
 if((cfg.cat!=='all'&&x.category!==cfg.cat)||!x.name.toLowerCase().includes(text))continue;
 let a=document.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';a.title=x.name;
 let icon=document.createElement('span');icon.className='app-icon';icon.dataset.shape=c.single[x.id]||c.shapes[x.category]||'rounded';
 if(x.src){icon.classList.add('logo-ready');if(x.surface)icon.dataset.surface=x.surface;if(x.bgBase)icon.style.setProperty('--brand-base',x.bgBase);let img=document.createElement('img');img.className='app-logo';img.alt='';img.src=x.src;icon.append(img)}
 else{icon.textContent=x.name.slice(0,2);icon.style.background='#536397'}
 a.append(icon,document.createTextNode(x.name));box.append(a)
 }
 if(!box.children.length)box.textContent=T('No shortcuts found','কোনো শর্টকাট পাওয়া যায়নি');
 if(!origin||D.eco||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 let r=origin.getBoundingClientRect();
 const positions=[...box.children].map(a=>a.getBoundingClientRect());
 [...box.children].forEach((a,i)=>{let b=positions[i],x=r.x+r.width/2-b.x-b.width/2,y=r.y+r.height/2-b.y-b.height/2;a.animate([{transform:'translate('+x+'px,'+y+'px) scale(.08)',opacity:0},{transform:'translate('+x*.48+'px,'+(y*.3-22)+'px) scale(.72)',opacity:.94,offset:.48},{transform:'none',opacity:1}],{duration:640,delay:Math.min(i,12)*41,fill:'backwards',easing:'cubic-bezier(.21,.72,.22,1)'})})
}
$('appFilter').oninput=()=>drawApps();
const engines={Google:'https://www.google.com/search?q=',Bing:'https://www.bing.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',YouTube:'https://www.youtube.com/results?search_query='};
$('provider').value=cfg.engine;$('provider').onchange=e=>{cfg.engine=e.target.value;persist()};
$('bar').onsubmit=e=>{e.preventDefault();let v=$('query').value.trim();if(!v)return;let direct=!/\s/.test(v)&&address(v);if(!direct){cfg.recent=[v,...cfg.recent.filter(x=>x!==v)].slice(0,12);persist()}$('suggestions').replaceChildren();window.open(direct||engines[cfg.engine]+encodeURIComponent(v),'_blank','noopener,noreferrer')};
function suggest(){
 let v=$('query').value.trim().toLowerCase(),list=$('suggestions');list.replaceChildren();
 function row(label,action){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;list.append(b)}
 for(let q of cfg.recent.filter(x=>x.toLowerCase().includes(v)).slice(0,5))row('↺　'+q,()=>{$('query').value=q;$('bar').requestSubmit()});
 for(let a of allApps().filter(x=>x.name.toLowerCase().includes(v)).slice(0,4))row('↗　'+a.name,()=>{window.open(a.url,'_blank','noopener');list.replaceChildren()});
 if(cfg.recent.length)row(T('Clear search history','সার্চ ইতিহাস মুছুন'),()=>{cfg.recent=[];persist();suggest()})
}
$('query').onfocus=$('query').oninput=suggest;document.addEventListener('pointerdown',e=>{if(!$('bar').contains(e.target))$('suggestions').replaceChildren()});
$('bar').onkeydown=e=>{if(e.key==='Escape')$('suggestions').replaceChildren()};
function statusNet(){$('net').classList.toggle('down',!navigator.onLine);$('net').textContent=navigator.onLine?T('Online','অনলাইন'):T('Offline','অফলাইন')}
window.addEventListener('online',statusNet);window.addEventListener('offline',statusNet);
function clockFace(){
 const d=new Date(),h=d.getHours(),num=n=>numeral(String(n).padStart(2,'0')),bits=[num(cfg.h24?h:h%12||12),num(d.getMinutes())];if(cfg.seconds)bits.push(num(d.getSeconds()));
 const t=$('heroTime');t.className=cfg.clock.toLowerCase();
 t.innerHTML=cfg.clock==='Analog'?'<div id=hand>'+[h*30+d.getMinutes()/2,d.getMinutes()*6,d.getSeconds()*6].slice(0,cfg.seconds?3:2).map((n,i)=>'<i style="height:'+([29,39,43][i])+'%;transform:rotate('+n+'deg)"></i>').join('')+'</div>':cfg.clock==='Tiles'?bits.map(n=>'<b>'+n+'</b>').join(''):bits.join(':');
 if(lang())$('greeting').textContent=(h<5?'শুভ রাত্রি':h<12?'সুপ্রভাত':h<16?'শুভ দুপুর':h<18?'শুভ বিকেল':'শুভ সন্ধ্যা')+(pref.person?', '+pref.person:'');
 let loc=langLocale();$('stamp').innerHTML=[d.toLocaleDateString(loc,{dateStyle:'full'}),MekStudio.calendarLabel(d,'bangla',loc,true),MekStudio.calendarLabel(d,'islamic-civil',loc,true)].map(x=>'<span>'+esc(x)+'</span>').join('')
}
function refreshUI(){
 localeCode=cfg.lang;document.documentElement.lang=cfg.lang;
 $('query').placeholder=T('Search the web or enter a URL','ওয়েবে খুঁজুন অথবা URL লিখুন');$('appFilter').placeholder=T('⌕  Find a shortcut','⌕  শর্টকাট খুঁজুন');
 $('looks').textContent=T('✦ Appearance','✦ সাজসজ্জা');$('options').textContent=T('⚙ Layout','⚙ বিন্যাস');
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));
 const titles=['আবহাওয়া','অডিও অরবিট','কাজ','ফোকাস সেশন','দ্রুত নোট','ক্যালেন্ডার','বিশ্বঘড়ি','দিনের আলো','চাঁদের দশা','কাউন্টডাউন','কাজের হিসাব','ভাষা শিক্ষা','সিদ্ধান্ত','রিমাইন্ডার','ড্রিফট রিলে'];
 Object.keys(names).forEach((id,i)=>{if(B[id])cards[id].querySelector('header b').lastChild.textContent=T(names[id].slice(2),titles[i])});
 statusNet();hero();showDock();document.dispatchEvent(new Event('mek-language'))
}
function openDrawer(title,html){$('sheet').classList.add('drawer');panel(title,html)}
$('quick').onclick=()=>{
 openDrawer(T('Settings','সেটিংস'),[['identity','◎ Language & clock','◎ ভাষা ও ঘড়ি'],['looks','✦ Fonts, wallpaper & weather','✦ ফন্ট, ওয়ালপেপার ও আবহাওয়া'],['shapeHub','◇ Shortcut shapes','◇ শর্টকাটের আকৃতি'],['addLink','＋ Personal shortcut','＋ ব্যক্তিগত শর্টকাট'],['layout','▦ Widgets & battery saver','▦ কার্ড ও ব্যাটারি সেভার'],['arrange','↕ Arrange widgets','↕ কার্ড সাজান'],['trial','◴ 10-second focus demo','◴ ফোকাস ডেমো']].map(([id,en,bd])=>btn(T(en,bd),'open:'+id,'settingsLine')).join('')+'<small>MEK Space · Local preview<br>For Software updates, return to Classic.</small>')
};
A.open=id=>{if(id==='trial'){close();$('trial').click()}else if(id==='layout')$('options').click();else if(id==='looks')looks();else A[id]()};
A.identity=()=>{panel('Language & clock','<label>Language<select id=langPick><option value=en>English</option><option value=bn>বাংলা</option></select></label><label>Clock<select id=facePick>'+pick(['Classic','Bold','Mono','Serif','Rounded','Split','Glow','Outline','Italic','Tiles','Analog'],cfg.clock)+'</select></label><label>24-hour<input type=checkbox id=military '+(cfg.h24?'checked':'')+'></label><label>Seconds<input type=checkbox id=secs '+(cfg.seconds?'checked':'')+'></label>'+btn(T('Save changes','সেভ করুন'),'setLang','hot'));$('langPick').value=cfg.lang};
A.setLang=()=>{Object.assign(cfg,{lang:$('langPick').value,clock:$('facePick').value,h24:$('military').checked,seconds:$('secs').checked});persist();close();refreshUI()};
A.addLink=()=>panel('Personal shortcut','<input id=titleLink placeholder="Name" maxlength=38><input id=urlLink placeholder="https://"><small id=linkError></small>'+btn('Save shortcut','storeLink','hot'));
A.storeLink=()=>{let name=$('titleLink').value.trim(),url=address($('urlLink').value.trim());if(!name||!url)return $('linkError').textContent='Enter a name and a valid web address';cfg.custom.push({id:uid(),name,url,category:'personal'});cfg.cat='personal';$('appFilter').value='';persist();close();showDock()};
let restoreCat;
A.shapeHub=()=>{
 restoreCat=cfg.cat;draft=JSON.parse(JSON.stringify(cfg));if(cfg.cat==='all')cfg.cat='daily';
 panel(T('Shortcut shapes','শর্টকাটের আকৃতি'),'<select id=catPick>'+Object.keys(cats).filter(k=>k!=='all').map(k=>'<option value="'+k+'">'+cats[k][lang()?2:1]+'</option>').join('')+'</select><select id=onlyApp></select><div id=samples class=shapeList></div><label>Size<input id=sizePick type=range min=42 max=68 value="'+cfg.size+'"></label>'+btn(T('Save changes','সেভ করুন'),'keepShape','hot'));
 $('catPick').value=cfg.cat;
 $('catPick').onchange=()=>{cfg.cat=$('catPick').value;$('onlyApp').innerHTML='<option value="">'+T('Category default','ক্যাটাগরির সব অ্যাপ')+'</option>'+allApps().filter(x=>x.category===cfg.cat).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');showDock();samples()};
 $('onlyApp').onchange=samples;$('sizePick').oninput=e=>{draft.size=Number(e.target.value);drawApps()};$('catPick').onchange()
};
function samples(){const id=$('onlyApp').value,selected=draft.single[id]||draft.shapes[cfg.cat]||'rounded';$('samples').innerHTML=shapeDefs.map(([k,name])=>btn('<span class=shape-sample data-shape="'+k+'"></span>'+tr(name),'chooseShape:'+k,k===selected?'active':'')).join('')+(id?btn('Inherit','chooseShape:auto'):'')}
A.chooseShape=k=>{const id=$('onlyApp').value;if(id){if(k==='auto')delete draft.single[id];else draft.single[id]=k}else draft.shapes[cfg.cat]=k;drawApps();samples()};
A.keepShape=()=>{Object.assign(cfg,{shapes:draft.shapes,single:draft.single,size:draft.size});draft=null;persist();close();drawApps()};
$('sheet').addEventListener('close',()=>{$('sheet').classList.remove('drawer');if(draft){draft=null;cfg.cat=restoreCat;showDock()}});
refreshUI();
function setTheme(){document.body.classList.toggle('light',!!cfg.light);$('toneSwitch').textContent=cfg.light?'☾':'☀'}
$('toneSwitch').onclick=()=>{cfg.light=!cfg.light;setTheme();persist()};setTheme();
function arrange(){
 const order=cfg.order||Object.keys(cards);
 for(let k of order)if(cards[k])grid.append(cards[k])
}
arrange();
A.arrange=()=>{let order=cfg.order||Object.keys(cards);panel('Arrange widgets',order.map((id,i)=>'<div class=orderRow><span>'+names[id]+'</span>'+btn('↑','shift:'+i+':-1')+btn('↓','shift:'+i+':1')+'</div>').join('')+btn('Reset order','orderReset'))};
A.shift=(i,delta)=>{let a=cfg.order||Object.keys(cards),j=Number(i)+Number(delta);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];cfg.order=a;let y=$('sheet').scrollTop;persist();arrange();A.arrange();$('sheet').scrollTop=y};
A.orderReset=()=>{cfg.order=Object.keys(cards);arrange();persist();A.arrange()};

})();
document.getElementById('classicView').onclick=()=>{localStorage.removeItem('mek-open-studio');location.replace('index.html#classic')};
document.getElementById('startup').checked=localStorage.getItem('mek-open-studio')==='yes';
document.getElementById('startup').onchange=e=>localStorage.setItem('mek-open-studio',e.target.checked?'yes':'no');
