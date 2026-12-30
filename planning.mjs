import {originalKey} from './music.mjs';
import {metadata} from './metadata.mjs';
import {richLines,progression,isSection} from './chart-text.mjs';
export const clean = text => String(text||'').normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim();
const signature = title => clean(title).split(' ').sort().join(' ');
export function matches(source, catalog) {
  return catalog.filter(s=>s.pcoSong===source.id ||
    [s.title,s.subtitle].some(t=>t && signature(t)===signature(source.title)));
}
export function chartLines(raw) {
  return raw.replace(/^\uFEFF/,'').split(/\r\n?|\n/).flatMap(line=>{
    if(/^\s*\{(?:t|title|artist|subtitle|st|key|k|end_of_\w+|eoc|eov|eob)(?::[^}]*)?\}\s*$/i.test(line)) return [];
    const m=line.match(/^\s*\{(soc|sov|sob|start_of_chorus|start_of_verse|start_of_bridge|comment|c)(?::\s*([^}]*))?\}\s*$/i);
    if(!m) return [line];
    const section=/chorus|soc/i.test(m[1])?'CHORUS':/verse|sov/i.test(m[1])?'VERSE':/bridge|sob/i.test(m[1])?'BRIDGE':'';
    return [m[2]?(/^\d+$/.test(m[2])?section+' ':'')+m[2]:section];
  });
}
export function hasChords(raw) {
  return richLines(raw.split(/\r?\n/)).some(({text})=>progression(text)||inline(text));
}
function inline(raw) {
  return /\[[A-G][#b]?(?:m|M|Maj|Δ|maj|min|dim|aug|add|sus|no|alt|[0-9#+b°ø(),/A-G-])*\]/.test(raw);
}
export function prepare(input,catalog) {
  const {song,arr,target}=input;
  if(![song.id,arr.id].every(x=>typeof x==='string' && /^\d{1,18}$/.test(x)) ||
    ![song.title,arr.name].every(x=>typeof x==='string'&&x.trim()&&!/[{};\r\n]/.test(x)) ||
    !/^[A-G][#b]?m?$/.test(arr.key) || typeof arr.chart!=='string' || !hasChords(arr.chart) ||
    /^\s*VIDEO:/im.test(arr.chart)) throw Error('Verifică titlul, aranjamentul, tonalitatea și acordurile.');
  const linked=catalog.find(s=>s.pcoSong===song.id);
  if(catalog.some(s=>s.arrangements.some(a=>a.pcoArrangement===arr.id))) throw Error('Aranjament deja importat.');
  const existing=catalog.find(s=>s.id===target);
  if((linked && linked!==existing) || (target && !existing) || (existing?.pcoSong && existing.pcoSong!==song.id))
    throw Error('Asociere incompatibilă.');
  if(!existing && matches(song,catalog).length && !input.distinct) throw Error('Verifică posibila dublură.');
  if(existing?.arrangements.some(a=>clean(a.name)===clean(arr.name))) throw Error('Acest nume de aranjament există deja.');
  const id=existing?.id || 'pco-'+song.id;
  if(!existing && catalog.some(s=>s.id===id)) throw Error('Identificator deja folosit.');
  const file='planning/'+song.id+'-'+arr.id+'.txt';
  const {subtitle,video}=metadata(song,arr);
  const record={...(existing||{id,title:song.title,subtitle:'',key:arr.key,arrangements:[]}),
    subtitle:existing?.subtitle||subtitle,pcoSong:song.id,arrangements:[...(existing?.arrangements||[]),{name:arr.name,key:arr.key,originalKey:originalKey(arr),file,pcoArrangement:arr.id}]};
  const raw='{ '+record.title+'; '+(record.subtitle||'')+'; '+arr.key+'; }\n'+chartLines(arr.chart).join('\n')+(video?'\nVIDEO: '+video:'');
  return {file,raw,catalog:existing?catalog.map(s=>s===existing?record:s):[record,...catalog]};
}

// A legacy chord row must consist entirely of chord symbols and separators.
// Keep section boundaries and instrumental bars separate from the next lyric.
const symbol=/^[A-G][#b]?(?:(?:maj|Maj|M|min|m|dim|aug|add|sus|no|alt|[0-9#+b°ø(),Δ-])*(?:\/\d+)?)(?:\/[A-G][#b]?)?$/;
const boundary=/^(?:INTRO|VERSE|CHORUS|BRIDGE|OUTRO|PRE[ -]?CHORUS|POST[ -]?CHORUS|INTERLUDE|TAG|STROF[ĂA]|REFREN|PUNTE|TURN|SOLO|INSTRUMENTAL|ENDING|VAMP|FINAL|TRANSPOSE|PAGE_BREAK|MODULAȚIE|V\d+|C\d+)(?:\s|:|$)|^[{[(#]/i;
function columns(line){
  let out='';
  for(const char of line.normalize('NFC')) out+=char==='\t'?' '.repeat(8-out.length%8):char;
  return out;
}
function row(line){
  const marks=[];
  for(const m of line.matchAll(/[^\s|:–—]+/g)){
    const chord=m[0].replaceAll('♯','#').replaceAll('♭','b');
    if(/^[-./%]+$/.test(chord))continue;
    if(!symbol.test(chord))return [];
    marks.push({chord,col:m.index});
  }
  return marks;
}
export function convertChart(raw){
  const lines=raw.replace(/^\uFEFF/,'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(?:div|p)>\s*<(?:div|p)>/gi,'\n').split(/\r\n?|\n/);
  const out=[];
  let pairs=0,standalone=0;
  for(let i=0;i<lines.length;i++){
    const current=columns(richLines([lines[i]])[0]?.text||''),marks=row(current);
    if(!marks.length){out.push(lines[i]);continue}
    const next=columns(richLines([lines[i+1]||''])[0]?.text||'');
    if(!/\p{L}/u.test(next)||isSection(next.trim())||boundary.test(next.trim())||row(next).length||
       inline(next)||/[|:%–—]|(?:^|\s)[./-]+(?:\s|$)/.test(current)){
      let bar=current;
      for(const {chord,col} of marks.reverse())bar=bar.slice(0,col)+'['+chord+']'+bar.slice(col+chord.length);
      out.push(bar);standalone++;continue;
    }
    let text='',last=0;
    for(const {chord,col} of marks){
      let pos=Math.min(col,next.length);
      while(pos<next.length && /\s/.test(next[pos]))pos++;
      text+=next.slice(last,pos)+'['+chord+']';
      last=pos;
    }
    out.push(text+next.slice(last));pairs++;i++;
  }
  const format=pairs?'Acorduri deasupra versurilor':standalone?'Acorduri pe rând separat':hasChords(raw)?'ChordPro':'De verificat';
  return {chart:out.join('\n'),format,pairs};
}
