const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Primary dashboard retains twelve wallpaper choices and custom upload',()=>{
 const js=read('unified-dashboard.js'),css=read('unified.css');
 const values=JSON.parse(js.match(/const wallNames=(\[.*?\]);/)[1].replace(/'/g,'"'));assert.equal(values.length,12);for(let i=0;i<12;i++)assert.ok(css.includes('--wall'+i+':'),'Wall '+i);assert.match(js,/pref.wall===12/);assert.ok(js.includes('My photo'));assert.ok(js.includes('id=upload'));
});
test('Dark icon styling and every bundled asset resolve locally',()=>{
 const css=read('unified.css'),js=read('unified-dashboard.js');assert.ok(css.includes('body:not(.light) .app-icon.logo-ready'));for(const m of (css+'\n'+js).matchAll(/(?:assets|fonts|logos|icons)\/[a-zA-Z0-9_-]+\.(?:png|jpg|ttf)/g))assert.ok(fs.existsSync(path.join(root,m[0])),m[0]);
});
test('One dashboard only, signed assets and no inline executable scripts',()=>{
 const html=read('index.html');assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));assert.ok(read('workspace.html').includes('0;url=index.html'));
 const catalog=JSON.parse(Buffer.from(JSON.parse(read('windows/release.json')).payload,'base64')).files;
 for(const p of ['index.html','unified.css','unified-core.js','unified-dashboard.js','migration.js','assets/earth.jpg'])assert.ok(catalog.some(f=>f.name===p),p);
});
