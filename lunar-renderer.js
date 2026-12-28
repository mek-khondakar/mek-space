"use strict";
// NASA SVS / LRO global color and elevation maps, projected onto an orthographic sphere.
// Source: https://science.nasa.gov/svs/cgi-moon-kit/ (Ernie Wright, NASA SVS).
// Shading is illustrative, not a precision ephemeris or telescope feed.
window.MekLunarRenderer=(()=>{
 const baseURL=new URL(".",document.currentScript.src);
 let mapsPromise=null;
 const TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 function texture(url){
  return new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>{try{const c=document.createElement("canvas");c.width=image.naturalWidth;c.height=image.naturalHeight;
    const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);
    resolve({width:c.width,height:c.height,data:ctx.getImageData(0,0,c.width,c.height).data});
   }catch(e){reject(e);}};
   image.onerror=()=>reject(Error("Lunar texture unavailable"));image.src=new URL(url,baseURL).href;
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
