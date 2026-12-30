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
import {youtubeId,orderedSongs} from './metadata.mjs';
import {resolveEntry} from './music.mjs';
const video='https://youtu.be/F0mp0ZXA8fk?si=example';
test('import subtitle and video, edit without losing list references, reject stale writes',async()=>{
 const api=server();
 const item={...input,song:{...input.song,subtitle:'Alt titlu'},arr:{...input.arr,video}};
 assert.equal((await api(item)).code,201);
 const first=combine(base,(await api()).entries)[0];
 assert.equal(first.subtitle,'Alt titlu');
 assert.equal(first.arrangements[0].video,'https://www.youtube.com/watch?v=F0mp0ZXA8fk');
 const file=first.arrangements[0].file;
 const data={action:'edit',approve:true,revision:first.revision,song:{id:first.id,title:'Nou',subtitle:' '},arr:{...input.arr,file,video:'',name:'Band'}};
 assert.equal((await api(data,'wrong')).code,401);
 assert.equal((await api(data)).code,200);
 assert.equal((await api(data)).code,409);
 const all=combine(base,(await api()).entries);
 assert.equal(all.length,base.length+1);
 const result=resolveEntry({songId:first.id,arrangement:file,key:'A'},all);
 assert.equal(result.song.subtitle,'');assert.equal(result.arrangement.video,'');
 assert.equal(result.arrangement.name,'Band');assert.equal(result.arrangement.pcoArrangement,input.arr.id);
});
test('existing repository song keeps its position and arrangement identity',async()=>{
 const api=server(),s=base[1];
 const data={action:'edit',approve:true,revision:0,song:{id:s.id,title:s.title,subtitle:'Test'},arr:{...input.arr,file:s.arrangements[0].file,video}};
 assert.equal((await api(data)).code,200);
 const catalog=combine(base,(await api()).entries);
 assert.equal(catalog[1].subtitle,'Test');
 assert.equal(catalog[1].arrangements.length,s.arrangements.length);
 assert.equal(catalog[1].id,s.id);
 assert.equal((await api({...data,revision:1,arr:{...data.arr,video:'https://example.com'}})).code,409);
});
test('YouTube URLs use a trusted host and an eleven-character video ID',()=>{
 for(const url of [video,'https://m.youtube.com/watch?v=F0mp0ZXA8fk','https://youtube.com/shorts/F0mp0ZXA8fk','https://www.youtube.com/live/F0mp0ZXA8fk'])
   assert.equal(youtubeId(url),'F0mp0ZXA8fk');
 for(const url of ['https://notyoutube.com/watch?v=F0mp0ZXA8fk','javascript:alert(0)','https://youtu.be/x'])
   assert.equal(youtubeId(url),'');
});
test('four sort modes leave source order unchanged',()=>{
 const items=['B','C','A'].map(title=>({title}));
 for(const [mode,order] of Object.entries({az:'ABC',za:'CBA',recent:'BCA',first:'ACB'}))
   assert.equal(orderedSongs(items,mode).map(x=>x.title).join(''),order);
 assert.equal(items[0].title,'B');
});
test('changes to shared metadata propagate across arrangements without touching other videos',async()=>{
 const api=server();
 const {id}=await api(input);
 await api({...input,target:id,arr:{...input.arr,id:'52',name:'Solo',video}});
 const before=combine(base,(await api()).entries)[0];
 const edit={action:'edit',approve:true,revision:before.revision,song:{id,title:'Final',subtitle:'Extra'},arr:{...input.arr,file:before.arrangements[0].file}};
 assert.equal((await api(edit)).code,200);
 const s=combine(base,(await api()).entries)[0];
 assert.equal(s.subtitle,'Extra');assert.equal(s.title,'Final');
 assert.equal(s.arrangements.length,2);
 assert.equal(youtubeId(s.arrangements[1].video),'F0mp0ZXA8fk');
});
import {catalogStore} from './catalog-store.mjs';
import {originalShift,transpose} from './music.mjs';
test('compressed catalog uses the matching strong storage tag',async()=>{
 let saved;
 const store=catalogStore('example',{
   get:async()=>({blob:{etag:'W/"123"'},stream:JSON.stringify([{id:'old'}])}),
   head:async()=>({etag:'"123"'}),
   put:async(path,body,options)=>{saved=options.ifMatch}
 });
 const {entries,etag}=await store.read(true);
 await store.write(entries,etag);
 assert.equal(saved,'"123"');
});
test('a concurrent update between the GET and HEAD requires a fresh body',async()=>{
 let version=0;
 const store=catalogStore('example',{
   get:async()=>({blob:{etag:'W/"'+(++version)+'"'},stream:JSON.stringify([version])}),
   head:async()=>({etag:'"2"'})
 });
 assert.deepEqual(await store.read(true),{entries:[2],etag:'"2"'});
});
test('written and recording keys survive import and editing, explicit list keys take priority',async()=>{
 const api=server();
 const item={...input,arr:{...input.arr,video,originalKey:'G'}};
 const {id}=await api(item);
 const s=combine(base,(await api()).entries)[0];
 const a=s.arrangements[0];
 assert.equal(a.key,'E');
 assert.equal(a.originalKey,'G');
 assert.equal(transpose('E/B',originalShift(a)),'G/D');
 assert.equal(resolveEntry(id,[s]).key,'G');
 assert.equal(resolveEntry({songId:id,arrangement:a.file,key:'C'},[s]).key,'C');
 const data={action:'edit',approve:true,revision:s.revision,song:{id,title:s.title},arr:{...item.arr,file:a.file,name:'Pian nou',video,originalKey:'Bb'}};
 assert.equal((await api(data)).code,200);
 const edited=combine(base,(await api()).entries)[0].arrangements[0];
 assert.deepEqual(edited.lines,a.lines);
 assert.equal(edited.originalKey,'Bb');
 assert.equal(edited.name,'Pian nou');
 assert.equal(transpose('Em',originalShift({key:'Em',video,originalKey:'Gm'})),'Gm');
 assert.equal(originalShift({key:'Eb'}),0);
});

test('without a video even a legacy recording key has no effect; saved list keys still win',async()=>{
 const {videoKey}=await import('./music.mjs');
 const arr={file:'one',key:'D',originalKey:'F#',video:''};
 const songs=[{id:'one',arrangements:[arr]}];
 assert.equal(videoKey(arr),null);
 assert.equal(originalShift(arr),0);
 assert.equal(resolveEntry('one',songs).key,'D');
 assert.equal(resolveEntry({songId:'one',arrangement:'one',key:'G'},songs).shift,5);
 assert.equal(videoKey({...arr,video}),'F#');
 assert.equal(videoKey({...arr,video,originalKey:undefined}),'D');
});
test('removing the YouTube link clears the video key on save',async()=>{
 const api=server();
 const item={...input,arr:{...input.arr,video,originalKey:'G'}};
 const {id}=await api(item);
 const s=combine(base,(await api()).entries)[0];
 const data={action:'edit',approve:true,revision:s.revision,song:{id,title:s.title},arr:{...item.arr,file:s.arrangements[0].file,video:''}};
 assert.equal((await api(data)).code,200);
 const edited=combine(base,(await api()).entries)[0].arrangements[0];
 assert.equal(edited.originalKey,undefined);
 assert.equal(originalShift(edited),0);
 assert.equal(edited.key,'E');
});
