const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),studio=require('../studio.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Classic retains the previous eight wallpapers and saves every scene',()=>{
 const options=[...read('index.html').split('id="background">')[1].split('</select>')[0].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(options,['original','sunrise','sunset','night','aurora','rain','ocean','forest','lake','tea','river','coral']);
 assert.deepEqual(studio.backgrounds,options);
 for(const k of options){assert.equal(studio.settings({background:k},[]).background,k);assert.ok(read('style.css').includes('.wallpaper-swatch[data-background="'+k+'"]'))}
});
test('Studio and Classic reference the four local scenes and retain custom upload',()=>{
 const js=read('workspace.js'),theme=read('workspace.css');
 for(let i=0;i<4;i++){let p='assets/scene'+i+'.jpg';assert.ok(read('style.css').includes(p)&&theme.includes(p));assert.ok(fs.statSync(path.join(__dirname,'..',p)).size>10000)}
 assert.match(js,/pref.wall===12/);assert.ok(js.includes('My photo'));assert.ok(read('index.html').includes('id="wallpaperFile"'))
});
test('Midnight icon overrides are scoped in both dashboards',()=>{
 assert.ok(read('style.css').includes(':root[data-theme="dark"] .app-icon.logo-ready[data-surface=paper] img'));
 assert.ok(read('workspace.css').includes('body:not(.light) .app-icon.logo-ready[data-surface=paper] img'));
});
test('Studio packaged without reference footage or inline executable scripts',()=>{
 const html=read('workspace.html');assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));assert.ok(!read('workspace.js').includes('data:video/'));
 const catalog=JSON.parse(Buffer.from(JSON.parse(read('windows/release.json')).payload,'base64')).files;
 for(const p of ['workspace.html','workspace.css','typefaces.css','workspace.js','assets/earth.jpg'])assert.ok(catalog.some(f=>f.name===p));
});
