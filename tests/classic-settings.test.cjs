"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('../classic-settings.js');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const base={cfg:{cat:'daily',lang:'en',light:false,shapes:{daily:'hexagon'},single:{},custom:[],customCategories:[],recent:['hello'],size:56},pref:{person:'Emran',wall:2,fx:'Auto',ui:'DM Sans'},apps:[{id:'daily-1',name:'Gmail',category:'daily',url:'https://mail.google.com/'}],categories:{daily:'Daily essentials',personal:'Personal'},widgets:{weather:'Weather',audio:'Audio Orbit',game:'Laser Logic'},hide:['audio'],mini:false,eco:false};
test('classic controls use an isolated edit draft, not the persisted 4.6.2 state',()=>{
 const source=JSON.parse(JSON.stringify(base)),d=S.begin(source);
 S.saveShape(d,'daily','circle');d.pref.person='Preview';d.hide.push('game');d.cfg.recent.push('new');
 assert.equal(source.cfg.shapes.daily,'hexagon');assert.equal(source.pref.person,'Emran');assert.deepEqual(source.hide,['audio']);assert.deepEqual(source.cfg.recent,['hello']);assert.deepEqual(d.cfg.order,['weather','audio','game']);
});
test('shortcut edit preserves IDs and other apps, supports category default and individual shapes',()=>{
 const d=S.begin(base);S.editApp(d,{id:'daily-1',name:'My Gmail',url:'https://mail.google.com/',category:'daily',shape:'diamond'},'daily-1');assert.equal(d.cfg.replaceDefaults,true);assert.equal(d.cfg.custom.length,1);assert.equal(d.cfg.single['daily-1'],'diamond');
 S.editApp(d,{id:'extra',name:'Extra',url:'https://example.com/',category:'personal',shape:'category'});assert.equal(d.cfg.custom.length,2);
 S.editApp(d,{id:'daily-1',name:'Gmail',url:'https://mail.google.com/',category:'daily',shape:'category'},'daily-1');assert.equal(d.cfg.single['daily-1'],undefined);assert.equal(base.cfg.custom.length,0);
});
test('old Classic group IDs, footer, top corners and one dashboard are retained',()=>{
 const h=read('index.html'),top=h.match(/<header class="topbar classic-topbar">[\s\S]*?<\/header>/)[0];assert.match(top,/brand-logo\.png/);assert.match(top,/id="toneSwitch"/);assert.equal((top.match(/<button\b/g)||[]).length,1);assert.doesNotMatch(top,/id="(?:connection|net|options)"/);
 for(const g of ['identity','theme','apps','wallpaper','clock','widgets','update','backup','layout','categories','bookmarks','sync','audio'])assert.match(h,new RegExp('id="'+g+'Group"'));
 assert.match(h,/<dialog id="settingsDialog"/);assert.match(h,/class="settings-drawer-footer"/);assert.match(h,/data-i18n="Save settings"/);assert.doesNotMatch(h,/class="secondary studio-link"/);
 const ids=[...h.matchAll(/\bid=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g)].map(m=>m[1]||m[2]||m[3]);assert.equal(new Set(ids).size,ids.length);
});
test('classic wallpaper mapping preserves every selected 4.6.2 wallpaper id',()=>{
 assert.deepEqual(Object.values(S.backgrounds).sort((a,b)=>a-b),Array.from({length:13},(_,i)=>i));assert.equal(S.clockStyles.analog,'Analog');assert.equal(S.clockStyles.neon,'Glow');
});
test('Classic drawer structural boundaries retain the independent settings footer and update notice',()=>{
 const h=read('index.html'),drawer=h.slice(h.indexOf('<dialog id="settingsDialog"'),h.indexOf('</dialog>',h.indexOf('<dialog id="settingsDialog"')));
 // Every main group is a direct sibling; nested manual update must close before Backup.
 const stack=[],groups=[];
 for(const match of drawer.matchAll(/<(\/)?(details|div|form)\b([^>]*)>/g)){
  const [,close,tag,attrs]=match;
  if(close){assert.equal(stack.pop()?.tag,tag,'unbalanced '+tag);continue;}
  if(tag==='details'&&/class="setting-group"/.test(attrs)){
   assert.equal(stack.at(-1)?.id,'settingsGroups');groups.push(attrs);
  }
  if(/class="settings-drawer-footer"/.test(attrs))assert.equal(stack.at(-1)?.id,'settingsForm');
  stack.push({tag,id:attrs.match(/\bid="([^"]+)"/)?.[1]});
 }
 assert.equal(stack.length,0);assert.equal(groups.length,13);
 assert.match(h,/<\/form>\s*<\/dialog>\s*<div id="installedSuccess"/);
});
test('Classic settings do not blur or dim the live workspace preview',()=>{
 const css=read('unified.css');assert.match(css,/#settingsDialog::backdrop\{[^}]*background:transparent;[^}]*backdrop-filter:none/);
});
