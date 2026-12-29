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
  return /\[[A-G][#b]?(?:m|maj|min|dim|aug|add|sus|no|alt|[0-9#+b°ø(),/A-G-])*\]/.test(raw);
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
  const record={...(existing||{id,title:song.title,subtitle:'',key:arr.key,arrangements:[]}),
    pcoSong:song.id,arrangements:[...(existing?.arrangements||[]),{name:arr.name,key:arr.key,file,pcoArrangement:arr.id}]};
  const raw='{ '+record.title+'; '+(record.subtitle||'')+'; '+arr.key+'; }\n'+chartLines(arr.chart).join('\n');
  return {file,raw,catalog:existing?catalog.map(s=>s===existing?record:s):[record,...catalog]};
}
