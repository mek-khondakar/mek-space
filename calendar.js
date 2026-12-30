"use strict";
(() => {
  const $=id=>document.getElementById(id), key="mek-calendar-events-v1";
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
    const type=state.settings.calendarType;const signature=[view,keyFor(start),count,localeCode,type].join("|");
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
      button.classList.toggle("has-event",hasEvent);button.classList.toggle("is-today",k===todayKey);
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
        button.onclick=()=>openEditor(event);$("calEvents").append(button);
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
  function openEditor(event){
    editingId=event?.id||null;editingDate=event?.date||keyFor(selected);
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
    const event={id:editingId||crypto.randomUUID(),date:editingDate,title,time};
    const next=[...latest.filter(item=>item.id!==event.id),event];
    if(save(next)){$("calDialog").close();renderCalendar();toast("Event saved.");}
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

