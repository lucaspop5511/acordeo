import {youtubeId} from './metadata.mjs';
export const keyOptions=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export function indexKey(k){const m=String(k||'C').match(/^([A-G])([#b]?)/);return m?((keyOptions.indexOf(m[1])+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12):0}
export function transpose(ch,n=0){return ch.replace(/(^|\/)([A-G])([#b]?)/g,(_,pre,base,acc)=>pre+keyOptions[(indexKey(base+acc)+n+1200)%12])}
export const shiftTo=(base,key)=>(indexKey(key)-indexKey(base)+12)%12;
export function wordGroups(line){
 const groups=[];let word='',chords=[];const push=()=>{if(word||chords.length){groups.push({word,chords});word='';chords=[]}};
 for(const part of line.split(/(\[[^\]]+\])/g)){if(/^\[.*\]$/.test(part)){chords.push({chord:part.slice(1,-1),offset:word.length});continue}for(const c of part){if(/\s/.test(c)){push()}else word+=c}}
 push();return groups;
}
export function resolveEntry(item,songs){const id=typeof item==='string'?item:item?.songId;const song=songs.find(s=>s.id===id);if(!song)return null;const arrangement=song.arrangements.find(a=>a.file===item?.arrangement)||song.arrangements.find(a=>a.name==='Clasic')||song.arrangements[0];const key=keyOptions.includes(item?.key)?item.key:keyOptions[indexKey(videoKey(arrangement)||arrangement.key||song.key)];return {song,arrangement,key,shift:shiftTo(arrangement.key||song.key,key)}}
export const validEntry=x=>typeof x==='string'||(x&&typeof x.songId==='string'&&typeof x.arrangement==='string'&&keyOptions.includes(x.key));

// Stored originalKey values from earlier versions may exist without a video.
export function videoKey(arr){
  return youtubeId(arr?.video)?(arr.originalKey||arr.key):null;
}
export function originalKey(arr){
  if(!youtubeId(arr.video))return undefined;
  const key=arr.originalKey||arr.key;
  if(typeof key!=='string'||!/^[A-G][#b]?m?$/.test(key)||key.endsWith('m')!==arr.key.endsWith('m'))
    throw Error('Tonalitatea video trebuie să fie în același mod (major sau minor) ca acordurile scrise.');
  return transpose(key,0);
}
export function originalShift(arr){
  const target=videoKey(arr);
  return target?shiftTo(arr.key,target):0;
}
