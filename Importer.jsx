import {published} from './published.mjs';
import React,{useState} from 'react';
import {clean,matches,prepare,chartLines,hasChords,convertChart} from './planning.mjs';
import './importer.css';

async function collect(key,song=''){
  const items=[];
  let offset=0;
  do {
    const response=await fetch('/api/planning',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({song,offset})});
    const result=await response.json().catch(()=>({error:'Serviciul de import nu este disponibil.'}));
    if(!response.ok||result.error) throw Error(result.error||'Conexiune indisponibilă.');
    items.push(...result.items);
    offset=result.next;
  }while(offset!==null);
  return items;
}

export default function Importer({catalog,Sheet,live,mergePublished}){
  const [title,rename]=useState(''),[saved,setSaved]=useState(null);
  const [key,setKey]=useState(''),[songs,setSongs]=useState(null),[query,setQuery]=useState('');
  const [song,select]=useState(null),[arrs,setArrs]=useState([]),[arr,edit]=useState(null);
  const [busy,wait]=useState(false),[error,fail]=useState(''),[target,link]=useState('');
  const [demo,example]=useState(false),[onlyNew,filter]=useState(false);
  async function run(fn){
    wait(true);fail('');
    try{await fn()}catch(e){fail(e.message)}finally{wait(false)}
  }
  function choose(s){
    select(s);rename(s?.title||"");setSaved(null);edit(null);setArrs([]);fail('');
    if(!s)return;
    const hits=matches(s,catalog);
    link(hits.find(x=>x.pcoSong===s.id)?.id || (hits.length?'?':''));
    run(async()=>{
      const rows=demo?[{id:'901',name:'Acustic',key:'D',chart:'VERSE 1\nÎn [D]zori se-aprinde [G]cerul\n[A/C#]Pașii mei se [Bm7]aud\n\nCHORUS\n[G]Cânt din [D]nou'},{id:'902',name:'Pian',key:'D',chart:'VERSE 1\n   D             G\nÎn zori se-aprinde cerul\nA/C#      Bm7\nPașii mei se aud'}]:await collect(key,s.id);
      setArrs(rows.map(x=>({...x,...convertChart(x.chart),original:x.chart})));
    });
  }
  function payload(){
    return {song:{id:song.id,title:title.trim()},arr:{id:arr.id,name:arr.name.trim(),key:arr.key.trim(),chart:arr.chart},target:target==='!'?'':target,distinct:target==='!'};
  }
  async function approve(){
    if(!live||busy||demo)return;
    const data=payload();
    const snapshot=await published();
    const current=mergePublished(snapshot);
    prepare(data,current);
    const response=await fetch('/api/published',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({...data,approve:true})});
    if(!response.ok){
      const result=await response.json().catch(()=>({}));
      throw Error(result.error||'Publicarea nu a fost confirmată.');
    }
    const updated=mergePublished(await published());
    const record=updated.find(s=>s.arrangements.some(a=>a.pcoArrangement===arr.id));
    if(!record)throw Error('Salvarea nu a fost confirmată în catalog. Verifică biblioteca.');
    setSaved({title:record.title,id:arr.id});
    link(record.id);edit(null);
  }
  function download(){
    fail('');
    try{
      const data=payload();
      prepare(data,catalog);
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='acordeo-'+song.id+'-'+arr.id+'.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    }catch(e){fail(e.message)}
  }
  const hits=song?matches({...song,title},catalog):[];
  const destination=catalog.find(s=>s.id===target);
  const visible=songs?.filter(s=>clean(s.title+' '+s.author).includes(clean(query))&&(!onlyNew||!matches(s,catalog).length));
  return <main className="wrap pco">
    <small>PLANNING CENTER SERVICES</small>
    <h1>Import ChordPro</h1>
    {!songs?<form onSubmit={e=>{e.preventDefault();run(async()=>setSongs((await collect(key)).sort((a,b)=>a.title.localeCompare(b.title,'ro'))))}}>
      <p>Compară biblioteca din Services cu cele {catalog.length} cântări din Acordeo. Deschide o cântare pentru a verifica aranjamentele scrise în editor.</p>
      <label>Cod de acces Acordeo<input type="password" autoComplete="off" required value={key} onChange={e=>setKey(e.target.value)}/></label>
      <p>Folosește codul privat de import. Nu introduce parola sau tokenul Planning Center.</p>
      <div className="actions"><button disabled={busy} className="primary">Conectează biblioteca</button>
      <button disabled={busy} type="button" className="secondary" onClick={()=>{fail('');example(true);setKey('');setSongs([{id:'801',title:'În zori',author:'Exemplu'},{id:'802',title:'Amagire',author:'Exemplu'}])}}>Încearcă un exemplu</button></div>
    </form>:<>
      <div className="pcobar"><button disabled={busy} onClick={()=>{if(song)choose(null);else{setSongs(null);example(false);setKey('');setQuery('');filter(false);fail('')}}}>{song?'Înapoi la bibliotecă':demo?'Închide exemplul':'Deconectare'}</button>
      {demo&&<b>Exemplu · date fictive</b>}</div>
      {!song?<><input aria-label="Caută în Services" placeholder="Titlu sau autor" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="pcobar"><span>{visible.length} din {songs.length}</span><label><input type="checkbox" checked={onlyNew} onChange={e=>filter(e.target.checked)}/> Fără potriviri</label></div>
      {visible.map(s=>{
        const found=matches(s,catalog);
        return <button className="song-row" key={s.id} onClick={()=>choose(s)}><span><b>{s.title}</b><small>{s.author}</small></span><em>{found.some(x=>x.pcoSong===s.id)?'Asociată':found.length?'Posibil duplicat':'Nouă'}</em></button>
      })}</>:<>
      <h2>{song.title}</h2>
      {saved&&<div className="published-note" role="status">„{saved.title}” este pe site. <a href={'/#arr='+saved.id} target="_blank" rel="noopener noreferrer">Deschide cântarea</a></div>}
      {!busy&&!error&&!arrs.length&&<p>Planning Center nu a returnat text din editor pentru niciun aranjament activ.</p>}
      {arrs.map(x=>{
        const used=catalog.some(s=>s.arrangements.some(a=>a.pcoArrangement===x.id));
        return <button key={x.id} className="song-row" disabled={used||busy} onClick={()=>{setSaved(null);edit(x);fail('')}}><b>{x.name} · {x.key||'?'}</b><em>{used?'Importat':x.format}</em></button>
      })}
      {arr&&<fieldset disabled={busy} className="review">
        <label>Titlul cântării<input value={title} disabled={!!destination} onChange={e=>{
          rename(e.target.value);link(matches({...song,title:e.target.value},catalog).length?'?':'');
        }}/></label>
        {hits.length>0&&<label>Potrivire în Acordeo<select value={target} disabled={hits.some(s=>s.pcoSong===song.id)} onChange={e=>link(e.target.value)}>
          <option value="?" disabled>Alege o variantă</option>{hits.filter(s=>!s.pcoSong||s.pcoSong===song.id).map(s=><option key={s.id} value={s.id}>Adaugă la {s.title} ({s.key})</option>)}<option value="!">Este o cântare diferită</option></select></label>}
        <div className="pcobar"><label>Aranjament<input value={arr.name} onChange={e=>edit({...arr,name:e.target.value})}/></label>
        <label>Tonalitate<input value={arr.key} onChange={e=>edit({...arr,key:e.target.value})}/></label></div>
        <details key={arr.id}><summary>Original din Planning Center</summary><pre>{arr.original}</pre></details>
        {arr.pairs>0&&<p>Am aliniat acordurile după poziția lor în text. Verifică pozițiile înainte de import.</p>}
        <label>Text pentru import<textarea spellCheck={false} rows={7} value={arr.chart} onChange={e=>{edit({...arr,chart:e.target.value});fail('')}}/></label>
        {!hasChords(arr.chart)&&<p>Nu am recunoscut acorduri. Le poți marca aici, de exemplu [G]Cânt. Originalul rămâne neschimbat.</p>}
        <h3>Previzualizare</h3>
        <Sheet lines={chartLines(arr.chart)} shift={0} lyrics={false} baseKey={arr.key||'C'}/>
        <div className="publish-area">
          {demo?<p>Publicarea este dezactivată în exemplu.</p>:live?
            <p>{destination?'Adaugi un aranjament la':'Publici'} <b>„{destination?.title||title}”</b> · {arr.name} ({arr.key}) pe Acordeo. Toți vizitatorii vor vedea versiunea de mai sus. Originalul din Planning Center rămâne neschimbat.</p>:
            <p>Publicarea este disponibilă pe <a href="https://acordeo.vercel.app/#import">site-ul principal</a> când catalogul este conectat.</p>}
          <button type="button" className="primary" disabled={!live||demo||busy||target==='?'||!title.trim()||!hasChords(arr.chart)}
            onClick={()=>run(approve)}>{busy?'Se verifică publicarea…':'Aprobă și publică'}</button>
        </div>
        <button className="secondary" disabled={demo||target==='?'||!hasChords(arr.chart)} onClick={download}>Descarcă JSON</button>
      </fieldset>}
      </>}
    </>}
    {busy&&!arr&&<p role="status">Se încarcă din Planning Center…</p>}
    {error&&<p role="alert">{error}</p>}
  </main>
}
