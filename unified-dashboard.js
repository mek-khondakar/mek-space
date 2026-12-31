(()=>{const maps={"assets/moon-color.jpg": "assets/moon-color.jpg", "assets/moon-elevation.jpg": "assets/moon-elevation.jpg"};const clips=[];
"use strict";
// NASA SVS / LRO global color and elevation maps, projected onto an orthographic sphere.
// Source: https://science.nasa.gov/svs/cgi-moon-kit/ (Ernie Wright, NASA SVS).
// Shading is illustrative, not a precision ephemeris or telescope feed.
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
   image.onerror=()=>reject(Error("Lunar texture unavailable"));image.src=maps[url];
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
let mode=0,total,left,end=0,demo=false;const previousSession=data.session;function storeSession(){if(!demo){data.session={mode,total,left,end};save()}}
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
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));q('finish').hidden=true;paint();storeSession()
}
function tick(){
 if(!end)return;
 left=Math.max(0,end-Date.now());paint();if(left)return;
 const finishedEnd=end;stop();end=0;
 if(data.bell&&ac&&data.volume)tone(790,1.1,790,ac.destination,.18*data.volume/100);
 let today=data.log[day(new Date())]||[0,0];
 if(!mode&&!demo&&MekUpgrade.read(localStorage,'labfocus',{}).finishedEnd!==finishedEnd){data.finishedEnd=finishedEnd;today[0]++;today[1]+=total/60000;window.sessionLog(data.goal,total/60000);data.log[day(new Date())]=today;save();summary()}
 q('panel').hidden=true;q('finish').hidden=false;q('done').textContent=mode?'Break complete':'Focus complete';
 q('result').textContent=demo?'Demo · no stats recorded':mode?'Ready for another session?':data.duration+' minutes · Nice work!';
 storeSession();q('next').replaceChildren();
 for(let m of mode?[0]:today[0]&&today[0]%4===0?[2,1]:[1,2]){
 let b=document.createElement('button');b.textContent=m?[0,5,15][m]+' min break':'Focus again';b.onclick=()=>{reset(m);toggle()};q('next').append(b)}
}
function toggle(){
 init();if(end){tick();if(!end)return;end=0;stop()}else{if(left<=0)left=total;end=Date.now()+left;sound()}paint();storeSession()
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
window.setFocus=(name,n)=>{if(end&&!confirm("Replace timer?"))return;data.goal=q("goal").value=name;if(n)data.duration=n;reset(0);save();z.scrollIntoView({block:"center"});toggle()};if(previousSession&&[0,1,2].includes(previousSession.mode)&&Number.isFinite(previousSession.total)&&previousSession.total>0&&previousSession.total<=86400000&&Number.isFinite(previousSession.left)){mode=previousSession.mode;total=previousSession.total;left=Math.max(0,Math.min(total,previousSession.left));end=Number.isFinite(previousSession.end)?previousSession.end:0;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));paint();setTimeout(tick,0)}else reset(0);summary();setInterval(tick,100);setInterval(summary,60000);
})();

const $=id=>document.getElementById(id),grid=document.querySelector('.widgets'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),pick=(a,v)=>a.map(x=>'<option '+(x==v?'selected':'')+'>'+esc(x)+'</option>').join(''),btn=(t,f,cl='')=>'<button class="'+cl+'" data-act="'+f+'">'+t+'</button>',A={},B={},paint={},cards={},uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let layoutPreset='standard';let D={tasks:[],log:[],notes:[],trash:[],alarms:[],goals:[],fav:[],cities:['Dhaka','London','New York'],theme:{},hide:[],weather:0,place:['Feni','Shah Ali'],profile:'Galaxy',words:0},to;
try{Object.assign(D,JSON.parse(localStorage.getItem('mekLab14')))}catch{}
const save=()=>{try{localStorage.setItem('mekLab14',JSON.stringify(D));syncReminders()}catch{flash('Storage unavailable · session only')}};
window.flash=t=>{clearTimeout(to);$('msg').textContent=t;to=setTimeout(()=>$('msg').textContent='',3200)};
const close=()=>$('sheet').close(),panel=(title,body)=>{$('title').textContent=title;$('pane').onchange=null;$('pane').innerHTML=body;if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0};
$('exit').onclick=close;
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(a){let [key,...args]=a.dataset.act.split(':');A[key]?.(...args)}});
const names={weather:'☁ Weather',audio:'◉ Audio Orbit',tasks:'✓ Tasks',focus:'◴ Focus session',notes:'✎ Quick notes',calendar:'▦ Calendar',world:'◎ World clock',daylight:'☀ Daylight',moon:'☾ Moon phase',countdown:'↗ Countdown journey',activity:'▥ Task activity',phrases:'文 Language lab',dice:'◈ Pattern Pulse',reminders:'◷ Reminders',game:'✦ Laser Logic'};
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
function layout(){document.body.classList.toggle('eco',!!D.eco);if(weatherMotionReady)videoState();grid.style.gridTemplateColumns=D.mini?'repeat(auto-fit,minmax(min(260px,100%),1fr))':layoutPreset==='productivity'?'repeat(auto-fit,minmax(min(235px,100%),1fr))':''}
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
 B.notes.innerHTML='<div class=line>'+btn('‹','flip:-1')+'<small>'+(ni+1)+' / '+D.notes.length+'</small>'+btn('›','flip:1')+btn('＋','newnote')+btn('☰','notelist')+'</div><div class=line>'+btn('<b>B</b>','fmt:bold')+btn('<i>I</i>','fmt:italic')+btn('Mark','fmt:mark')+btn('☐','fmt:box')+btn(n.pin?'★':'☆','pin')+'<input type=color id=paper value="'+esc(n.color)+'"></div><div id=editText class=editor contenteditable=true>'+clean(n.text)+'</div><div class=line>'+btn('Copy','copy')+btn('TXT','txt')+btn('PDF','pdf')+btn('Trash','trash')+'</div>';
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
let AC;var reminderSignature;async function syncReminders(){try{if(!globalThis.chrome?.permissions||!await chrome.permissions.contains({permissions:['notifications']}))return;const reminders=D.alarms.map(a=>({id:a.id||(a.id=uid()),title:a.name,at:a.when,done:false}));let s=JSON.stringify(reminders);if(s===reminderSignature)return;reminderSignature=s;localStorage.setItem('mekLab14',JSON.stringify(D));let r=await chrome.runtime.sendMessage({type:'mek-reminders',reminders});if(!r?.ok)reminderSignature=null}catch{reminderSignature=null}};A.alerts=async()=>{try{AC??=new AudioContext();await AC.resume();if(globalThis.chrome?.permissions){if(await chrome.permissions.request({permissions:['notifications']})){await syncReminders();flash('Reminders enabled')}else flash('In-page reminders only')}else flash(await Notification.requestPermission())}catch{flash('In-page reminders only')}};
function alarm(name,when,repeat='Once',tone='Bell'){D.alarms.push({id:uid(),name,when,repeat,tone});repaint('reminders')}
window.calLink=e=>{if($('sendCal').checked){let date=e.date.replaceAll('-',''),start=date+'T'+(e.time||'09:00').replace(':','')+'00';let end=new Date(e.date+'T'+(e.time||'09:00')+':00Z');end.setMinutes(end.getMinutes()+30);window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(e.title)+'&dates='+start+'/'+end.toISOString().slice(0,19).replace(/[-:]/g,''),'_blank','noopener,noreferrer')}if($('calNotify').checked){alarm(e.title,new Date(e.date+'T'+(e.time||'09:00')).getTime());$('calNotify').checked=false}};
A.alarm=()=>{panel('New reminder','<input id=what placeholder="Reminder"><input type=datetime-local id=when><select id=repeat>'+pick(['Once','Daily','Weekly','Monthly','Every hour'])+'</select><select id=tone>'+pick(['Bell','Soft','Silent'])+'</select>'+'<select id=alarmKind>'+pick(['Personal','Prayer','Meeting','Assignment','Birthday'])+'</select>'+btn('Water · hourly','water')+btn('Save','setalarm','hot'))};
A.water=()=>{alarm('Drink water',Date.now()+3600000,'Every hour');close()};
A.setalarm=()=>{let d=Date.parse($('when').value);if(!(d>Date.now())||!$('what').value.trim())return $('what').placeholder='Enter title and future time';alarm($('alarmKind').value+' · '+$('what').value,d,$('repeat').value,$('tone').value);close()};
paint.reminders=()=>B.reminders.innerHTML='<div class=line>'+btn('＋ Add','alarm','hot')+btn('Enable alerts','alerts')+btn('History','reportAlarms')+'</div><div class=list>'+D.alarms.map((a,i)=>'<div class=row><span class=grow>'+esc(a.name)+'<br><small>'+new Date(a.when).toLocaleString()+' · '+esc(a.repeat)+'</small>'+(a.rang?'<br>Snooze '+[5,10,15].map(n=>btn(n+'m','snooze:'+i+':'+n)).join(' '):'')+'</span>'+btn('✓','finishAlarm:'+i)+btn('×','drop:'+i)+'</div>').join('')+'</div><small>Preview alerts require this page to stay open.</small>';
A.reportAlarms=()=>panel('History',D.log.filter(x=>x.type==='alarm').map(x=>esc(x.name)+' · '+new Date(x.time).toLocaleString()).join('<br>')||'No reminders yet');
A.drop=i=>{D.alarms.splice(i,1);repaint('reminders')};A.snooze=(i,n)=>{Object.assign(D.alarms[i],{rang:false,when:Date.now()+n*60000});repaint('reminders')};
A.finishAlarm=i=>{let a=D.alarms[i],d=new Date(a.when);log('alarm',a.name);if(a.repeat==='Once')return A.drop(i);do{if(a.repeat==='Monthly')d.setMonth(d.getMonth()+1);else if(a.repeat==='Every hour')d.setHours(d.getHours()+1);else d.setDate(d.getDate()+(a.repeat==='Daily'?1:7))}while(+d<Date.now());a.when=+d;a.rang=false;repaint('reminders')};
function checkAlarm(){for(let a of D.alarms)if(!a.rang&&a.when<=Date.now()){a.rang=true;flash(a.name);try{if(!globalThis.chrome?.runtime&&Notification.permission==='granted')new Notification(a.name)}catch{}if(AC&&a.tone!=='Silent'){let o=AC.createOscillator(),g=AC.createGain();o.frequency.value=a.tone==='Bell'?860:490;g.gain.value=.08;o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.35)}repaint('reminders')}}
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
 D.cities=D.cities.filter(c=>Object.hasOwn(zones,c));if(!D.cities.length)D.cities=['Dhaka'];let date=new Date(shift||Date.now()),at=c=>date.toLocaleTimeString('en-GB',{timeZone:zones[c],hour:'2-digit',minute:'2-digit'}),stamp=c=>Date.parse(date.toLocaleString('sv-SE',{timeZone:zones[c]}).replace(' ','T')+'Z');
 B.world.innerHTML='<div class=line><canvas id=labEarth width=128 height=128></canvas>'+btn(shift?'Live time':'＋ City · Meeting',shift?'now':'city','hot')+btn('◷','clock')+btn('°C','citiesTemp')+'</div><div class=list>'+D.cities.map((c,i)=>{let [h,m]=at(c).split(':').map(Number);return '<div class=row><span class=grow>'+flags[Object.keys(zones).indexOf(c)]+' '+c+'<br><small>'+date.toLocaleDateString('en-GB',{timeZone:zones[c],weekday:'short'})+' · '+((stamp(c)-stamp('Dhaka'))/36e5)+'h vs Dhaka</small></span>'+(cityTemps[c]||'')+(h>=6&&h<18?'☀':'☾')+(D.analog?'<svg width="39" height="39" viewBox="-20 -20 40 40"><circle r="18" fill="#253853" stroke="#87b9ce"/><path d="M0 0V-10" transform="rotate('+(30*h+m/2)+')" stroke="white" stroke-width="3"/><path d="M0 0V-15" transform="rotate('+6*m+')" stroke="cyan"/></svg>':'<b style="font-size:18px">'+at(c)+'</b>')+btn('×','removeCity:'+i)+'</div>'}).join('')+'</div><small>'+(shift?'Meeting preview':'Local times · Sun icons use 06–18h')+'</small>'
};
let live=null,request=0;
A.location=n=>{D.weather=(D.weather+Number(n)+D.place.length)%D.place.length;live=null;request++;repaint('weather','daylight');syncFX();if(navigator.onLine!==false)A.fetch()};
A.places=()=>panel('Saved cities',D.place.map((x,i)=>btn(esc(x),'choose:'+i)).join('')+'<input id=placeName placeholder="City name">'+btn('Add and fetch weather','newplace','hot'));
A.choose=i=>{close();A.location(+i-D.weather)};
A.newplace=()=>{let c=$('placeName').value.trim();if(c){D.place.push(c);A.choose(D.place.length-1)}};
const getJSON=async url=>{let r=await fetch(url,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();return r.json()};
A.fetch=async()=>{
 let id=++request;$('fetchWeather').textContent='Loading…';
 try{
 let loc=D.geo?.[D.place[D.weather]]||(await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(D.place[D.weather]))).results?.[0];if(!loc||!Number.isFinite(loc.latitude)||!Number.isFinite(loc.longitude))throw Error('City not found');let q='?latitude='+loc.latitude+'&longitude='+loc.longitude+'&timezone=auto&forecast_days=2';
 let [r,a]=await Promise.all([getJSON('https://api.open-meteo.com/v1/forecast'+q+'&current=temperature_2m,is_day,weather_code,relative_humidity_2m,wind_speed_10m&daily=sunrise,sunset&hourly=temperature_2m,precipitation_probability'),getJSON('https://air-quality-api.open-meteo.com/v1/air-quality'+q+'&current=us_aqi,uv_index').catch(()=>null)]);
 if(request!==id)return;if(!r?.current||!r?.hourly?.temperature_2m||!r?.daily?.sunrise?.[0]||!r?.daily?.sunset?.[0])throw Error('Incomplete forecast');live={...r,loc,air:a?.current};paint.weather();paint.daylight();syncFX()
 }catch{if(id===request){$('fetchWeather').textContent='Retry live';flash('City or network unavailable · check the source label')}}
};
const weatherMotionAssets={"night": {"start": "assets/unified-f74794c1e768b5c5.jpg", "stop": "assets/unified-5d492c164998073e.jpg", "file": "assets/weather-night.js"}, "sunny": {"start": "assets/unified-003e07f1a1c56c71.jpg", "stop": "assets/unified-699d68d0b7691e01.jpg", "file": "assets/weather-sunny.js"}, "cloud": {"start": "assets/unified-bd0c207c90bd587a.jpg", "stop": "assets/unified-c3bff85f69b7dd7b.jpg", "file": "assets/weather-cloud.js"}, "rain": {"start": "assets/unified-460b10433d1f8ccc.jpg", "stop": "assets/unified-f4c2daf00bcd60cb.jpg", "file": "assets/weather-rain.js"}, "snow": {"start": "assets/unified-bb01b212ddb845db.jpg", "stop": "assets/unified-42bdffe89203f07e.jpg", "file": "assets/weather-snow.js"}, "rainNight": {"start": "assets/unified-0f78ba614c44ae15.jpg", "stop": "assets/unified-4704a97557448f4d.jpg", "file": "assets/weather-rainNight.js"}, "snowNight": {"start": "assets/unified-d81a606895975f86.jpg", "stop": "assets/unified-d04c8e9a52eab507.jpg", "file": "assets/weather-snowNight.js"}};
var weatherMotionReady=true;
const reducedWeatherMotion=()=>D.eco||matchMedia('(prefers-reduced-motion: reduce)').matches;
let weatherScene='night',weatherManual=false;
function sceneFor(night,code,snow,rain){return snow?(night?'snowNight':'snow'):rain||code>=45?(night?'rainNight':rain?'rain':'cloud'):night?'night':code>1?'cloud':'sunny'}
function videoState(force=false){
 if(!weatherMotionReady)return;
 const v=$('weatherMotion');if(!v||typeof v.play!=='function')return;
 const a=weatherMotionAssets[weatherScene];
 if(document.hidden||!visible.has('weather')){
   if(!v.paused)v.pause();
   return;
 }
 if(reducedWeatherMotion()&&!weatherManual){
   if(!v.paused)v.pause();
   if(v.getAttribute('src')){v.removeAttribute('src');v.load()}
   if(v.getAttribute('poster')!==a.stop)v.poster=a.stop;
   return;
 }
 if(!a.clip){
   if(a.loading)return;
   a.loading=true;
   const script=document.createElement('script');
   script.src=a.file;
   script.onload=()=>{
     a.clip=script.dataset.clip;script.remove();a.loading=false;
     if(a.clip&&weatherMotionAssets[weatherScene]===a)videoState(weatherManual);
   };
   script.onerror=()=>{script.remove();a.loading=false;if(weatherMotionAssets[weatherScene]===a)v.poster=a.stop};
   document.head.append(script);
   return;
 }
 if(!v.getAttribute('src')){v.poster=a.start;v.src=a.clip;v.muted=true;v.playbackRate=.85;}
 if(force){try{v.currentTime=0}catch{}}
 if((force||!v.ended)&&v.paused&&!v.dataset.requested){
   v.dataset.requested='1';let p=v.play();
   if(p?.then)p.then(()=>{delete v.dataset.requested;if(document.hidden||!visible.has('weather')||(reducedWeatherMotion()&&!weatherManual))v.pause()}).catch(()=>{delete v.dataset.requested;v.poster=a.stop});
   else delete v.dataset.requested;
 }
}
paint.weather=()=>{
 let c=live?.current,night=c?!c.is_day:D.weather%2===0,temp=c?Math.round(c.temperature_2m):night?18:20,w=c?.weather_code??(night?0:45),snow=(w>=71&&w<=77)||w===85||w===86,rain=w>=51&&!snow,start=c?live.hourly.time.findIndex(t=>t>=c.time):0,temps=c?live.hourly.temperature_2m.slice(start,start+24):[],prob=c?Math.max(...live.hourly.precipitation_probability.slice(start,start+6)):0;
 weatherScene=sceneFor(night,w,snow,rain);weatherManual=false;
 B.weather.innerHTML='<div class=line>'+btn('‹','location:-1')+btn(esc(D.place[D.weather]),'places')+'<button id=fetchWeather data-act="fetch">Live ↻</button>'+btn('›','location:1')+'</div><div class="scene pad"><video id="weatherMotion" muted playsinline preload="none" aria-hidden="true"></video><div class=wash></div><strong>'+temp+'°</strong><br>'+(snow?'Snow':rain?'Rain / storm':w>=45?'Fog':w>1?'Cloudy':night?'Clear night':'Clear sky')+'<br><small>'+(c?'Open-Meteo · '+esc(live.loc.country_code):'Sample scene')+'</small>'+(rain||snow?Array.from({length:27},(_,i)=>'<i class=flake style="left:'+i*3.7+'%;animation-delay:-'+i*.27+'s">'+(snow?'•':'╱')+'</i>').join(''):'')+'</div><small>'+(c?'Humidity '+c.relative_humidity_2m+'% · '+c.wind_speed_10m+' km/h · AQI '+(live.air?.us_aqi??'—')+' · UV '+(live.air?.uv_index??'—'):'Live ↻ for forecast, humidity, wind, AQI & UV')+'</small>'+(temps.length?'<div style="display:flex;height:30px;gap:3px;align-items:end">'+temps.map((x,i)=>'<div title="+'+(i+1)+'h · '+x+'°" style="flex:1;background:#83d9ea;border-radius:4px;height:'+(20+78*(x-Math.min(...temps))/(Math.max(...temps)-Math.min(...temps)||1))+'%"></div>').join('')+'</div><small>24h · Rain next 6h up to '+prob+'%</small>':'')+btn('↻ Replay scene','replay');
 let video=$('weatherMotion');if(video)video.poster=reducedWeatherMotion()?weatherMotionAssets[weatherScene].stop:weatherMotionAssets[weatherScene].start;
 videoState();

 if(prob>=70)flash('Rain likely · '+prob+'%')
};
A.replay=()=>{weatherManual=true;videoState(true)};
let sunPreview=null;
A.sun=()=>{sunPreview=sunPreview===null?6:sunPreview===6?12:sunPreview===12?17:sunPreview===17?22:null;paint.daylight()};
paint.daylight=()=>{
 let mins=s=>+s.slice(11,13)*60+Number(s.slice(14,16)),rise=live?mins(live.daily.sunrise[0]):360,set=live?mins(live.daily.sunset[0]):1080,now=sunPreview!==null?sunPreview*60:live?Math.floor((Date.now()/1000+live.utc_offset_seconds)%86400/60):new Date().getHours()*60+new Date().getMinutes(),p=(now-rise)/(set-rise),night=p<0||p>1,gold=p<.12||p>.86,fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),x=night?230:22+256*p,y=night?38:109-82*Math.sin(p*Math.PI);
 B.daylight.innerHTML='<div class=line><b>'+fmt(now)+' · '+(night?'Night':gold?'Golden light':'Daytime')+'</b>'+btn('Cycle sky','sun')+'</div><div class=scene id=sunLake style="background-image:var(--wall'+(night?1:gold?3:p<.5?2:4)+')">'+(night?'':'<canvas id=solar width=128 height=128 style="left:'+x/3+'%;top:'+y*.65+'%"></canvas>')+'</div><div class=line>↑ '+fmt(rise)+' <small>'+fmt(set-rise)+' daylight</small> ↓ '+fmt(set)+'</div><small>'+(sunPreview!==null?'Illustration':live?esc(live.loc.name):'Local sample · 06–18')+(!night?' · Sunset in '+fmt(set-now):'')+'</small>'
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

// Original memory challenge. Every round generates a new sequence.
const pulse={round:1,phase:'idle',seq:[],pos:0,lit:-1,lastTap:-1,token:0,timer:null,previous:''};
function newPulseSequence(length,previous='',random=Math.random){
 const result=[];
 for(let i=0;i<length;i++){
  const choices=Array.from({length:9},(_,n)=>n).filter(n=>n!==result[i-1]);
  result.push(choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]);
 }
 if(result.join(',')===previous){const blocked=[result.at(-2),result.at(-1)];result[result.length-1]=Array.from({length:9},(_,i)=>i).find(n=>!blocked.includes(n))}
 return result
}
function pulseStatus(){
 return ({idle:'Watch the pattern, then repeat it.',watch:'Watch the glowing tiles.',input:'Repeat the sequence in order.',miss:'Sequence missed. Try a fresh pattern.',clear:'Perfect! Ready for a harder round?',paused:'Paused. Replay when ready.',complete:'All ten rounds complete!'})[pulse.phase]
}
function paintPulse(){
 const active=document.activeElement?.dataset?.act||'',ready=pulse.phase==='input',len=pulse.seq.length||3,progress=pulse.phase==='clear'||pulse.phase==='complete'?len:pulse.pos;
 const label=({idle:'Start game',watch:'Restart',input:'Restart',paused:'Replay pattern',miss:'New game',clear:'Next round',complete:'Play again'})[pulse.phase];
 B.dice.innerHTML='<div class="line pulse-head"><b>Round '+String(pulse.round).padStart(2,'0')+' / 10</b><small>Best '+Math.max(0,Number(D.pulseBest)||0)+'</small></div><div class="pulse-status" role="status">'+pulseStatus()+'</div><div id="pulseGrid" aria-label="Pattern memory board">'+Array.from({length:9},(_,i)=>'<button type="button" data-act="pulseTap:'+i+'" aria-label="Tile '+(i+1)+'" class="pulse-tile'+(pulse.lit===i?' lit':'')+(pulse.lastTap===i&&ready?' tapped':'')+'" style="--pulse-h:'+([185,218,265,328,159,44,207,274,16][i])+'" '+(ready?'':'disabled')+'><span></span><small>'+(i+1)+'</small></button>').join('')+'</div><div class="pulse-meter" aria-label="'+progress+' of '+len+' correct">'+Array.from({length:len},(_,i)=>'<i class="'+(i<progress?'on':'')+'"></i>').join('')+'</div><div class="line pulse-controls"><small>'+(pulse.phase==='watch'?len+' signals':progress+' / '+len+' correct')+'</small>'+btn(label,'pulseStart','hot')+'</div>';
 if(active&&ready){const target=B.dice.querySelector('[data-act="'+active+'"]');target?.focus?.({preventScroll:true})}
}
paint.dice=paintPulse;
function cancelPulse(){clearTimeout(pulse.timer);pulse.timer=null;pulse.token++;pulse.lit=-1;pulse.lastTap=-1}
function pulseWatchStep(token,index){
 if(token!==pulse.token||pulse.phase!=='watch')return;
 if(document.hidden||cards.dice.hidden||$('sheet').open||!visible.has('dice')){pausePulse();return}
 if(index===pulse.seq.length){pulse.phase='input';pulse.lit=-1;pulse.pos=0;paintPulse();return}
 pulse.lit=pulse.seq[index];paintPulse();
 const hold=Math.max(310,630-pulse.round*25);
 pulse.timer=setTimeout(()=>{
  if(token!==pulse.token||pulse.phase!=='watch')return;
  pulse.lit=-1;paintPulse();pulse.timer=setTimeout(()=>pulseWatchStep(token,index+1),190)
 },hold)
}
function pausePulse(){
 if(pulse.phase!=='watch')return;
 cancelPulse();pulse.phase='paused';paintPulse()
}
A.pulseStart=()=>{
 const prior=pulse.phase;
 cancelPulse();
 if(prior==='clear')pulse.round=Math.min(10,pulse.round+1);
 else if(prior!=='paused')pulse.round=1;
 if(prior!=='paused'){
  pulse.seq=newPulseSequence(pulse.round+2,pulse.previous);
  pulse.previous=pulse.seq.join(',')
 }
 pulse.phase='watch';pulse.pos=0;paintPulse();
 const token=pulse.token;pulse.timer=setTimeout(()=>pulseWatchStep(token,0),350)
};
A.pulseTap=n=>{
 if(pulse.phase!=='input'||!Number.isInteger(+n)||+n<0||+n>8)return;
 const tile=+n;
 if(tile!==pulse.seq[pulse.pos]){cancelPulse();pulse.phase='miss';paintPulse();return}
 pulse.pos++;pulse.lastTap=tile;
 if(pulse.pos===pulse.seq.length){
  cancelPulse();pulse.phase=pulse.round===10?'complete':'clear';
  D.pulseBest=Math.max(Number(D.pulseBest)||0,pulse.round);save()
 }
 paintPulse()
};

let audioCtx,mic,analyser,bins,level=0,sim=false,browserSound=false,audible=false;
B.audio.innerHTML='<div class=line><div id=visualWrap><select id=visual>'+pick(['Galaxy','Liquid','Neon','Particles','Heartbeat','Classic'],D.profile)+'</select></div><input type=color id=hue value="'+(D.hue||'#a29cff')+'"><small id=source>Idle</small></div><canvas width=560 height=300 id=wave style="width:100%;height:154px"></canvas><div class=line><small>Sensitivity</small><input type=range min=1 max=6 id=sens value=3></div><div class=line>'+btn('Microphone','mic','hot')+btn('Demo','simulate')+btn('Tabs','browserSound')+btn('Stop','stop')+'</div><small>Mic measures local sound · Tabs show activity · No recording</small>';
$('visual').onchange=e=>{D.profile=e.target.value;save()};$('hue').onchange=e=>{D.hue=e.target.value;save()};
A.stop=()=>{mic?.getTracks().forEach(t=>t.stop());audioCtx?.close();audioCtx=mic=analyser=null;sim=false;browserSound=false;audible=false;$('source').textContent='Idle'};
A.simulate=()=>{A.stop();sim=true;$('source').textContent='Demo'};
let micToken=0;const stopMic=A.stop;A.stop=()=>{micToken++;stopMic()};A.mic=async()=>{A.stop();let token=micToken;try{audioCtx=new AudioContext();await audioCtx.resume();let stream=await navigator.mediaDevices.getUserMedia({audio:true});if(token!==micToken){stream.getTracks().forEach(t=>t.stop());return}mic=stream;analyser=audioCtx.createAnalyser();analyser.fftSize=256;bins=new Uint8Array(128);audioCtx.createMediaStreamSource(mic).connect(analyser);$('source').textContent='Mic on'}catch{A.stop();flash('Mic unavailable · try Demo')}};
async function pollSound(){if(!browserSound||document.hidden||!visible.has('audio'))return;try{if(!await chrome.permissions.contains({permissions:['tabs']})){browserSound=false;audible=false;return}const list=await chrome.tabs.query({audible:true});if(browserSound){audible=list.length>0;$('source').textContent=audible?'Tab audio · estimated':'Listening for tab audio'}}catch{audible=false}}
A.browserSound=async()=>{A.stop();try{if(!globalThis.chrome?.permissions||!await chrome.permissions.request({permissions:['tabs']}))throw Error();browserSound=true;await pollSound()}catch{flash('Tab audio unavailable · use microphone')}};
setInterval(pollSound,3000);
window.addEventListener('pagehide',A.stop);
let ctx=$('wave').getContext('2d');
function wave(t){ctx.drawn=true;
 if(analyser)analyser.getByteFrequencyData(bins);
 level+=(Math.min(1,(analyser?bins.reduce((a,b)=>a+b,0)/18000:sim?.4+.24*Math.sin(t*5):audible?.32+.14*Math.sin(t*6):0)*$('sens').value/3)-level)*.22;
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
const observer=new IntersectionObserver(entries=>{for(let e of entries){let id=e.target.dataset.widget;e.target.classList.toggle('off',!e.isIntersecting);if(e.isIntersecting)visible.add(id);else visible.delete(id);if(id==='weather')videoState();if(id==='dice'&&!e.isIntersecting)pausePulse();if(id==='moon'&&e.isIntersecting&&!moonRenderer)moonRenderer=MekLunarRenderer.globe($('luna'),moon)}});Object.values(cards).forEach(el=>observer.observe(el));

function frame(t){playFrame(t);atmosphere(t);if(!document.hidden&&t-last>(D.eco?180:42)){last=t;if(visible.has('audio')&&(sim||analyser||audible||!D.eco||level>.001||!ctx.drawn))wave(t/1000);if(spin&&visible.has('moon')&&t-mp>(D.eco?300:100)){mp=t;rot+=.025;moonRenderer?.draw(angle,rot)}}requestAnimationFrame(frame)}

A.autoWord=()=>{D.pauseWord=!D.pauseWord;repaint('phrases')};
setInterval(()=>{if(document.hidden||!visible.has('phrases')||D.pauseWord||$('sheet').open||B.phrases.matches(':hover'))return;wi=(wi+1)%words.length;flip=false;paint.phrases()},10000);

for(let id of Object.keys(paint))try{paint[id]()}catch(e){console.error(id,e);B[id].textContent='Unable to load '+id}
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('sleep',document.hidden);videoState();if(document.hidden)pausePulse()});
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
const creditFooter=document.createElement('footer');
creditFooter.className='mek-project-credit';
creditFooter.innerHTML='<a class="portfolio-credit" href="https://mek-khondakar.github.io/Emran-portfolio/" target="_blank" rel="noopener noreferrer">Developed by <strong>MD Emran Khondakar</strong></a><a class="mek-project-top" href="#top" aria-label="Back to top" title="Back to top">↑</a>';
grid.after(creditFooter);

const faces=["system-ui", "DM Sans", "Caveat", "Lora", "DM Mono", "Jost", "Nunito", "Playfair Display", "Space Grotesk", "Oswald", "Fraunces", "Raleway", "Poppins"];

// Original, hand-verified laser routing puzzles; no answer solver or automatic hints.
const stages=[{"n":5,"row":3,"mir":[15,0,4,6],"walls":[17,11],"relays":[1],"goal":14,"initial":2},{"n":5,"row":4,"mir":[21,16,15,0,19],"walls":[18,12,6],"relays":[5],"goal":3,"initial":8},{"n":5,"row":1,"mir":[5,20,23,18,16,19],"walls":[3,4,0],"relays":[17,22],"goal":1,"initial":60},{"n":5,"row":4,"mir":[22,17,18,3,2,0,24],"walls":[9,11,14],"relays":[8,21],"goal":12,"initial":39},{"n":6,"row":5,"mir":[33,27,28,34,35,0,26],"walls":[2,18,9,7],"relays":[29,32],"goal":23,"initial":113},{"n":6,"row":2,"mir":[12,0,1,25,26,20,17,30],"walls":[28,18,9,4],"relays":[7,13],"goal":22,"initial":127},{"n":6,"row":5,"mir":[35,11,10,28,26,14,7,24],"walls":[5,4,3,0,1],"relays":[17,22,34],"goal":15,"initial":253},{"n":6,"row":3,"mir":[18,12,13,7,8,32,34,16,24],"walls":[29,10,25,0,22],"relays":[14,33],"goal":28,"initial":511},{"n":6,"row":5,"mir":[35,5,0,24,28,22,21,14,7],"walls":[20,16,19,13,10],"relays":[29,31,33],"goal":9,"initial":309},{"n":6,"row":3,"mir":[20,2,5,35,34,28,27,15,1,31],"walls":[30,0,6,13],"relays":[4,8,17],"goal":16,"initial":43},{"n":6,"row":1,"mir":[6,12,13,25,24,30,34,28,9,15,11],"walls":[14,1,21,29],"relays":[19,31,33],"goal":26,"initial":1104},{"n":6,"row":1,"mir":[7,1,2,20,21,3,4,22,23,25,13],"walls":[32,33,29,27],"relays":[8,9,16],"goal":17,"initial":1403}];
let stage=Math.min(stages.length-1,Math.max(0,Math.floor(Number(D.laserStage)||0)));
const laser={mask:0,undo:[],shots:0,result:null,won:false};
function traceLaser(level,mask){
 const {n,row,mir,walls,relays,goal}=level;
 let x=-1,y=row,dx=1,dy=0,points=[[0,row+.5]],hits=new Set(),seen=new Set(),reason='exit',won=false;
 for(let k=0;k<n*n*4+1;k++){
  x+=dx;y+=dy;
  if(x<0||y<0||x>=n||y>=n){
   points.push([Math.max(0,Math.min(n,x+.5)),Math.max(0,Math.min(n,y+.5))]);break
  }
  let p=y*n+x,key=p+':'+dx+':'+dy;points.push([x+.5,y+.5]);
  if(seen.has(key)){reason='loop';break}seen.add(key);
  if(walls.includes(p)){reason='wall';break}
  if(relays.includes(p))hits.add(p);
  if(p===goal){won=hits.size===relays.length;reason=won?'win':'missing';break}
  let m=mir.indexOf(p);
  if(m>=0){let s=(mask>>>m)&1?1:-1;[dx,dy]=[s*dy,s*dx]}
 }
 return {points,hits:[...hits],reason,won}
}
function laserStatus(){
 const r=laser.result;
 if(laser.won)return stage===stages.length-1?'All 12 puzzles cleared!':'Connected! All relays lit.';
 if(laser.shots>=3)return 'No shots left. Reset to try again.';
 if(!r)return 'Rotate mirrors. Light ◇, then reach ◎.';
 if(r.reason==='missing')return 'Target reached. '+r.hits.length+'/'+stages[stage].relays.length+' relays lit.';
 if(r.reason==='wall')return 'Beam blocked by a wall.';
 if(r.reason==='loop')return 'Beam caught in a loop.';
 return 'Beam escaped the board.'
}
function puzzle(){
 const l=stages[stage],r=laser.result,locked=laser.won||laser.shots>=3,active=document.activeElement?.dataset?.act||'';
 const cells=Array.from({length:l.n*l.n},(_,p)=>{
  const m=l.mir.indexOf(p);
  if(m>=0){let slash=(laser.mask>>>m)&1?'╲':'╱';return '<button type="button" class="mirror" data-act="turnRay:'+p+'" aria-label="Mirror row '+(Math.floor(p/l.n)+1)+' column '+(p%l.n+1)+' '+(slash==='╲'?'backslash':'slash')+'" '+(locked?'disabled':'')+'><span>'+slash+'</span></button>'}
  if(l.goal===p)return '<span class="ray-target" aria-label="Target">◎</span>';
  if(l.walls.includes(p))return '<span class="ray-wall" aria-label="Wall">▦</span>';
  if(l.relays.includes(p))return '<span class="ray-relay '+(r?.hits.includes(p)?'charged':'')+'" aria-label="Relay">◇</span>';
  return '<span class="ray-empty" aria-hidden="true">·</span>'
 }).join('');
 const path=r?'<polyline points="'+r.points.map(p=>p.join(',')).join(' ')+'" stroke="'+(r.won?'#60f4bb':'#70e7ff')+'" stroke-width=".075" stroke-linecap="round" stroke-linejoin="round" fill="none"/>':'';
 const main=laser.won?(stage===stages.length-1?'Play again':'Next level'):laser.shots>=3?'Retry':'Test beam';
 const act=laser.won?'nextRay':laser.shots>=3?'startRay':'fireRay';
 B.game.innerHTML='<div class="line laser-head"><b>Level '+String(stage+1).padStart(2,'0')+' / '+stages.length+'</b><small>'+['Beginner','Intermediate','Advanced'][Math.min(2,Math.floor(stage/4))]+'</small></div><div id="laser" style="--cells:'+l.n+';--entry:'+((l.row+.5)/l.n*100)+'%">'+cells+'<i class="laser-source" aria-label="Laser emitter">▶</i><svg aria-hidden="true" viewBox="0 0 '+l.n+' '+l.n+'">'+path+'</svg></div><div class="line laser-stats"><small>Moves '+laser.undo.length+'</small><small>Shots '+(3-laser.shots)+' / 3</small><small>Relays '+(r?.hits.length||0)+' / '+l.relays.length+'</small></div><div class="laser-status" role="status">'+laserStatus()+'</div><div class="line laser-controls"><button data-act="backRay" '+(!laser.undo.length||locked?'disabled':'')+'>Undo</button>'+btn('Reset','startRay')+btn(main,act,'hot')+'</div>';
 if(active&&!locked){B.game.querySelector('[data-act="'+active+'"]')?.focus?.({preventScroll:true})}
}
A.turnRay=n=>{
 const i=stages[stage].mir.indexOf(+n);
 if(i<0||laser.won||laser.shots>=3)return;
 laser.undo.push(laser.mask);laser.mask^=1<<i;laser.result=null;puzzle()
};
A.backRay=()=>{if(!laser.undo.length||laser.won||laser.shots>=3)return;laser.mask=laser.undo.pop();laser.result=null;puzzle()};
A.startRay=()=>{laser.mask=stages[stage].initial;laser.undo=[];laser.shots=0;laser.result=null;laser.won=false;puzzle()};
A.fireRay=()=>{
 if(laser.won||laser.shots>=3)return;
 laser.shots++;laser.result=traceLaser(stages[stage],laser.mask);laser.won=laser.result.won;
 if(laser.won){D.laserBest=Math.max(Number(D.laserBest)||0,stage+1);save()}puzzle()
};
A.nextRay=()=>{if(!laser.won)return;stage=(stage+1)%stages.length;D.laserStage=stage;save();A.startRay()};
A.startRay();

function sphere(src,sun){
 const im=new Image(),surface=document.createElement('canvas');surface.width=768;surface.height=384;
 let tex;im.onload=()=>{let c=surface.getContext('2d');c.drawImage(im,0,0,768,384);tex=c.getImageData(0,0,768,384).data};im.src=src;
 let pts=[],buf;
 for(let i=0;i<16384;i++){
 let x=(i%128-63.5)/64,y=((i>>7)-63.5)/64,z=Math.sqrt(1-x*x-y*y);if(!z)continue;
 let u=Math.atan2(x,z)/6.283+.72,v=.5+Math.asin(y)/Math.PI;
 pts.push([4*i,Math.floor(u*768),Math.floor(v*384)*768,sun?.78+.45*z:.24+Math.max(0,z*.84-x*.53-y*.35),sun?0:105*(1-z)**3])
 }
 return (id,t)=>{let el=$(id);if(!el||!tex)return;let c=el.getContext('2d');buf??=c.createImageData(128,128);let d=buf.data,rot=Math.floor(t/(sun?145:72));
 for(let [i,u,v,l,r] of pts){let j=(v+(u+rot)%768)*4;d[i]=tex[j]*l+r*.34;d[i+1]=tex[j+1]*l+r*.8;d[i+2]=tex[j+2]*l+r*1.65;d[i+3]=255}
 c.putImageData(buf,0,0)}
}
const earthDraw=sphere('assets/unified-68bc53f9256c8ef6.jpg',false),sunDraw=sphere('assets/unified-995a1ccbee1d64bf.jpg',true);
let recentFrame=0;
function playFrame(t){
 let still=D.eco||matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(document.hidden||t-recentFrame<(still?700:72))return;
 recentFrame=t;
 if(visible.has('world'))earthDraw('labEarth',still?0:t);
 if(visible.has('daylight'))sunDraw('solar',still?0:t);
}

const apps=[{"category": "ai", "name": "ChatGPT", "url": "https://chatgpt.com/", "id": "id0", "src": "logos/default-0.png", "surface": "paper", "bgBase": ""}, {"category": "ai", "name": "Claude", "url": "https://claude.ai/", "id": "id1", "src": "assets/unified-d480b2092479f938.png", "surface": "clay", "bgBase": ""}, {"category": "ai", "name": "Gemini", "url": "https://gemini.google.com/", "id": "id2", "src": "logos/default-2.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "Perplexity", "url": "https://www.perplexity.ai/", "id": "id3", "src": "logos/default-3.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "Copilot", "url": "https://copilot.microsoft.com/", "id": "id4", "src": "logos/default-4.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "DeepSeek", "url": "https://chat.deepseek.com/", "id": "id5", "src": "logos/default-5.png", "surface": "paper", "bgBase": ""}, {"category": "ai", "name": "Grok", "url": "https://grok.com/", "id": "id6", "src": "logos/default-6.png", "surface": "", "bgBase": ""}, {"category": "ai", "name": "NotebookLM", "url": "https://notebooklm.google.com/", "id": "id7", "src": "logos/default-7.png", "surface": "paper", "bgBase": ""}, {"category": "daily", "name": "Gmail", "url": "https://mail.google.com/", "id": "id8", "src": "logos/default-8.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Drive", "url": "https://drive.google.com/", "id": "id9", "src": "logos/default-9.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Calendar", "url": "https://calendar.google.com/", "id": "id10", "src": "logos/default-10.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "Google Maps", "url": "https://maps.google.com/", "id": "id11", "src": "logos/default-11.png", "surface": "", "bgBase": ""}, {"category": "daily", "name": "WhatsApp", "url": "https://web.whatsapp.com/", "id": "id12", "src": "logos/default-12.png", "surface": "paper", "bgBase": ""}, {"category": "daily", "name": "Google Translate", "url": "https://translate.google.com/", "id": "id13", "src": "logos/default-13.png", "surface": "", "bgBase": ""}, {"category": "dev", "name": "GitHub", "url": "https://github.com/", "id": "id14", "src": "logos/default-14.png", "surface": "paper", "bgBase": ""}, {"category": "dev", "name": "Stack Overflow", "url": "https://stackoverflow.com/", "id": "id15", "src": "logos/default-15.png", "surface": "solid", "bgBase": "#ff5e00"}, {"category": "dev", "name": "MDN Web Docs", "url": "https://developer.mozilla.org/", "id": "id16", "src": "logos/default-16.png", "surface": "solid", "bgBase": "#15141a"}, {"category": "dev", "name": "CodePen", "url": "https://codepen.io/", "id": "id17", "src": "logos/default-17.png", "surface": "solid", "bgBase": "#181921"}, {"category": "dev", "name": "Vercel", "url": "https://vercel.com/", "id": "id18", "src": "logos/default-18.png", "surface": "solid", "bgBase": "#000000"}, {"category": "dev", "name": "Netlify", "url": "https://app.netlify.com/", "id": "id19", "src": "logos/default-19.png", "surface": "solid", "bgBase": "#131619"}, {"category": "study", "name": "Google Docs", "url": "https://docs.google.com/", "id": "id20", "src": "logos/default-20.png", "surface": "", "bgBase": ""}, {"category": "study", "name": "Google Sheets", "url": "https://sheets.google.com/", "id": "id21", "src": "logos/default-21.png", "surface": "", "bgBase": ""}, {"category": "study", "name": "Notion", "url": "https://www.notion.so/", "id": "id22", "src": "logos/default-22.png", "surface": "paper", "bgBase": ""}, {"category": "study", "name": "Canva", "url": "https://www.canva.com/", "id": "id23", "src": "assets/unified-31e21a8294cf546b.png", "surface": "lagoon", "bgBase": ""}, {"category": "study", "name": "W3Schools", "url": "https://www.w3schools.com/", "id": "id24", "src": "logos/default-24.png", "surface": "paper", "bgBase": ""}, {"category": "study", "name": "freeCodeCamp", "url": "https://www.freecodecamp.org/", "id": "id25", "src": "logos/default-25.png", "surface": "solid", "bgBase": "#0a0a23"}, {"category": "social", "name": "YouTube", "url": "https://www.youtube.com/", "id": "id26", "src": "logos/default-26.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "LinkedIn", "url": "https://www.linkedin.com/", "id": "id27", "src": "logos/default-33.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Facebook", "url": "https://www.facebook.com/", "id": "id28", "src": "logos/default-28.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Instagram", "url": "https://www.instagram.com/", "id": "id29", "src": "logos/default-29.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Messenger", "url": "https://www.messenger.com/", "id": "id30", "src": "logos/default-30.png", "surface": "", "bgBase": ""}, {"category": "social", "name": "Spotify", "url": "https://open.spotify.com/", "id": "id31", "src": "logos/default-31.png", "surface": "", "bgBase": ""}, {"category": "personal", "name": "GitHub profile settings", "url": "https://github.com/settings/profile", "id": "id32", "src": "logos/default-14.png", "surface": "paper", "bgBase": ""}, {"category": "personal", "name": "LinkedIn network", "url": "https://www.linkedin.com/mynetwork/", "id": "id33", "src": "logos/default-33.png", "surface": "", "bgBase": ""}],shapeDefs=[["rounded","Rounded square"],["circle","Circle"],["hexagon","Hexagon"],["triangle","Triangle"],["bloom","Bloom"],["shield","Shield"],["pebble","Pebble"],["diamond","Diamond"],["leaf","Leaf"],["clover","Clover"],["arch","Arch"],["seal","Seal"]];
const cats={daily:['⌂','Daily essentials','দৈনন্দিন অ্যাপ','#8ff2e7'],ai:['✦','AI tools','এআই টুলস','#c8a1ff'],dev:['‹/›','Developer tools','ডেভেলপার','#8bbaff'],study:['✎','Study & productivity','পড়াশোনা','#ffcc8f'],social:['♫','Social & entertainment','বিনোদন','#fea4d6'],personal:['◉','Personal','ব্যক্তিগত','#9beaba'],all:['▦','All links','সব লিংক','#aaaaff']};
let cfg={cat:'daily',shapes:{},single:{},custom:[],lang:'en',clock:'Classic',seconds:true,engine:'Google',recent:[],size:56,h24:false},draft,classicPreviewCat=null;
try{const saved=MekUpgrade.read(localStorage,'mekfull-preview');if(saved)Object.assign(cfg,MekUpgrade.cfg(saved))}catch{};for(const c of cfg.customCategories||[])if(!Object.hasOwn(cats,c.id))cats[c.id]=['◇',c.name,c.name,'#a6e8ce'];if(!Object.hasOwn(cats,cfg.cat))cfg.cat='daily';window.mekCalendarChanged=v=>cfg.calendarType=v;
function persist(){try{localStorage.setItem('mekfull-preview',JSON.stringify(cfg))}catch{flash('Storage unavailable')}}
const lang=()=>cfg.lang==='bn',T=(en,bd)=>lang()?bd:en,allApps=(c=cfg)=> (c.replaceDefaults?c.custom:apps.concat(c.custom)).map(x=>{const original=apps.find(a=>a.url===x.url);return original?{...original,...x}:x});
function address(v){try{let a=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);if(!['http:','https:'].includes(a.protocol)||!a.hostname.includes('.')||a.username||a.password)return;return a.href}catch{}}

let pref={ui:'DM Sans',greet:'Inherit',date:'Inherit',clock:'Inherit',wall:0,fx:'Off',person:''};
try{const saved=MekUpgrade.read(localStorage,'mek-looks');if(saved)Object.assign(pref,MekUpgrade.pref(saved))}catch{}
const wallNames=['Original','Midnight lake','Tea valley','Amber river','Coral bay','Sunrise','Sunset','Midnight','Aurora','Rainy sky','Ocean','Forest'];
const root=document.documentElement;
function hero(appearance=pref){
 const pref=appearance;let d=new Date(),hour=d.getHours();$('heroTime').textContent=d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).replace(/ (AM|PM)$/,'');
 $('greeting').textContent='Good '+(hour<5?'night':hour<12?'morning':hour<17?'afternoon':'evening')+(pref.person?', '+pref.person:'');
 $('stamp').textContent=d.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'});clockFace(pref)
}
const walls=()=>pref.custom?[...wallNames,'My photo']:wallNames;
function applyLooks(appearance=pref){
 const pref=appearance;for(let key of ['ui','greet','date','clock'])root.style.setProperty('--'+key,pref[key]==='Inherit'?'var(--ui)':pref[key]);
 $('scenery').style.backgroundImage=pref.wall===12?'url("'+pref.custom+'")':'var(--wall'+pref.wall+')';
 hero(pref);syncFX(pref)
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
 let reader=new FileReader;reader.onload=()=>{if(!snapshot||!$('sheet').open||commit)return;pref.custom=reader.result;A.wall(12)};reader.readAsDataURL(file)}
}
A.wall=n=>{pref.wall=Number(n);applyLooks();looks()};
A.saveLooks=()=>{try{localStorage.setItem('mek-looks',JSON.stringify(pref))}catch{return $('uploadHint').textContent='Storage full. Try a smaller photo.'}commit=true;close();if(pref.fx==='Auto')A.fetch()};
$('sheet').addEventListener('close',()=>{if(snapshot){if(!commit){pref=snapshot;applyLooks()}snapshot=null}});
$('looks').onclick=looks;
let effect='',atoms=[],weatherTime=0;
const sky=$('atmos'),brush=sky.getContext('2d');
function fitSky(){sky.width=Math.min(innerWidth,1600);sky.height=Math.round(sky.width*innerHeight/innerWidth);atoms=Array.from({length:Math.min(145,Math.ceil(sky.width/9))},()=>[Math.random()*sky.width,Math.random()*sky.height,Math.random()+.45])}
function syncFX(appearance=pref){
 const pref=appearance;const v=live?.current,w=v?.weather_code??0,t=v?.temperature_2m;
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
window.addEventListener('resize',fitSky);if(typeof MekClassicSettings==='undefined')applyLooks();setInterval(hero,1000);
if(navigator.onLine!==false)A.fetch();setInterval(()=>{if(!document.hidden&&navigator.onLine!==false)A.fetch()},900000);window.addEventListener('online',()=>A.fetch());

function showDock(){
 $('dock').innerHTML=Object.entries(cats).map(([k,v])=>'<button data-key="'+k+'" aria-pressed="'+(k===cfg.cat)+'" style="--tag:'+v[3]+'"><i>'+v[0]+'</i>'+esc(T(v[1],v[2]))+'</button>').join('');
 $('dock').onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg.cat=b.dataset.key;persist();$('appFilter').value='';for(let x of $('dock').children)x.setAttribute('aria-pressed',String(x===b));drawApps(b)};
 drawApps()
}
function drawApps(origin){
 const box=$('rack'),text=$('appFilter').value.trim().toLowerCase(),c=draft||cfg;
 box.style.setProperty('--diam',c.size+'px');box.replaceChildren();const current=classicPreviewCat||cfg.cat;
 for(let x of allApps(c)){
 if((current!=='all'&&x.category!==current)||!x.name.toLowerCase().includes(text))continue;
 let a=document.createElement('a');a.href=x.url;a.target=cfg.openMode==='same'?'_self':'_blank';a.rel='noopener noreferrer';a.title=x.name;
 let icon=document.createElement('span');icon.className='app-icon';icon.dataset.shape=c.single[x.id]||c.shapes[x.category]||'rounded';
 if(x.src){icon.classList.add('logo-ready');if(x.surface)icon.dataset.surface=x.surface;if(x.bgBase)icon.style.setProperty('--brand-base',x.bgBase);let img=document.createElement('img');img.className='app-logo';img.alt='';img.src=x.src;icon.append(img)}
 else{icon.textContent=x.name.slice(0,2);icon.style.background='#536397'}
 a.append(icon,document.createTextNode(x.name));box.append(a)
 }
 if(!box.children.length)box.textContent=T('No shortcuts found','কোনো শর্টকাট পাওয়া যায়নি');
 if(!origin||D.eco||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 let r=origin.getBoundingClientRect();
 const positions=[...box.children].map(a=>a.getBoundingClientRect());
 [...box.children].forEach((a,i)=>{let b=positions[i],x=r.x+r.width/2-b.x-b.width/2,y=r.y+r.height/2-b.y-b.height/2;a.animate([{transform:'translate('+x+'px,'+y+'px) scale(.08)',opacity:0},{transform:'translate('+x*.48+'px,'+(y*.3-22)+'px) scale(.72)',opacity:.94,offset:.48},{transform:'none',opacity:1}],{duration:640*({slow:1.35,fast:.7}[cfg.motionSpeed]||1),delay:Math.min(i,12)*41*({slow:1.35,fast:.7}[cfg.motionSpeed]||1),fill:'backwards',easing:'cubic-bezier(.21,.72,.22,1)'})})
}
$('appFilter').oninput=()=>drawApps();
const engines={Google:'https://www.google.com/search?q=',Bing:'https://www.bing.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',YouTube:'https://www.youtube.com/results?search_query='};
$('provider').value=cfg.engine;$('provider').onchange=e=>{cfg.engine=e.target.value;persist()};
$('bar').onsubmit=e=>{e.preventDefault();let v=$('query').value.trim();if(!v)return;let direct=!/\s/.test(v)&&address(v);if(!direct){cfg.recent=[v,...cfg.recent.filter(x=>x!==v)].slice(0,12);persist()}$('suggestions').replaceChildren();window.open(direct||engines[cfg.engine]+encodeURIComponent(v),cfg.openMode==='same'?'_self':'_blank','noopener,noreferrer')};
function suggest(){
 let v=$('query').value.trim().toLowerCase(),list=$('suggestions');list.replaceChildren();
 function row(label,action){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;list.append(b)}
 for(let q of cfg.recent.filter(x=>x.toLowerCase().includes(v)).slice(0,5))row('↺　'+q,()=>{$('query').value=q;$('bar').requestSubmit()});
 for(let a of allApps().filter(x=>x.name.toLowerCase().includes(v)).slice(0,4))row('↗　'+a.name,()=>{window.open(a.url,cfg.openMode==='same'?'_self':'_blank','noopener,noreferrer');list.replaceChildren()});
 if(cfg.recent.length)row(T('Clear search history','সার্চ ইতিহাস মুছুন'),()=>{cfg.recent=[];persist();suggest()})
}
$('query').onfocus=$('query').oninput=suggest;document.addEventListener('pointerdown',e=>{if(!$('bar').contains(e.target))$('suggestions').replaceChildren()});
$('bar').onkeydown=e=>{const list=$('suggestions'),items=[...list.children];if(e.key==='Escape'){$('query').focus();list.replaceChildren()}else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&items.length){e.preventDefault();const current=items.indexOf(document.activeElement);items[(current+(e.key==='ArrowDown'?1:current<0?items.length:-1)+items.length)%items.length]?.focus()}};

function statusNet(){$('net').classList.toggle('down',!navigator.onLine);$('net').textContent=navigator.onLine?T('Online','অনলাইন'):T('Offline','অফলাইন')}
window.addEventListener('online',statusNet);window.addEventListener('offline',statusNet);
function clockFace(appearance=pref){
 const pref=appearance;const d=new Date(),h=d.getHours(),num=n=>numeral(String(n).padStart(2,'0')),bits=[num(cfg.h24?h:h%12||12),num(d.getMinutes())];if(cfg.seconds)bits.push(num(d.getSeconds()));
 const t=$('heroTime');t.className=cfg.clock.toLowerCase();
 t.innerHTML=cfg.clock==='Analog'?'<div id=hand>'+[h*30+d.getMinutes()/2,d.getMinutes()*6,d.getSeconds()*6].slice(0,cfg.seconds?3:2).map((n,i)=>'<i style="height:'+([29,39,43][i])+'%;transform:rotate('+n+'deg)"></i>').join('')+'</div>':cfg.clock==='Tiles'?bits.map(n=>'<b>'+n+'</b>').join(''):bits.join(':');
 if(lang())$('greeting').textContent=(h<5?'শুভ রাত্রি':h<12?'সুপ্রভাত':h<16?'শুভ দুপুর':h<18?'শুভ বিকেল':'শুভ সন্ধ্যা')+(pref.person?', '+pref.person:'');
 let loc=langLocale();$('stamp').innerHTML=[d.toLocaleDateString(loc,{dateStyle:'full'}),MekStudio.calendarLabel(d,'bangla',loc,true),MekStudio.calendarLabel(d,'islamic-civil',loc,true)].map(x=>'<span>'+esc(x)+'</span>').join('')
}
function refreshUI(initial=false){
 localeCode=cfg.lang;document.documentElement.lang=cfg.lang;state.settings.clockFormat=cfg.h24?'24':'12';
 $('query').placeholder=T('Search the web or enter a URL','ওয়েবে খুঁজুন অথবা URL লিখুন');$('appFilter').placeholder=T('⌕  Find a shortcut','⌕  শর্টকাট খুঁজুন');
 $('looks').textContent=T('✦ Appearance','✦ সাজসজ্জা');$('options').textContent=T('⚙ Layout','⚙ বিন্যাস');
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));for(const [key,attr] of [['placeholder','placeholder'],['aria-label','aria-label'],['title','title']])document.querySelectorAll('[data-i18n-'+key+']').forEach(el=>el.setAttribute(attr,tr(el.getAttribute('data-i18n-'+key))));
 const titles=['আবহাওয়া','অডিও অরবিট','কাজ','ফোকাস সেশন','দ্রুত নোট','ক্যালেন্ডার','বিশ্বঘড়ি','দিনের আলো','চাঁদের দশা','কাউন্টডাউন','কাজের হিসাব','ভাষা শিক্ষা','প্যাটার্ন পালস','রিমাইন্ডার','লেজার লজিক'];
 Object.keys(names).forEach((id,i)=>{if(B[id])cards[id].querySelector('header b').lastChild.textContent=T(names[id].slice(2),titles[i])});
 statusNet();if(!initial)hero();showDock();document.dispatchEvent(new Event('mek-language'))
}
A.open=id=>{if(id==='trial'){close();$('trial').click()}else if(id==='layout')$('options').click();else if(id==='looks')looks();else A[id]()};
A.identity=()=>{panel('Language & clock','<label>Language<select id=langPick><option value=en>English</option><option value=bn>বাংলা</option></select></label><label>Clock<select id=facePick>'+pick(['Classic','Bold','Mono','Serif','Rounded','Split','Glow','Outline','Italic','Tiles','Analog'],cfg.clock)+'</select></label><label>24-hour<input type=checkbox id=military '+(cfg.h24?'checked':'')+'></label><label>Open links<select id=openMode><option value=new>New tab</option><option value=same>Current tab</option></select></label><label>Seconds<input type=checkbox id=secs '+(cfg.seconds?'checked':'')+'></label>'+btn(T('Save changes','সেভ করুন'),'setLang','hot'));$('langPick').value=cfg.lang;$('openMode').value=cfg.openMode||'new'};
A.setLang=()=>{Object.assign(cfg,{lang:$('langPick').value,clock:$('facePick').value,h24:$('military').checked,seconds:$('secs').checked,openMode:$('openMode').value});persist();close();refreshUI()};
A.addLink=()=>panel('Personal shortcut','<input id=titleLink placeholder="Name" maxlength=38><input id=urlLink placeholder="https://"><small id=linkError></small>'+btn('Save shortcut','storeLink','hot'));
A.storeLink=()=>{let name=$('titleLink').value.trim(),url=address($('urlLink').value.trim());if(!name||!url)return $('linkError').textContent='Enter a name and a valid web address';cfg.custom.push({id:uid(),name,url,category:'personal'});cfg.cat='personal';$('appFilter').value='';persist();close();showDock()};
let restoreCat;
A.shapeHub=()=>{
 restoreCat=cfg.cat;draft=JSON.parse(JSON.stringify(cfg));if(cfg.cat==='all')cfg.cat='daily';
 panel(T('Shortcut shapes','শর্টকাটের আকৃতি'),'<select id=catPick>'+Object.keys(cats).filter(k=>k!=='all').map(k=>'<option value="'+k+'">'+esc(cats[k][lang()?2:1])+'</option>').join('')+'</select><select id=onlyApp></select><div id=samples class=shapeList></div><label>Size<input id=sizePick type=range min=42 max=68 value="'+cfg.size+'"></label>'+btn(T('Save changes','সেভ করুন'),'keepShape','hot'));
 $('catPick').value=cfg.cat;
 $('catPick').onchange=()=>{cfg.cat=$('catPick').value;$('onlyApp').innerHTML='<option value="">'+T('Category default','ক্যাটাগরির সব অ্যাপ')+'</option>'+allApps().filter(x=>x.category===cfg.cat).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');showDock();samples()};
 $('onlyApp').onchange=samples;$('sizePick').oninput=e=>{draft.size=Number(e.target.value);drawApps()};$('catPick').onchange()
};
function samples(){const id=$('onlyApp').value,selected=draft.single[id]||draft.shapes[cfg.cat]||'rounded';$('samples').innerHTML=shapeDefs.map(([k,name])=>btn('<span class=shape-sample data-shape="'+k+'"></span>'+tr(name),'chooseShape:'+k,k===selected?'active':'')).join('')+(id?btn('Inherit','chooseShape:auto'):'')}
A.chooseShape=k=>{const id=$('onlyApp').value;if(id){if(k==='auto')delete draft.single[id];else draft.single[id]=k}else draft.shapes[cfg.cat]=k;drawApps();samples()};
A.keepShape=()=>{cfg.cat=restoreCat;Object.assign(cfg,{shapes:draft.shapes,single:draft.single,size:draft.size});draft=null;persist();close();showDock()};
$('sheet').addEventListener('close',()=>{$('sheet').classList.remove('drawer');if(draft){draft=null;cfg.cat=restoreCat;showDock()}});
refreshUI(true);
function effectiveLight(c=cfg){return c.themeMode==='system'?matchMedia('(prefers-color-scheme: light)').matches:c.themeMode?c.themeMode==='light':!!c.light}
function setTheme(c=cfg){const light=effectiveLight(c);document.documentElement.dataset.theme=light?'light':'dark';document.documentElement.dataset.classicTheme=c.themeMode||'dark';document.body.classList.toggle('light',light);const title=T(light?'Switch to dark mode':'Switch to light mode',light?'নাইট মোড চালু করুন':'লাইট মোড চালু করুন');$('themeOrb').textContent=light?'☀':'☾';$('toneSwitch').setAttribute('aria-pressed',String(light));$('toneSwitch').setAttribute('aria-label',title);$('toneSwitch').title=title}
$('toneSwitch').onclick=()=>{cfg.light=!effectiveLight();cfg.themeMode=cfg.light?'light':'dark';setTheme();persist()};if(typeof MekClassicSettings==='undefined')setTheme();
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if(cfg.themeMode==='system'&&!draft)setTheme()});
function arrange(){
 const order=[...new Set([...(cfg.order||[]),...Object.keys(cards)])];
 for(let k of order)if(cards[k])grid.append(cards[k])
}
arrange();
A.arrange=()=>{let order=cfg.order||Object.keys(cards);panel('Arrange widgets',order.map((id,i)=>'<div class=orderRow><span>'+names[id]+'</span>'+btn('↑','shift:'+i+':-1')+btn('↓','shift:'+i+':1')+'</div>').join('')+btn('Reset order','orderReset'))};
A.shift=(i,delta)=>{let a=cfg.order||Object.keys(cards),j=Number(i)+Number(delta);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];cfg.order=a;let y=$('sheet').scrollTop;persist();arrange();A.arrange();$('sheet').scrollTop=y};
A.orderReset=()=>{cfg.order=Object.keys(cards);arrange();persist();A.arrange()};


A.manageLinks=()=>{panel(T('Manage shortcuts','শর্টকাট পরিচালনা'),btn('＋ Add shortcut','addLink','hot')+btn('＋ New category','newCategory')+'<div class="manage-list">'+allApps().map((a,i)=>'<div class="orderRow"><span>'+esc(a.name)+'</span>'+btn('Edit','editLink:'+i)+btn('Remove','removeLink:'+i)+'</div>').join('')+'</div>')};
const categoryOptions=()=>Object.keys(cats).filter(k=>k!=='all').map(k=>'<option value="'+k+'">'+esc(T(cats[k][1],cats[k][2]))+'</option>').join('');
function editable(){if(!cfg.replaceDefaults){cfg.custom=allApps().map(({id,name,url,category})=>({id,name,url,category}));cfg.replaceDefaults=true}}
A.addLink=()=>{panel('Add shortcut','<input id=titleLink placeholder="Name" maxlength=40><input id=urlLink placeholder="https://"><label>Category<select id=catLink>'+categoryOptions()+'</select></label><small id=linkError></small>'+btn('Save shortcut','storeLink','hot'));$('catLink').value=cfg.cat==='all'?'personal':cfg.cat};
A.editLink=i=>{let a=allApps()[Number(i)];if(!a)return;A.addLink();$('titleLink').value=a.name;$('urlLink').value=a.url;$('catLink').value=a.category;const b=$('pane').querySelector('[data-act=storeLink]');b.dataset.act='storeLink:'+i};
A.storeLink=i=>{let name=$('titleLink').value.trim(),url=address($('urlLink').value.trim());if(!name||!url)return $('linkError').textContent='Enter a name and a valid web address';editable();let category=$('catLink').value;if(i!==undefined&&cfg.custom[Number(i)])Object.assign(cfg.custom[Number(i)],{name,url,category});else cfg.custom.push({id:uid(),name,url,category});cfg.cat=category;persist();$('appFilter').value='';showDock();A.manageLinks()};
A.removeLink=i=>{if(!confirm('Remove this shortcut?'))return;editable();cfg.custom.splice(Number(i),1);persist();showDock();A.manageLinks()};
A.newCategory=()=>panel('New category','<input id=catName maxlength=32 placeholder="Category name">'+btn('Add category','saveCategory','hot'));
A.saveCategory=()=>{let name=$('catName').value.trim();if(!name)return;const id='custom-'+uid();cfg.customCategories=[...(cfg.customCategories||[]),{id,name}];cats[id]=['◇',name,name,'#a6e8ce'];cfg.cat=id;persist();showDock();A.manageLinks()};
A.backup=()=>{panel(T('Backup & restore','ব্যাকআপ ও রিস্টোর'),btn('Export all data','exportAll','hot')+'<label class=upload>Import backup<input id=importAll type=file accept=".json,application/json" hidden></label><small>Restores settings and workspace data. Export your current data first.</small>'+btn('Save settings to Chrome Sync','syncSave')+btn('Restore from Chrome Sync','syncRestore'));$('importAll').onchange=async e=>{try{let f=e.target.files[0];if(!f||f.size>8000000)throw Error('Invalid file');let raw=JSON.parse(await f.text());let data=raw.format==='mek-space-unified'?MekUpgrade.validated(raw):MekUpgrade.old(localStorage,raw.data?.dashboard||raw,raw.data?.widgets?.widgets,raw.data?.widgets?.calendar,raw.data?.widgets?.journey,raw.data?.widgets?.city);if(!Object.keys(data).length)throw Error('Invalid backup');if(confirm('Restore this backup and reload MEK Space?')){MekUpgrade.restore(localStorage,data);location.reload()}}catch{flash('Backup could not be restored. Current data retained.')}}};
A.exportAll=()=>download(JSON.stringify(MekUpgrade.backup(localStorage),null,2),'MEK-Space-backup.json');
A.syncSave=async()=>{try{if(!chrome.storage?.sync)throw Error();const parts=MekStudio.chunks(MekUpgrade.backup(localStorage,true));let old=await chrome.storage.sync.get(null),items=Object.fromEntries(parts.map((p,i)=>['mek-unified-sync-'+i,p]));items['mek-unified-sync-count']=parts.length;await chrome.storage.sync.set(items);const stale=Object.keys(old).filter(k=>/^mek-unified-sync-\d+$/.test(k)&&!Object.hasOwn(items,k));if(stale.length)await chrome.storage.sync.remove(stale);flash('Sync backup saved (custom photo excluded)')}catch{flash('Sync unavailable or backup too large · use Export')}};
A.syncRestore=async()=>{try{let all=await chrome.storage.sync.get(null),n=all['mek-unified-sync-count'];if(!Number.isInteger(n)||n<1||n>30)throw Error();let data=MekUpgrade.validated(JSON.parse(Array.from({length:n},(_,i)=>all['mek-unified-sync-'+i]).join('')));if(confirm('Restore Chrome Sync backup?')){MekUpgrade.restore(localStorage,data);location.reload()}}catch{flash('No valid Chrome Sync backup found')}};
const welcome=$('welcomeDialog');
if(welcome){const done=()=>{try{localStorage.setItem('mek-unified-welcome','true')}catch{}welcome.close()};$('welcomeSkip').onclick=done;$('welcomeClose').onclick=done;$('welcomeForm').onsubmit=e=>{e.preventDefault();const name=$('welcomeName'),language=$('welcomeLanguage');if(name)pref.person=name.value.trim();if($('welcomeLayout')?.value==='minimal'){D.mini=true;layout();save()}if(language)cfg.lang=language.value==='bn'?'bn':'en';try{localStorage.setItem('mek-looks',JSON.stringify(pref));persist()}catch{}refreshUI();done()};if(location.protocol==='chrome-extension:'&&!MekUpgrade.read(localStorage,'mek-unified-welcome'))welcome.showModal()}

// Attach the original Classic settings to THIS dashboard's data. No second view, and no shadow settings store.
function classicCategories(){return Object.fromEntries(Object.entries(cats).map(([k,v])=>[k,T(v[1],v[2])]))}
function classicVisual(c=cfg,p=pref){
 const palette={lavender:'#c6b6ff',mint:'#86dec5',sky:'#a9d6ff',peach:'#f2bc8e',rose:'#efa5c7',gold:'#ffdb9b'};
 root.style.setProperty('--accent',palette[c.accent]||(c.themeMode==='ocean'?'#a8ddff':''));
 root.style.setProperty('--classic-rack-gap',(Number.isFinite(+c.spacing)?Math.max(6,Math.min(24,+c.spacing)):12)+'px');
 root.style.setProperty('--classic-card-opacity',Math.max(55,Math.min(95,Number(c.opacity)||95))+'%');
 root.dataset.classicGlass=String(c.opacity!==undefined&&+c.opacity!==95);
 setTheme(c);applyLooks(p);
}
async function configureTabAudio(enabled){if(!enabled){browserSound=false;audible=false;if(!mic&&!sim)$('source').textContent='Idle';return}try{if(!globalThis.chrome?.permissions||!await chrome.permissions.contains({permissions:['tabs']}))return;if(!mic&&!sim){browserSound=true;await pollSound()}}catch{}}
const classicRestore=raw=>{let data=raw.format==='mek-space-unified'?MekUpgrade.validated(raw):MekUpgrade.old(localStorage,raw.data?.dashboard||raw,raw.data?.widgets?.widgets,raw.data?.widgets?.calendar,raw.data?.widgets?.journey,raw.data?.widgets?.city);if(!Object.keys(data).length)throw Error('Invalid backup');if(confirm('Restore this backup and reload MEK Space?')){MekUpgrade.restore(localStorage,data);location.reload()}};
if(typeof MekClassicSettings!=='undefined'){
 layoutPreset=cfg.layoutMode||'standard';layout();classicVisual();configureTabAudio(!!cfg.audioTabs);
 MekClassicSettings.create({
  tr,esc,uid,url:v=>address(String(v||'').trim()),faces,wallNames,logo:a=>apps.find(x=>x.url===a.url),
  snapshot:()=>({cfg,pref,apps:allApps(),categories:classicCategories(),widgets:Object.fromEntries(Object.entries(names).map(([k,v])=>[k,v.slice(2)])),hide:D.hide,mini:D.mini,eco:D.eco}),
  preview:(d,category)=>{draft=d.cfg;classicPreviewCat=category||classicPreviewCat;classicVisual(d.cfg,d.pref);drawApps()},
  cancel:()=>{draft=null;classicPreviewCat=null;classicVisual();drawApps()},
  apply:d=>{
   const next=MekUpgrade.cfg({...d.cfg,recent:cfg.recent,engine:cfg.engine,calendarType:cfg.calendarType||'gregory'}),appearance=MekUpgrade.pref(d.pref),widgets={...D,hide:[...d.hide],mini:!!d.mini,eco:!!d.eco};
   // Use the same rollback-aware writer as backups. Do not overwrite timer, notes or other live widget data with a stale draft.
   MekUpgrade.restore(localStorage,{'mekfull-preview':next,'mek-looks':appearance,'mekLab14':widgets});
   cfg=next;pref=appearance;D=widgets;draft=null;classicPreviewCat=null;
   for(const k of Object.keys(cats))if(k.startsWith('custom-'))delete cats[k];
   for(const c of cfg.customCategories||[])if(!Object.hasOwn(cats,c.id))cats[c.id]=['◇',c.name,c.name,'#a6e8ce'];
   if(!Object.hasOwn(cats,cfg.cat))cfg.cat='daily';
   layoutPreset=cfg.layoutMode||'standard';layout();arrange();A.page(page);classicVisual();refreshUI();configureTabAudio(!!cfg.audioTabs);
   if(pref.fx==='Auto'&&navigator.onLine!==false)A.fetch();
  },
  welcome:()=>{$('welcomeName').value=pref.person;$('welcomeLanguage').value=cfg.lang;welcome.showModal()},
  focusDemo:()=>$('trial').click(),exportAll:A.exportAll,syncSave:A.syncSave,syncRestore:A.syncRestore,importBackup:classicRestore,download,flash
 });
}
grid.dataset.boot='ready';
globalThis.performance?.mark?.('mek-dashboard-ready');
syncReminders();

})();
