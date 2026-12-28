"use strict";
(() => {
 const $=id=>document.getElementById(id),key="mek-widgets-v2";
 let data=MekData.widgetRead(localStorage),noteBaseline=data.note,noteUnsaved=false,lastTimerSecond=null;
 function read(){data=MekData.widgetRead(localStorage);}
 function persist(next=data){try{localStorage.setItem(key,JSON.stringify(next));data=next;return true;}catch{toast("Could not save widget data.");return false;}}
 function mutate(change){const next=MekData.widgetRead(localStorage);change(next);const ok=persist(next);if(!ok)read();return ok;}
 const dayKey=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 function logTask(next,task){const day=dayKey(),ids=(next.activity[day]||[]).filter(id=>id!==task.id);if(task.done)ids.push(task.id);next.activity[day]=ids;const cutoff=new Date();cutoff.setDate(cutoff.getDate()-30);for(const k of Object.keys(next.activity))if(k<dayKey(cutoff))delete next.activity[k];}
 window.mekTaskSnapshot=()=>({total:data.tasks.length,done:data.tasks.filter(t=>t.done).length,activity:data.activity});
 function renderTasks(){const list=$("taskList");list.replaceChildren();$("taskCount").textContent=numeral(data.tasks.filter(t=>t.done).length)+" / "+numeral(data.tasks.length);
 if(!data.tasks.length){list.append(el("p","empty-tasks",tr("No tasks yet.")));}
 for(const task of data.tasks){const row=el("div","task-row"+(task.done?" done":""));const checkbox=el("input");checkbox.type="checkbox";checkbox.checked=Boolean(task.done);checkbox.setAttribute("aria-label",tr("Complete task")+": "+task.text);checkbox.onchange=()=>{const checked=checkbox.checked;mutate(next=>{const current=next.tasks.find(t=>t.id===task.id);if(current){current.done=checked;logTask(next,current);}});renderTasks();};const remove=el("button",null,"×");remove.type="button";remove.setAttribute("aria-label",tr("Delete")+": "+task.text);remove.onclick=()=>{mutate(next=>{next.tasks=next.tasks.filter(t=>t.id!==task.id);});renderTasks();};row.append(checkbox,el("span",null,task.text),remove);list.append(row);} $("clearCompleted").disabled=!data.tasks.some(t=>t.done);document.dispatchEvent(new Event("mek-task-update"));}
 $("taskForm").onsubmit=e=>{e.preventDefault();const text=$("taskInput").value.trim();if(!text)return;read();if(data.tasks.length>=150){toast("Task limit reached.");return;}if(mutate(next=>next.tasks.push({id:crypto.randomUUID(),text,done:false})))$("taskInput").value="";renderTasks();};
 $("clearCompleted").onclick=()=>{if(!data.tasks.some(t=>t.done))return;if(!confirm(tr("Remove completed tasks?")))return;mutate(next=>{next.tasks=next.tasks.filter(t=>!t.done);});renderTasks();};
 function renderNote(){const field=$("note");
  if(!noteUnsaved&&field.value!==data.note){const active=document.activeElement===field,start=field.selectionStart,end=field.selectionEnd;field.value=data.note;if(active)field.setSelectionRange(Math.min(start,field.value.length),Math.min(end,field.value.length));}
  if(!noteUnsaved)noteBaseline=data.note;
  $("noteCount").textContent=numeral(field.value.length)+" "+tr("characters");
  $("recoverNote").hidden=!data.noteRecovery.length;
  $("noteStatus").textContent=tr(noteUnsaved?"Not saved":data.noteRecovery.length?"Previous note available":"Saved locally");
 }
 $("note").value=data.note;
 $("note").oninput=()=>{const draft=$("note").value,latest=MekData.widgetRead(localStorage),next=MekData.noteEdit(latest,noteBaseline,draft);
  noteUnsaved=!persist(next);if(!noteUnsaved)noteBaseline=draft;renderNote();
 };
 $("recoverNote").onclick=()=>{const latest=MekData.widgetRead(localStorage);if(!latest.noteRecovery.length||!confirm(tr("Restore the previous note? Your current note will be kept for recovery.")))return;
  const recent=latest.noteRecovery[0],next={...latest,note:recent,noteRecovery:[latest.note,...latest.noteRecovery.slice(1)].filter((n,i,a)=>n!==recent&&a.indexOf(n)===i).slice(0,5)};
  if(persist(next)){noteUnsaved=false;renderNote();}
 };
 $("copyNote").onclick=async()=>{try{await navigator.clipboard.writeText($("note").value);toast("Note copied.");}catch{$("note").focus();$("note").select();toast("Select and copy your note.");}};
 function remaining(){return data.timer.end!==null?Math.min(data.timer.duration*60,Math.max(0,Math.ceil((data.timer.end-Date.now())/1000))):data.timer.remaining;}
 function renderTimer(){let r=remaining();if(r===0&&data.timer.end!==null){const end=data.timer.end;let completed=false;mutate(next=>{if(next.timer.end===end&&next.timer.end<=Date.now()){next.timer.end=null;next.timer.remaining=0;completed=true;}});if(completed)toast("Focus session complete!");r=remaining();}
 lastTimerSecond=r;$("timerDisplay").textContent=numeral(String(Math.floor(r/60)).padStart(2,"0")+":"+String(r%60).padStart(2,"0"));$("timerRing").style.setProperty("--progress",(r/(data.timer.duration*60)*100)+"%");$("timerRing").style.setProperty("--timer-angle",(r/(data.timer.duration*60)*360)+"deg");$("timerCaption").textContent=tr(r===0?"Complete":data.timer.end!==null?"Stay focused":"Focus time");$("timerToggle").textContent=data.timer.end!==null?"Ⅱ "+tr("Pause"):r===0?"↻ "+tr("Restart"):"▶ "+tr("Start");if($("timerDuration").value!==String(data.timer.duration))$("timerDuration").value=String(data.timer.duration);}
 $("timerToggle").onclick=()=>{mutate(next=>{const t=next.timer,r=t.end!==null?Math.min(t.duration*60,Math.max(0,Math.ceil((t.end-Date.now())/1000))):t.remaining;if(t.end!==null){t.remaining=r;t.end=null;}else{t.remaining=r||t.duration*60;t.end=Date.now()+t.remaining*1000;}});renderTimer();};
 $("timerReset").onclick=()=>{mutate(next=>{next.timer.end=null;next.timer.remaining=next.timer.duration*60;});renderTimer();};
 $("timerDuration").onchange=()=>{const duration=Number($("timerDuration").value);mutate(next=>{next.timer={duration,remaining:duration*60,end:null};});renderTimer();};
 const cities=[["Dhaka","Asia/Dhaka"],["London","Europe/London"],["New York","America/New_York"]];
 function clocks(){const list=$("worldClocks");list.replaceChildren();for(const [city,zone] of cities){const row=el("div","world-row"),left=el("div"),now=new Date();left.append(el("strong",null,tr(city)),el("small",null,new Intl.DateTimeFormat(langLocale(),{timeZone:zone,weekday:"short",month:"short",day:"numeric"}).format(now)));row.append(left,el("time",null,new Intl.DateTimeFormat(langLocale(),{timeZone:zone,hour:"numeric",minute:"2-digit",hour12:true}).format(now)));list.append(row);}}
 function refreshWidgets(){read();renderTasks();renderNote();renderTimer();}
 window.addEventListener("storage",e=>{if(e.key===key||e.key===null)refreshWidgets();});
 document.addEventListener("mek-data-restored",()=>{noteUnsaved=false;refreshWidgets();});
 document.addEventListener("mek-language",()=>{renderTasks();renderNote();renderTimer();clocks();});
 renderTasks();renderNote();renderTimer();clocks();setInterval(()=>{if(!document.hidden&&data.timer.end!==null&&remaining()!==lastTimerSecond)renderTimer();},200);setInterval(()=>{if(!document.hidden)clocks();},10000);document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshWidgets();clocks();}});
})();



