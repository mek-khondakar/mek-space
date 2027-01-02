const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../migration.js');
function storage() {
  const items = new Map();
  return {getItem:k=>items.get(k) ?? null, setItem:(k,v)=>items.set(k,v), removeItem:k=>items.delete(k)};
}
const data = {
  mekLab14:{tasks:[{name:'Study',priority:'High',sub:[]}],notes:[{text:'বাংলা',history:[],color:'#123abc'}],goals:[{name:'Exam',start:1,end:2}],alarms:[{name:'Study',when:10}],theme:{}},
  'lab-cal':[{id:'a',date:'2027-01-03',time:'09:00',title:'Exam'}],
  labfocus:{duration:25}
};
const pack = data => ({format:'mek-space-unified',version:1,data});
test('widgets, calendar and timer survive export and restore',()=>{
  const a=storage(), b=storage();
  M.restore(a,data);
  M.restore(b,M.validated(JSON.parse(JSON.stringify(M.backup(a)))));
  assert.deepEqual(M.backup(b),pack(data));
});
test('invalid imports cannot overwrite existing data',()=>{
  const a=storage();
  M.restore(a,data);
  for(const bad of [pack([]),pack({mekLab14:null}),pack({labfocus:[]}),pack({'lab-cal':[...data['lab-cal'],{}]}),{...pack(data),version:2}]){
    assert.throws(()=>M.restore(a,M.validated(bad)));
    assert.deepEqual(M.backup(a),pack(data));
  }
});
test('rollback after a storage write fails',()=>{
  const a=storage();
  M.restore(a,{mekLab14:{tasks:[]}});
  const before=M.backup(a),write=a.setItem;
  a.setItem=(k,v)=>{if(k==='labfocus')throw Error('quota');write(k,v)};
  assert.throws(()=>M.restore(a,data),/quota/);
  assert.deepEqual(M.backup(a),before);
});
