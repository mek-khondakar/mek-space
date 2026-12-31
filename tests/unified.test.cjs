const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');const root=path.resolve(__dirname,'..');process.chdir(root);
let refs={},errors=[],get=id=>refs[id]??=elem(),time=Date.now();
function elem(){return {lastChild:{},dataset:{},value:'',style:{setProperty(){}},firstElementChild:{style:{}},classList:{add(){},remove(){},toggle(){}},closest(){return this},contains(){return false},children:[],content:{querySelectorAll:()=>[]},getBoundingClientRect:()=>({top:10}),querySelector:s=>get(s.replace('#','')),querySelectorAll:s=>s==='.row'?[elem()]:s==='nav button'?[elem(),elem(),elem()]:[],getContext:()=>({}),showModal(){this.open=true},close(){this.open=false},scrollIntoView(){},play:()=>Promise.resolve(),pause(){},animate(){},after(){},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(){},removeAttribute(){},addEventListener(name,fn){this[name+"Event"]=fn}}}
global.location={protocol:'file:',reload(){}};global.document=elem();document.createElement=elem;document.getElementById=get;document.body=elem();global.window=global;global.addEventListener=()=>{};let timerId=0,scheduled=new Map();global.setInterval=global.requestAnimationFrame=()=>{};global.setTimeout=(fn)=>{scheduled.set(++timerId,fn);return timerId};global.clearTimeout=id=>scheduled.delete(id);global.matchMedia=()=>({matches:false});global.IntersectionObserver=class{observe(){}};global.innerHeight=800;const stored=new Map();global.localStorage={getItem(k){return stored.get(k)??null},setItem(k,v){stored.set(k,v)},removeItem(k){stored.delete(k)}};global.confirm=()=>true;Object.defineProperty(global.navigator,'onLine',{value:false,configurable:true});const err=console.error;console.error=(...x)=>{errors.push(x);err(...x)};
let mockVideo={dataset:{},paused:true,ended:false,currentTime:0,poster:'',src:'',playbackRate:1,playCount:0,pauseCount:0,play(){this.paused=false;this.ended=false;this.playCount++;return Promise.resolve()},pause(){this.paused=true;this.pauseCount++},getAttribute(name){return this[name]||null},removeAttribute(name){this[name]=''},load(){this.paused=true;this.currentTime=0}};
refs.weatherMotion=mockVideo;
const requestedClips=[];
document.head={append(script){requestedClips.push(script.src);script.remove=()=>{};vm.runInNewContext(fs.readFileSync(script.src,'utf8'),{document:{currentScript:script}});script.onload()}};

get('.widgets').querySelector=s=>s.includes('calendar')?get('calendar-card'):null;Object.defineProperty(Object.prototype,'lastElementChild',{get(){return this.mainNode??=elem()},configurable:true});
let actualCanvas;try{if(!process.env.MEK_FAKE_CANVAS)actualCanvas=require('@napi-rs/canvas')}catch{};const gradient={addColorStop(){}};const fakeContext=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,getImageData:()=>({data:new Uint8ClampedArray(768*384*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{})});const createCanvas=actualCanvas?.createCanvas||((w,h)=>({width:w,height:h,getContext:()=>fakeContext}));global.innerWidth=1280;document.documentElement=elem();const buffers={};for(let k of ["skyway","wave","atmos"]){let surface=buffers[k]=createCanvas(660,390);get(k).getContext=()=>surface.getContext("2d")}
global.Image=actualCanvas?.Image||class{set src(v){this.width=768;this.height=384;this.onload?.()}};document.createElement=k=>k==='canvas'?createCanvas(768,384):elem();
document.createTextNode=x=>x;document.dispatchEvent=()=>{};global.innerWidth=1440;
const js=['migration.js','unified-core.js','unified-dashboard.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n').replace(/\}\)\(\);\s*$/,'Object.assign(globalThis,{A,D,B,paint,cards,traceLaser,stages,laser,pulse,newPulseSequence,pulseWatchStep,pausePulse,getStage:()=>stage,sceneFor,videoState,visible,weatherMotionAssets,earthDraw,sunDraw,words,atmosphere,pref,syncFX,wave,applyLooks,hero,faces,playFrame,cfg,apps,drawApps,refreshUI,address,suggest,shapeDefs});})();');
vm.runInThisContext(js);assert.equal(Object.keys(cards).length,15);assert.equal(errors.length,0);
get('taskName').value='hello';A.edit('new');get('tn').value='hello';get('sub').value='one\ntwo';A.taskSave();assert.equal(D.tasks[0].sub.length,2);A.work(0);A.check(0);assert.equal(D.log.length,1);A.tomorrow();A.newnote();A.flip(1);A.trash();A.recover(0);assert.equal(D.notes.length,2);
A.water();A.snooze(0,5);A.finishAlarm(0);assert.equal(D.alarms.length,1);
for(let x of ['Plan','Play','Sky','All'])A.page(x);
for(let n of [1,7,30,84])A.span(n);
for(let i=0;i<30;i++)A.word();A.quiz();A.favorite();A.favorites();A.sun();A.clock();A.dates();A.location(1);A.settings('weather');A.colour('weather');
get('calMonth').onclick();get('nextMonth').onclick();get('calWeek').onclick();get('trial').onclick();console.log('15 cards: logic checks OK');
assert.equal(new Set(words.map(x=>x[0])).size,260);assert.equal(faces.length,13);
for(let i=0;i<6;i++){get('visual').selectedIndex=i;wave(1)}
for(let fx of ['Snow','Heat','Rain','Off','Sunlight','Auto']){pref.fx=fx;syncFX();atmosphere(800+100*Math.random())}
A.goal();get('gTime').value='2099-12-31';get('vehicle').value='✈ Travel';A.go();A.cycle(1);A.profiles();get('looks').onclick();A.wall(2);
console.log('260 unique words, six audio modes, game, appearance, countdown checks OK')
assert.equal(apps.length,34);assert.equal(shapeDefs.length,12);cfg.cat='all';drawApps();assert.equal(get('rack').children.length,34);
for(let lang of ['bn','en'])for(let clock of ['Classic','Glow','Analog','Tiles']){cfg.lang=lang;cfg.clock=clock;refreshUI()}
cfg.cat='ai';A.shapeHub();get('onlyApp').value='';A.chooseShape('leaf');get('sheet').closeEvent();assert.equal(cfg.shapes.ai,undefined);
A.shapeHub();A.chooseShape('diamond');A.keepShape();assert.equal(cfg.shapes.ai,'diamond')
assert.equal(address('https://chatgpt.com'),'https://chatgpt.com/');assert(!address('javascript:alert(1)'));get('query').value='ChatGPT';suggest();assert(get('suggestions').children.length);console.log('combined OK')
if(actualCanvas)require('timers').setTimeout(()=>{for(let [id,f] of [['labEarth',earthDraw],['solar',sunDraw]]){let c=createCanvas(128,128);refs[id]=c;f(id,100);let pic=c.toBuffer('image/png');assert(pic.length>5000);f(id,5000);assert(!pic.equals(c.toBuffer('image/png')));console.log(id,'rotation OK')}},350)

assert.equal(sceneFor(true,0,false,false),'night');
assert.equal(sceneFor(false,0,false,false),'sunny');
assert.equal(sceneFor(false,3,false,false),'cloud');
assert.equal(sceneFor(false,61,false,true),'rain');
assert.equal(sceneFor(true,61,false,true),'rainNight');
assert.equal(sceneFor(false,71,true,false),'snow');
assert.equal(sceneFor(true,71,true,false),'snowNight');
assert.equal(Object.keys(weatherMotionAssets).length,7);
assert(!js.includes('data:video/mp4;base64,'));
for(const a of Object.values(weatherMotionAssets))assert(fs.existsSync(a.file));
D.eco=false;visible.add('weather');document.hidden=false;videoState();
assert.equal(mockVideo.paused,false);assert.equal(mockVideo.playbackRate,.85);assert(mockVideo.src.startsWith('data:video/mp4'));
document.hidden=true;videoState();assert(mockVideo.paused);
document.hidden=false;delete mockVideo.dataset.requested;videoState();assert(!mockVideo.paused);
visible.delete('weather');videoState();assert(mockVideo.paused);
visible.add('weather');D.eco=true;videoState();assert(!mockVideo.src);assert(mockVideo.poster.endsWith('.jpg'));
delete mockVideo.dataset.requested;A.replay();assert(!mockVideo.paused);assert.equal(mockVideo.currentTime,0);
console.log('7 weather scenes, reduced motion, offscreen pause, tab pause, replay: OK');

const solutions=JSON.parse(fs.readFileSync(path.join(__dirname,'laser-solutions.json'),'utf8'));
assert.equal(stages.length,12);
for(let i=0;i<12;i++){
 let l=stages[i],s=solutions[i];assert.equal(getStage(),i);assert(!traceLaser(l,l.initial).won);assert(traceLaser(l,s.solution).won);
 assert(!B.game.innerHTML.includes('<polyline'));assert(!B.game.innerHTML.includes('Hint'));
 assert.equal(laser.shots,0);A.fireRay();assert.equal(laser.shots,1);assert(!laser.won);assert(B.game.innerHTML.includes('<polyline'));
 let original=laser.mask;A.turnRay(l.mir[0]);assert.notEqual(laser.mask,original);assert.equal(laser.result,null);assert(!B.game.innerHTML.includes('<polyline'));A.backRay();assert.equal(laser.mask,original);
 for(let j=0;j<l.mir.length;j++)if(((laser.mask^s.solution)>>j)&1)A.turnRay(l.mir[j]);
 assert(!laser.won);assert.equal(laser.result,null);A.fireRay();assert(laser.won);assert.equal(laser.result.hits.length,l.relays.length);assert.equal(D.laserBest,i+1);A.nextRay();
}
assert.equal(getStage(),0);
A.fireRay();A.fireRay();A.fireRay();assert.equal(laser.shots,3);A.fireRay();assert.equal(laser.shots,3);let locked=laser.mask;A.turnRay(stages[0].mir[0]);assert.equal(laser.mask,locked);
A.startRay();assert.equal(laser.shots,0);
console.log('12 independently verified solutions, no auto-hint, test-only beam, undo, 3-shot lock, retry and progression: OK');
assert.equal(newPulseSequence(3,'0,1,0',()=>0).join(','),'0,1,2');
function runPulse(){
 for(let i=0;i<80&&pulse.phase==='watch';i++){const fn=scheduled.get(pulse.timer);assert(fn,'missing pulse timer');scheduled.delete(pulse.timer);fn()}
 assert.equal(pulse.phase,'input')
}
document.hidden=false;get('sheet').open=false;A.page('Play');visible.add('dice');
A.pulseStart();assert.equal(pulse.phase,'watch');assert.equal(pulse.seq.length,3);let initialPulse=pulse.seq.join(',');A.pulseTap(pulse.seq[0]);assert.equal(pulse.pos,0);pausePulse();assert.equal(pulse.phase,'paused');A.pulseStart();assert.equal(pulse.seq.join(','),initialPulse);
runPulse();for(let n of pulse.seq)A.pulseTap(n);assert.equal(pulse.phase,'clear');assert.equal(D.pulseBest,1);
for(let r=2;r<=10;r++){
 A.pulseStart();assert.equal(pulse.round,r);assert.equal(pulse.seq.length,r+2);runPulse();for(let n of pulse.seq)A.pulseTap(n);assert.equal(D.pulseBest,r)
}
assert.equal(pulse.phase,'complete');A.pulseStart();runPulse();let prior=pulse.seq.join(',');A.pulseTap((pulse.seq[0]+1)%9);assert.equal(pulse.phase,'miss');A.pulseStart();assert.notEqual(pulse.seq.join(','),prior);assert.equal(pulse.round,1);
console.log('Pattern Pulse: 10 increasing rounds, fresh patterns, wrong-answer handling, pause/replay, saved best: OK');
