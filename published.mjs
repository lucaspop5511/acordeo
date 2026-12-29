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
    song.pcoSong=entry.pcoSong;
    song.arrangements.push(entry.arr);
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
  return {id:saved.id,title:saved.title,pcoSong:song.id,
    arr:{pcoArrangement:arr.id,file,name:arr.name,key:arr.key,lines,video:''}};
}

export async function published(){
  const response=await fetch('/api/published',{cache:'no-store'});
  if(!response.ok)throw Error('Catalogul publicat nu este disponibil.');
  return response.json();
}
