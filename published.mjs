import {originalKey} from './music.mjs';
import {metadata} from './metadata.mjs';
import {clean,hasChords} from './planning.mjs';
import {prepare,chartLines} from './planning.mjs';

// Each entry holds only a reviewed arrangement and its song identity.
export function combine(base,entries){
  const byId=new Map(base.map(s=>[s.id,{...s,arrangements:[...s.arrangements]}]));
  const newest=[];
  for(const entry of entries){
    let song=byId.get(entry.id);
    if(!song){
      song={id:entry.id,title:entry.title,subtitle:'',key:entry.arr.key,arrangements:[]};
      byId.set(entry.id,song);
      newest.unshift(song);
    }
    if(entry.pcoSong)song.pcoSong=entry.pcoSong;
    song.title=entry.title;
    song.subtitle=entry.subtitle??song.subtitle;
    song.revision=(song.revision||0)+1+(entry.edits||0);
    const index=song.arrangements.findIndex(a=>a.file===entry.arr.file);
    if(index<0)song.arrangements.push(entry.arr);
    else song.arrangements[index]=entry.arr;
    song.key=song.arrangements[0].key||song.key;
  }
  return [...newest,...base.map(s=>byId.get(s.id))];
}

export function approval(data,base,entries){
  const {song,arr,target,distinct}=data;
  if(!song||!arr||typeof target!=='string'||typeof distinct!=='boolean'||
    typeof arr.chart!=='string'||arr.chart.length>80000||song.title?.length>250||arr.name?.length>180||
    !/^[A-G][#b]?m?$/.test(arr.key)||typeof arr.key!=='string')
    throw Error('Verifică datele cântării.');
  const {catalog,file}=prepare(data,combine(base,entries));
  const saved=catalog.find(s=>s.pcoSong===song.id);
  const lines=chartLines(arr.chart);
  if(!lines.some(l=>l.trim())||lines.some(l=>l.length>4096))throw Error('Verifică lungimea rândurilor.');
  return {id:saved.id,title:saved.title,subtitle:saved.subtitle||"",pcoSong:song.id,
    arr:{pcoArrangement:arr.id,file,name:arr.name,key:arr.key,originalKey:originalKey(arr),lines,video:metadata(song,arr).video}};
}

export async function published(){
  const response=await fetch('/api/published',{cache:'no-store'});
  if(!response.ok)throw Error('Catalogul publicat nu este disponibil.');
  return response.json();
}

// Replace one approved arrangement by stable file identity. For repository songs,
// keep an override in storage so future deployments preserve the edit.
export function updateSong(data,base,entries){
  const {song,arr,revision}=data;
  const catalog=combine(base,entries);
  const old=catalog.find(s=>s.id===song.id);
  const source=old?.arrangements.find(a=>a.file===arr.file);
  if(!source)throw Error('Aranjamentul nu există.');
  if((old.revision||0)!==revision)throw Error('Cântarea s-a modificat între timp. Redeschide-o înainte de a salva.');
  if(![song.title,arr.name].every(x=>typeof x==='string'&&x.trim()&&x.length<=250&&!/[{};\r\n]/.test(x))||
    typeof arr.key!=='string'||!/^[A-G][#b]?m?$/.test(arr.key)||typeof arr.chart!=='string'||
    arr.chart.length>80000||!hasChords(arr.chart)||/^\s*VIDEO:/im.test(arr.chart))
    throw Error('Verifică titlul, aranjamentul, tonalitatea și acordurile.');
  if(clean(old.title)!==clean(song.title)&&catalog.some(s=>s.id!==old.id&&clean(s.title)===clean(song.title)))
    throw Error('Există deja o cântare cu acest titlu.');
  if(old.arrangements.some(a=>a.file!==source.file&&clean(a.name)===clean(arr.name)))
    throw Error('Acest nume de aranjament există deja.');
  const {subtitle,video}=metadata(song,arr);
  const lines=chartLines(arr.chart);
  if(!lines.some(l=>l.trim())||lines.some(l=>l.length>4096))throw Error('Verifică lungimea rândurilor.');
  const shared={title:song.title.trim(),subtitle};
  const next=entries.map(e=>e.id===old.id?{...e,...shared}:e);
  const idx=next.findIndex(e=>e.id===old.id&&e.arr.file===source.file);
  const updated={id:old.id,...shared,pcoSong:old.pcoSong,edits:idx<0?0:(next[idx].edits||0)+1,
    arr:{file:source.file,pcoArrangement:source.pcoArrangement,key:arr.key,originalKey:originalKey(arr),name:arr.name.trim(),video,lines}};
  if(idx<0)next.push(updated);else next[idx]=updated;
  return next;
}
