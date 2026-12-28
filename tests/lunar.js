"use strict";
(async()=>{
 const $=id=>document.getElementById(id),samples=[
  ["New moon",0,0],["First quarter",Math.PI/2,0],["Full moon",Math.PI,0],["Last quarter",Math.PI*1.5,0],["Full moon · far side (illustrative)",Math.PI,Math.PI],["Full moon · 90° turn",Math.PI,Math.PI/2]
 ];
 const frames=[];
 function result(text,ok){const line=document.createElement("li");line.textContent=(ok?"PASS · ":"FAIL · ")+text;$("checks").append(line);return ok;}
 try{
  await Promise.all(samples.map(async ([name,phase,rotation],index)=>{
   const figure=document.createElement("figure"),canvas=document.createElement("canvas"),cap=document.createElement("figcaption");canvas.width=canvas.height=256;cap.textContent=name;figure.append(canvas,cap);$("samples").append(figure);
   const render=window.MekLunarRenderer.globe(canvas);if(!await render.ready||!render.draw(phase,rotation))throw Error("Surface could not load");
   const pixels=canvas.getContext("2d").getImageData(0,0,256,256).data;
   const stats=[0,0,0,0];for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;if(pixels[i+3]<240)continue;const half=x<128?0:2;stats[half]+=pixels[i]+pixels[i+1]+pixels[i+2];stats[half+1]+=3;}
   frames[index]={pixels,l:stats[0]/stats[1],r:stats[2]/stats[3],source:canvas.dataset.surface};
  }));
  const [n,q,f,l,back,side]=frames;
  const diff=(a,b)=>{let d=0,c=0;for(let i=0;i<a.length;i+=4)if(a[i+3]>240&&b[i+3]>240){d+=Math.abs(a[i]-b[i]);c++;}return d/c;};
  const results=[
   result("Bundled NASA surface successfully loaded",frames.every(x=>x.source==="nasa-lro")),
   result("New moon significantly darker than full moon",(n.l+n.r)<.25*(f.l+f.r)),
   result("First quarter illuminated on right",q.r>2*q.l),
   result("Last quarter illuminated on left",l.l>2*l.r),
   result("180° and 90° rotations reveal different terrain",diff(f.pixels,back.pixels)>10&&diff(f.pixels,side.pixels)>10),
   result("Transparent exterior and opaque center",f.pixels[3]===0&&f.pixels[(128*256+128)*4+3]===255)
  ];$("status").textContent=results.filter(Boolean).length+" of "+results.length+" lunar checks passed";
 }catch(e){$("status").textContent="ERROR: "+e.message;}
})();
