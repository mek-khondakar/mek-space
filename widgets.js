"use strict";
(() => {
 const $=id=>document.getElementById(id),key="mek-widgets-v2";
 const defaultTimer={duration:25,remaining:1500,end:null};
 let data={tasks:[],note:"",timer:{...defaultTimer}};
 function read(){try{const d=JSON.parse(localStorage.getItem(key));if(!d)return;data.tasks=Array.isArray(d.tasks)?d.tasks.filter(x=>typeof x.text==="string"&&typeof x.id==="string").slice(0,150):[];data.note=typeof d.note==="string"?d.note.slice(0,10000):"";const t=d.timer;if(t&&[15,25,50].includes(t.duration)&&Number.isFinite(t.remaining)&&t.remaining>=0&&t.remaining<=t.duration*60){data.timer={duration:t.duration,remaining:t.remaining,end:Number.isFinite(t.end)?t.end:null};}}catch{}}
 read();
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{toast("Could not save widget data.");return false;}};
 function renderTasks(){const list=$("taskList");list.replaceChildren();$("taskCount").textContent=numeral(data.tasks.filter(t=>t.done).length)+" / "+numeral(data.tasks.length);
 if(!data.tasks.length){list.append(el("p","empty-tasks",tr("No tasks yet.")));}
 for(const task of data.tasks){const row=el("div","task-row"+(task.done?" done":""));const checkbox=el("input");checkbox.type="checkbox";checkbox.checked=Boolean(task.done);checkbox.setAttribute("aria-label","Complete "+task.text);checkbox.onchange=()=>{task.done=checkbox.checked;persist();renderTasks();};const remove=el("button",null,"×");remove.type="button";remove.setAttribute("aria-label","Delete "+task.text);remove.onclick=()=>{data.tasks=data.tasks.filter(t=>t.id!==task.id);persist();renderTasks();};row.append(checkbox,el("span",null,task.text),remove);list.append(row);} $("clearCompleted").disabled=!data.tasks.some(t=>t.done);}
 $("taskForm").onsubmit=e=>{e.preventDefault();const text=$("taskInput").value.trim();if(!text)return;if(data.tasks.length>=150){toast("Task limit reached.");return;}data.tasks.push({id:crypto.randomUUID(),text,done:false});$("taskInput").value="";persist();renderTasks();};
 $("clearCompleted").onclick=()=>{if(!data.tasks.some(t=>t.done))return;if(!confirm(tr("Remove completed tasks?")))return;data.tasks=data.tasks.filter(t=>!t.done);persist();renderTasks();};
 function renderNote(){if(document.activeElement!==$("note"))$("note").value=data.note;$("noteCount").textContent=numeral(data.note.length)+" "+tr("characters");}
 $("note").value=data.note;$("note").oninput=()=>{data.note=$("note").value;$("noteCount").textContent=numeral(data.note.length)+" "+tr("characters");$("noteStatus").textContent=persist()?tr("Saved locally"):tr("Not saved");};
 $("copyNote").onclick=async()=>{try{await navigator.clipboard.writeText($("note").value);toast("Note copied.");}catch{$("note").focus();$("note").select();toast("Select and copy your note.");}};
 function remaining(){return data.timer.end!==null?Math.max(0,Math.ceil((data.timer.end-Date.now())/1000)):data.timer.remaining;}
 function renderTimer(){let r=remaining();if(r===0&&data.timer.end!==null){data.timer.end=null;data.timer.remaining=0;persist();toast("Focus session complete!");}
 $("timerDisplay").textContent=numeral(String(Math.floor(r/60)).padStart(2,"0")+":"+String(r%60).padStart(2,"0"));$("timerRing").style.setProperty("--progress",(r/(data.timer.duration*60)*100)+"%");$("timerCaption").textContent=tr(r===0?"Complete":data.timer.end!==null?"Stay focused":"Focus time");$("timerToggle").textContent=data.timer.end!==null?"Ⅱ "+tr("Pause"):r===0?"↻ "+tr("Restart"):"▶ "+tr("Start");$("timerDuration").value=String(data.timer.duration);}
 $("timerToggle").onclick=()=>{const r=remaining();if(data.timer.end!==null){data.timer.remaining=r;data.timer.end=null;}else{data.timer.remaining=r||data.timer.duration*60;data.timer.end=Date.now()+data.timer.remaining*1000;}persist();renderTimer();};
 $("timerReset").onclick=()=>{data.timer.end=null;data.timer.remaining=data.timer.duration*60;persist();renderTimer();};
 $("timerDuration").onchange=()=>{const duration=Number($("timerDuration").value);data.timer={duration,remaining:duration*60,end:null};persist();renderTimer();};
 let monthDate=new Date();monthDate.setDate(1);
 function renderCalendar(){const grid=$("calendar"),now=new Date();grid.replaceChildren();$("monthLabel").textContent=monthDate.toLocaleDateString(langLocale(),{month:"long",year:"numeric"});for(const d of (localeCode==="bn"?["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"]:["Su","Mo","Tu","We","Th","Fr","Sa"]))grid.append(el("span","week",d));for(let i=0;i<monthDate.getDay();i++)grid.append(el("span"));const n=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate();for(let i=1;i<=n;i++){const today=i===now.getDate()&&monthDate.getMonth()===now.getMonth()&&monthDate.getFullYear()===now.getFullYear();grid.append(el("span",today?"today":null,numeral(i)));}}
 $("prevMonth").onclick=()=>{monthDate.setMonth(monthDate.getMonth()-1);renderCalendar();};$("nextMonth").onclick=()=>{monthDate.setMonth(monthDate.getMonth()+1);renderCalendar();};$("todayBtn").onclick=()=>{monthDate=new Date();monthDate.setDate(1);renderCalendar();};
 const cities=[["Dhaka","Asia/Dhaka"],["London","Europe/London"],["New York","America/New_York"]];
 function clocks(){const list=$("worldClocks");list.replaceChildren();for(const [city,zone] of cities){const row=el("div","world-row"),left=el("div"),now=new Date();left.append(el("strong",null,tr(city)),el("small",null,new Intl.DateTimeFormat(langLocale(),{timeZone:zone,weekday:"short",month:"short",day:"numeric"}).format(now)));row.append(left,el("time",null,new Intl.DateTimeFormat(langLocale(),{timeZone:zone,hour:"numeric",minute:"2-digit",hour12:true}).format(now)));list.append(row);}}
 window.addEventListener("storage",e=>{if(e.key===key){read();renderTasks();renderNote();renderTimer();}});
 document.addEventListener("mek-language",()=>{renderTasks();renderNote();renderTimer();renderCalendar();clocks();});
 renderTasks();renderNote();renderTimer();renderCalendar();clocks();setInterval(renderTimer,250);setInterval(clocks,10000);setInterval(renderCalendar,60000);
})();
