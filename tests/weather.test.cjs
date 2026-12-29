"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
test("closing or superseding a city search ignores late responses and aborts old requests",async()=>{
 const nodes=new Map(),requests=[];
 const node=()=>({textContent:"",value:"",style:{},hidden:false,open:false,children:[],events:{},focus(){},replaceChildren(){this.children=[];},append(...n){this.children.push(...n);},addEventListener(k,f){this.events[k]=f;},showModal(){this.open=true;},close(){this.open=false;this.events.close?.();}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const env={document:{getElementById:get,createElement:node,dispatchEvent(){},addEventListener(){}},window:{addEventListener(){}},navigator:{onLine:false},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},MekData:{},tr:x=>x,numeral:x=>x,localeCode:"en",Event,CustomEvent:Event,URLSearchParams,AbortController,setInterval(){},setTimeout,clearTimeout,fetch:(url,options)=>new Promise(resolve=>requests.push({url,signal:options.signal,resolve}))};
 vm.runInNewContext(fs.readFileSync(require.resolve("../weather.js"),"utf8"),env);
 const open=()=>get("weatherLocation").onclick(),query=name=>{get("weatherQuery").value=name;return get("weatherSearchForm").onsubmit({preventDefault(){}});};
 const result=name=>({ok:true,json:async()=>({results:[{name,latitude:23,longitude:91,country:"Bangladesh"}]})});
 open();const first=query("Old city");get("weatherDialog").close();assert.equal(requests[0].signal.aborted,true);open();requests[0].resolve(result("Old city"));await first;assert.equal(get("weatherResults").children.length,0);
 const second=query("Second city"),third=query("Third city");assert.equal(requests[1].signal.aborted,true);requests[1].resolve(result("Second city"));await second;assert.equal(get("weatherResults").children.length,0);requests[2].resolve(result("Third city"));await third;assert.equal(get("weatherResults").children.length,1);assert.equal(get("weatherResults").children[0].children[0].textContent,"Third city");
});
