import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from './api/published.mjs';
import {combine} from './published.mjs';
import base from './songs/catalog.json' with {type:'json'};

const key='t'.repeat(32);
const input={song:{id:'321',title:'Titlu editat'},arr:{id:'51',name:'Pian',key:'E',chart:'INTRO: E - B\n[E] Exemplu'},target:'',distinct:false,approve:true};
function server(){
  process.env.VERCEL_ENV='production';
  process.env.ACORDEO_IMPORT_KEY=key;
  let entries=[];
  const storage={
    read:async()=>({entries,etag:'123'}),
    inServices:async(s,a)=>s==='321'&&a!=='99',
    write:async(next,etag)=>{assert.equal(etag,'123');entries=next}
  };
  const handle=createHandler(storage);
  return async(body,token=key)=>{
    const res={setHeader(){},status(s){this.code=s;return this},json(obj){return {code:this.code,...obj}}};
    return handle({headers:{authorization:'Bearer '+token},method:body?'POST':'GET',body},res);
  };
}
test('publication requires production, private key, explicit approval and source',async()=>{
 const api=server();
 assert.equal((await api(input,'bad')).code,401);
 assert.equal((await api({...input,approve:false})).code,400);
 assert.equal((await api({...input,arr:{...input.arr,id:'99'}})).code,422);
 process.env.VERCEL_ENV='preview';
 assert.equal((await api(input)).code,403);
 assert.deepEqual((await api()).entries,[]);
});
test('publish edited chart, re-read it and block retries',async()=>{
 const api=server();
 assert.equal((await api({...input,arr:{...input.arr,original:'private'}})).code,201);
 const {entries}=await api();
 assert.equal(entries.length,1);
 const [song]=combine(base,entries);
 assert.equal(song.title,input.song.title);
 assert.equal(song.arrangements[0].lines.join('\n'),input.arr.chart);
 assert.equal(song.arrangements[0].original,undefined);
 assert.equal((await api(input)).code,409);
 assert.equal((await api({...input,target:song.id,arr:{...input.arr,id:'52',name:'Acustic'}})).code,201);
 assert.equal(combine(base,(await api()).entries)[0].arrangements.length,2);
});
test('a matched song must be resolved, existing arrangement stays intact',async()=>{
 const api=server();
 const item={...input,song:{...input.song,title:base[0].title}};
 assert.equal((await api(item)).code,409);
 assert.equal((await api({...item,target:base[0].id})).code,201);
 const all=combine(base,(await api()).entries);
 assert.equal(all.length,base.length);assert.equal(all[0].arrangements.length,base[0].arrangements.length+1);
 assert.deepEqual(all[0].arrangements[0],base[0].arrangements[0]);
});
