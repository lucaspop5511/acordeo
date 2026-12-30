import KeyPicker from './KeyPicker.jsx';
import {originalShift,videoKey} from './music.mjs';
import SortButton from './SortButton.jsx';
import {youtubeId,orderedSongs} from './metadata.mjs';
import {combine,published} from './published.mjs';
import {richLines,progression,isSection} from './chart-text.mjs';
import {keyOptions,indexKey,transpose,shiftTo,wordGroups,resolveEntry,validEntry} from './music.mjs';
import React,{useState,useEffect,useRef} from 'react';import{createRoot}from'react-dom/client';
const icons={menu:'M3 6h18M3 12h18M3 18h18',search:'M15.5 15.5 21 21M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',music:'M9 18V5l12-2v13M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0ZM21 16a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z',layers:'m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',video:'M3 5h18v14H3ZM10 9l5 3-5 3Z',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',settings:'M3 6h18M3 12h18M3 18h18M8 4v4M16 10v4M10 16v4',add:'M12 4v16M4 12h16',close:'m5 5 14 14M19 5 5 19',back:'m15 5-7 7 7 7',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4'};
function PdfIcon(){
  return <svg viewBox="0 0 32 34" aria-hidden="true">
    <path d="M6 17V4a2 2 0 0 1 2-2h10l8 8v7M18 2v8h8M6 27v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3"/>
    <text x="16" y="25" textAnchor="middle" fill="currentColor" stroke="none" fontSize="12" fontWeight="bold">PDF</text>
  </svg>
}
function Icon({name}){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]||icons.music}/></svg>}
const menu=[['all','Toate Cântările','music'],['arrangements','Aranjamente','layers'],['videos','Video','video'],['lists','Liste','list']];
const norm=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const chordColors=[['#3a9693','Turcoaz'],['#0c5b58','Verde închis'],['#2768a9','Albastru'],['#b34f30','Cărămiziu'],['#8a50a8','Violet'],['#333333','Gri închis']];
function parse(raw){let lines=raw.split(/\r?\n/);let header=lines.shift()||'';let fields=header.replace(/^\{|\}$/g,'').split(';').map(s=>s.trim()).filter(Boolean);let video='';lines=lines.filter(l=>{if(/^VIDEO:/i.test(l)){video=l.slice(6).trim();return false}return true});return {fields,lines,video}}
function emphasis(text,styles,start=0){
  const result=[];
  for(let i=0,end;i<text.length;i=end){
    const mask=styles[start+i];
    end=i+1;
    while(end<text.length&&styles[start+end]===mask)end++;
    let part=text.slice(i,end);
    if(mask&2)part=<em key={i}>{part}</em>;
    if(mask&1)part=<strong key={i}>{part}</strong>;
    result.push(part);
  }
  return result;
}
function Sheet({lines,shift,lyrics,baseKey}){let mod=0;return <div className="sheet">{richLines(lines).map(({text:line,styles},i)=>{let t=line.trim();if(t==='PAGE_BREAK')return <div key={i} className="sheet-page-break"/>;if(!t)return <div key={i} style={{height:8}}/>;let m=t.match(/^TRANSPOSE(?:\s+KEY)?\s+([+-]?\d+)$/i);if(m){mod+=Number(m[1]);return <div className="section mod" key={i}>Modulație în {transpose(baseKey,shift+mod)}</div>}const run=progression(t);
if(run)return <div key={i} className="progression"><span className="section">{run.label}</span>{!lyrics&&<span>{run.tokens.map(({chord,sep},j)=>chord?<span className="chord" key={j}>{transpose(chord,shift+mod)}</span>:sep)}</span>}</div>;
let chords=t.split(/[\s–—-]+/).filter(Boolean).every(x=>/^\[?[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|\d|\+|°)*(?:\/[A-G][#b]?)?\]?$/i.test(x));if(chords)return lyrics?null:<div key={i} className="chord-line">{t.split(/[\s–—-]+/).filter(Boolean).map((c,j)=><span className="chord" key={j}>{transpose(c.replace(/[\[\]]/g,''),shift+mod)}</span>)}</div>;
if(isSection(t))return <div className="section" key={i}>{t.replace(/\bVERSE(?=\d|\b)/i,'V').replace(/\bCHORUS(?=\d|\b)/i,'C')}</div>;
let plain='',marks=[];
for(const m of line.matchAll(/\[[^\]]+\]|[^\[]+|\[/g)){
  if(m[0].startsWith('[')&&m[0].endsWith(']'))continue;
  plain+=m[0];marks.push(...styles.slice(m.index,m.index+m[0].length));
}
if(lyrics||!line.includes('['))return <p className="lyric plain-lyric" key={i}>{emphasis(plain,marks)}</p>;
let cursor=0;
return <p key={i} className="lyric word-line">{wordGroups(line).map(({word,chords},j)=>{
  while(cursor<plain.length&&/\s/.test(plain[cursor]))cursor++;
  const start=cursor;cursor+=word.length;
  return <span className="word-group" key={j}>
    <span className="word-chords">{chords.reduce((previous,c,k)=>{
      const badge=<span className="chord">{transpose(c.chord,shift+mod)}</span>;
      if(!c.offset)return <>{previous}{badge}</>;
      // The next badge starts after both the lyric prefix and the preceding badges.
      return <span className="chord-step">
        <span className="chord-anchor">
          <span className="chord-offset" aria-hidden="true">{emphasis(word.slice(0,c.offset),marks,start)}</span>
          {previous&&<span className="chord-before">{previous}</span>}
        </span>
        {badge}
      </span>;
    },null)}</span>
    <span className="whole-word">{word?emphasis(word,marks,start):'\u00a0'}</span>
  </span>
})}</p>})}</div>}
const readLocal=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const Importer=React.lazy(()=>import('./Importer.jsx'));
function App(){
const [menuOpen,setMenuOpen]=useState(false);
useEffect(()=>{
  if(!menuOpen)return;
  const escape=e=>{if(e.key==='Escape')setMenuOpen(false)};
  document.addEventListener('keydown',escape);
  const old=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  return ()=>{document.removeEventListener('keydown',escape);document.documentElement.style.overflow=old};
},[menuOpen]);
const baseSongs=useRef([]);
const [live,setLive]=useState(false);
function mergePublished(result){
  const merged=combine(baseSongs.current,result.entries);
  S(merged);setLive(result.live);return merged;
}
const [songs,S]=useState([]),[page,P]=useState('home'),[searchFrom,SearchFrom]=useState('home'),[songFrom,SongFrom]=useState({page:'all'}),[q,Q]=useState(''),[sort,Sort]=useState('az'),[song,Song]=useState(null),[arr,Arr]=useState(0),[parsed,Parsed]=useState({lines:[],video:''}),[shift,Shift]=useState(0),[lyrics,Lyrics]=useState(false),[settings,Settings]=useState(false),[trans,Trans]=useState(false),[font,Font]=useState(readLocal('font',18)),[color,Color]=useState(readLocal('color','#3a9693')),[group,Group]=useState(''),[lists,Lists]=useState(readLocal('lists',[])),[lid,Lid]=useState(null),[modal,Modal]=useState(''),[val,Val]=useState(''),[toast,Toast]=useState(''),[pdfBusy,PdfBusy]=useState(false),[entry,Entry]=useState(null);const searchRef=useRef(null);
useEffect(()=>{fetch('./songs/catalog.json').then(r=>r.json()).then(async ss=>{const all=await Promise.all(ss.map(async s=>({...s,arrangements:await Promise.all(s.arrangements.map(async a=>{try{let raw=await fetch('./songs/'+a.file).then(r=>r.text());return {...a,...parse(raw)}}catch{return {...a,lines:[],video:''}}}))})));baseSongs.current=all;
let merged=all;
try{merged=mergePublished(await published())}
catch{S(all);Toast('Nu am putut încărca toate cântările publicate.')}
let hash=location.hash.slice(1);if(hash==='import')P('import');
if(hash.startsWith('file=')){
  try{
    const file=decodeURIComponent(hash.slice(5));
    const match=merged.find(s=>s.arrangements.some(a=>a.file===file));
    if(match)open(match,match.arrangements.findIndex(a=>a.file===file));
  }catch{}
}
if(hash.startsWith('arr=')){
  const id=hash.slice(4);
  const match=merged.find(s=>s.arrangements.some(a=>a.pcoArrangement===id));
  if(match)open(match,match.arrangements.findIndex(a=>a.pcoArrangement===id));
}if(hash.startsWith('list=')){try{let x=JSON.parse(decodeURIComponent(atob(hash.slice(5))));if(x.name&&Array.isArray(x.items)&&x.items.length<=12){Lists(old=>[{...x,items:x.items.filter(validEntry)},...old.filter(l=>l.id!==x.id)]);Lid(x.id);P('list')}}catch{}}}).catch(()=>Toast('Biblioteca nu a putut fi încărcată.'))},[]);
useEffect(()=>{localStorage.setItem('lists',JSON.stringify(lists))},[lists]);useEffect(()=>{localStorage.setItem('font',JSON.stringify(font));localStorage.setItem('color',JSON.stringify(color));document.documentElement.style.setProperty('--font',font+'px');document.documentElement.style.setProperty('--chord',color)},[font,color]);useEffect(()=>{if(page==='search')searchRef.current?.focus()},[page]);useEffect(()=>{if(song){Parsed(song.arrangements[arr]||song.arrangements[0])}},[song,arr]);useEffect(()=>{if(toast){let t=setTimeout(()=>Toast(''),3200);return()=>clearTimeout(t)}},[toast]);
async function savePDF(collection=false){
  if(pdfBusy)return;
  PdfBusy(true);
  let tab;
  try{
    const entries=collection?list.items.map(item=>resolveEntry(item,songs)):[{song,arrangement:a,shift}];
    if(!entries.length||entries.some(e=>!e)){
      Toast('Lista conține cântări indisponibile. Verifică lista înainte de export.');
      return;
    }
    // Reserve the tab during the click, before the module and font load.
    tab=window.open('about:blank','_blank');
    if(tab){
      tab.opener=null;
      tab.document.title=collection?list.name:song.title;
      tab.document.body.textContent='Se pregătește PDF-ul…';
    }
    const {downloadPDF}=await import('./pdf-download.js');
    const opened=await downloadPDF({title:collection?list.name:song.title,entries,collection,transpose,color,lyrics:collection?false:lyrics,fontSize:font},tab);
    if(!opened)Toast('Fila nouă nu s-a deschis. PDF-ul a fost descărcat.');
  }catch(e){
    if(tab&&!tab.closed)tab.close();
    console.error(e);Toast('PDF-ul nu a putut fi creat. Încearcă din nou.');
  }finally{PdfBusy(false)}
}
function nav(p){setMenuOpen(false);P(p);Settings(false);Trans(false);window.scrollTo(0,0)}function open(s,a=0,p='song',initialShift=null){if(page!=='song'&&page!=='video')SongFrom({page,group,lid});Song(s);Arr(a);Shift(initialShift??originalShift(s.arrangements[a]));Lyrics(false);nav(p)}function toggleSearch(){if(page==='search'){nav(searchFrom);return}SearchFrom(page);Q('');nav('search')}function openGroup(g){Group(g);nav('group')}function goSongParent(){if(songFrom.page==='group'){openGroup(songFrom.group)}else if(songFrom.page==='list'){Lid(songFrom.lid);nav('list')}else if(songFrom.page==='search'){nav('search')}else nav('all')}function changeKey(k){Shift(shiftTo(a?.key||song?.key||'C',k))}function configureEntry(s,target,index=null,initialArr=0,initialKey=null){const ar=s.arrangements[initialArr]||s.arrangements[0];Entry({songId:s.id,listId:target,index,arrangement:ar.file,key:initialKey||keyOptions[indexKey(videoKey(ar)||ar.key||s.key)]});Modal('entry')}function saveEntry(){const {listId,index,songId,arrangement,key}=entry;const item={songId,arrangement,key};Lists(old=>old.map(l=>l.id!==listId?l:{...l,items:index===null?(l.items.length<12?[...l.items,item]:l.items):l.items.map((v,i)=>i===index?item:v)}));Modal('');Toast(index===null?'Cântarea a fost adăugată.':'Cântarea a fost actualizată.')}function editMove(delta){const {listId,index}=entry;Lists(old=>old.map(l=>{if(l.id!==listId||index+delta<0||index+delta>=l.items.length)return l;let items=[...l.items];[items[index],items[index+delta]]=[items[index+delta],items[index]];return {...l,items}}));Entry({...entry,index:index+delta})}function showModal(m){Modal(m);Val('')}function copy(t){navigator.clipboard?.writeText(t).then(()=>Toast('Copiat!')).catch(()=>Toast('Selectează și copiază codul.'))}const list=lists.find(l=>l.id===lid);function update(items){Lists(old=>old.map(l=>l.id===lid?{...l,items}:l))}function listCode(l){return btoa(encodeURIComponent(JSON.stringify(l)))}function join(){try{const code=val.includes('#list=')?val.split('#list=')[1]:val;const local=lists.find(l=>l.id.toUpperCase()===code.toUpperCase());let x=local||JSON.parse(decodeURIComponent(atob(code)));if(!x.name||!Array.isArray(x.items)||x.items.length>12)throw Error();x={...x,items:x.items.filter(validEntry)};Lists(old=>[x,...old.filter(l=>l.id!==x.id)]);Lid(x.id);Modal('');nav('list')}catch{Toast('Cod invalid. Verifică-l și încearcă din nou.')}}function create(){if(!val.trim())return;let x={name:val.trim(),id:Math.random().toString(36).slice(2,7).toUpperCase(),items:[]};Lists(old=>[x,...old]);Lid(x.id);Modal('');nav('list')}
const ordered=orderedSongs(songs,sort);
const filtered=ordered.filter(s=>norm(s.title+' '+s.subtitle).includes(norm(q)));const groups=[...new Set(songs.flatMap(s=>s.arrangements.map(a=>a.name)))];const videos=songs.flatMap(s=>s.arrangements.map((a,i)=>({s,a,i}))).filter(x=>x.a.video);const a=song?.arrangements[arr],key=transpose(a?.key||song?.key||'C',shift,(a?.key||'').includes('b'));const selectedKey=keyOptions[indexKey(key)];const videoId=youtubeId(a?.video);
const related=a?.name?songs.filter(other=>other.id!==song.id&&other.arrangements.some(item=>item.name===a.name)):[];
const showVideo=page==='song'&&a?.video;
function SongInfo({s}){
  const count=s.arrangements.length;
  const label=count===1?'1 aranjament':count+' aranjamente';
  return <span className="song-info">
    {s.arrangements.some(item=>item.video?.trim())&&<span className="has-video" role="img" aria-label="Are videoclip" title="Are videoclip"><Icon name="video"/></span>}
    <span className="arr-count" role="img" aria-label={label} title={label}>{count}<Icon name="layers"/></span>
  </span>
}
function Row({s,onClick,extra}){return <button className="song-row" onClick={onClick||(()=>open(s))}><span><b>{s.title}</b>{s.subtitle?.trim()&&<small>({s.subtitle})</small>}</span>{extra}</button>}
function Title({icon,children,extra}){return <div className="page-title"><Icon name={icon}/><h1>{children}</h1>{extra}</div>}
function Crumbs({items}){return <nav className="breadcrumbs" aria-label="Navigare">{items.map(([label,fn],i)=><React.Fragment key={i}>{i>0&&<span className="crumb-separator">/</span>}{fn?<button onClick={fn}>{label}</button>:<span aria-current="page">{label}</span>}</React.Fragment>)}</nav>}function Video({x}){return <button className="video-card" onClick={()=>open(x.s,x.i,'video')}><span className="thumb"><Icon name="video"/></span><span><b>{x.s.subtitle||x.s.title} ({transpose(videoKey(x.a)||x.a.key,0)})</b><small>{x.a.name}</small>{x.s.year&&<small>{x.s.year}</small>}</span></button>}
return <><header><button className="icon" aria-label={menuOpen?'Închide meniul':'Meniu'} aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}><Icon name={menuOpen?'close':'menu'}/></button><button className="brand" onClick={()=>nav('home')}>acordeo</button><div className="desktop-nav">{menu.map(([p,n])=><button key={p} className={page===p?'current':''} onClick={()=>nav(p)}>{n}</button>)}</div><button className="icon" aria-label={page==='search'?'Închide căutarea':'Caută'} onClick={toggleSearch}><Icon name={page==='search'?'close':'search'}/></button></header>
{menuOpen&&<div className="menu dark">{menu.map(([p,n,i])=><button key={p} onClick={()=>nav(p)}><Icon name={i}/>{n}</button>)}<button disabled><Icon name="music"/>Negative (în curând)</button></div>}
<div style={{display:"contents"}} inert={menuOpen}>
{page==='import'&&<React.Suspense fallback={<p>Se încarcă…</p>}><Importer live={live} mergePublished={mergePublished} catalog={songs} Sheet={Sheet}/></React.Suspense>}
{page==='home'&&<><section className="hero"><h1>Caută în<br/><strong>{songs.length||0}</strong> Cântări</h1><button className="search-hero" onClick={toggleSearch}><Icon name="search"/><span>Caută...</span></button></section><section className="recent dark"><div className="inner"><h2>Ultimele cântări adăugate</h2>{songs.slice(0,4).map(s=><Row key={s.id} s={s}/>)}<button className="link" onClick={()=>nav('all')}>Toate Cântările</button></div></section></>}
{page==='search'&&<div className="search-page dark"><div className="searchbar"><Icon name="search"/><input ref={searchRef} value={q} onChange={e=>Q(e.target.value)} placeholder="Caută..." aria-label="Caută cântări"/><button onClick={()=>Q('')} aria-label="Șterge"><Icon name="close"/></button></div><div className="result">{filtered.map(s=><Row key={s.id} s={s}/>)}<p className="count">{filtered.length} rezultate</p></div></div>}

{page==='all'&&<main className="wrap catalog-page"><Title icon="music" extra={<SortButton value={sort} onChange={Sort}/>}>Toate Cântările</Title>{ordered.map(s=><Row key={s.id} s={s} extra={<SongInfo s={s}/>}/>)}</main>}
{page==='arrangements'&&<main className="wrap"><Title icon="layers">Aranjamente</Title>{groups.map(g=><button key={g} className="song-row" onClick={()=>{Group(g);nav('group')}}><span><b>{g}</b><small>({songs.filter(s=>s.arrangements.some(a=>a.name===g)).length} cântări)</small></span></button>)}</main>}
{page==='group'&&<main className="wrap"><Title icon="layers"><Crumbs items={[["Aranjamente",()=>nav('arrangements')],[group]]}/></Title>{songs.filter(s=>s.arrangements.some(a=>a.name===group)).map(s=><Row key={s.id} s={s} onClick={()=>open(s,s.arrangements.findIndex(a=>a.name===group))}/>)}</main>}
{page==='videos'&&<main className="wrap"><Title icon="video">Video</Title>{videos.length?videos.map((x,i)=><Video key={i} x={x}/>):<div className="empty">Nu există încă videoclipuri în bibliotecă. Acestea apar automat când adaugi un link VIDEO în fișierul ChordPro.</div>}</main>}
{(page==='song'||page==='video')&&song&&<><main className="wrap song-layout"><Crumbs items={page==='video'?[["Video",()=>nav('videos')],[song.title]]:songFrom.page==='group'?[["Aranjamente",()=>nav('arrangements')],[songFrom.group,goSongParent],[song.title]]:songFrom.page==='list'?[["Liste",()=>nav('lists')],[lists.find(l=>l.id===songFrom.lid)?.name||"Listă",goSongParent],[song.title]]:[[songFrom.page==='search'?"Căutare":"Toate Cântările",goSongParent],[song.title]]}/><div className="song-header"><div><h1>{song.title}</h1>{song.subtitle?.trim()&&<span className="sub">({song.subtitle.trim()})</span>}</div><KeyPicker value={selectedKey} original={videoKey(a)} minor={(a?.key||song.key||'').endsWith('m')} onChange={changeKey}/></div>{page==='video'&&a?.video&&<div className="video-player">{videoId&&/^[\w-]{11}$/.test(videoId)&&<iframe title={song.title+' — '+a.name} src={'https://www.youtube-nocookie.com/embed/'+videoId} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>}<a className="video-external" href={/^https:\/\//.test(a.video)?a.video:'#'} target="_blank" rel="noreferrer"><Icon name="video"/> Deschide pe YouTube</a></div>}<div className="tabs"><button className={lyrics?'active':''} onClick={()=>Lyrics(true)}>Versuri</button><button className={!lyrics?'active':''} onClick={()=>Lyrics(false)}>Acorduri</button></div><div className="toolbar"><span>Aranjament:</span><select value={arr} onChange={e=>{Arr(Number(e.target.value));Shift(originalShift(song.arrangements[Number(e.target.value)]))}}>{song.arrangements.map((a,i)=><option value={i} key={i}>{a.name}</option>)}</select><button className="settings" aria-label="Opțiuni afișare" aria-expanded={settings} onClick={()=>Settings(!settings)}><Icon name="settings"/></button>{settings&&<><div className="options-dismiss" onClick={()=>Settings(false)}/><div className="options" role="dialog" aria-label="Opțiuni afișare"><div>Mărime Font</div><div className="font-controls"><button aria-label="Micșorează fontul" disabled={font<=14} onClick={()=>Font(Math.max(14,font-1))}>−</button><b>{font}px</b><button aria-label="Mărește fontul" disabled={font>=28} onClick={()=>Font(Math.min(28,font+1))}>+</button></div><hr className="divider"/><div>Culoare Acorduri</div><div className="color-options">{chordColors.map(([c,n])=><button key={c} className={color===c?'selected':''} style={{background:c}} aria-label={n} aria-pressed={color===c} title={n} onClick={()=>Color(c)}>{color===c?'✓':''}</button>)}</div></div></>}</div><Sheet lines={parsed.lines||[]} shift={shift} lyrics={lyrics} baseKey={a?.key||song.key||'C'}/><hr className="divider"/><div className="song-actions"><button className="secondary" onClick={()=>showModal('addSong')}>Adaugă în listă</button><button className="secondary pdf-icon" title="Deschide în PDF" aria-label="Deschide cântarea în PDF într-o filă nouă" disabled={pdfBusy||!a} onClick={()=>savePDF(false)}><PdfIcon/></button></div></main>{(showVideo||related.length>0)&&<section className="related dark"><div className="inner">
  {showVideo&&<div className="related-video"><Video x={{s:song,a,i:arr}}/></div>}
  {related.length>0&&<>
    <h2>Mai multe de la {a.name}</h2>
    {related.map(s=><Row key={s.id} s={s} onClick={()=>open(s,s.arrangements.findIndex(other=>other.name===a.name))}/>)}
    <button className="link" onClick={()=>openGroup(a.name)}>Vezi Toate</button>
  </>}
</div></section>}</>}
{page==='lists'&&<main className="wrap"><Title icon="list">Liste</Title><div className="actions"><button className="secondary" onClick={()=>showModal('new')}>Creează o Listă nouă</button><button className="primary" onClick={()=>showModal('join')}>Adaugă Cod</button></div><h2 style={{fontSize:18}}>Liste recente</h2>{lists.length?lists.map(l=><button className="song-row" key={l.id} onClick={()=>{Lid(l.id);nav('list')}}><span><b>{l.name}</b><small>{l.items.length} cântări</small></span><span className="list-code">{l.id}</span></button>):<div className="empty">Nicio listă încă. Creează o listă pentru următoarea întâlnire sau adaugă codul unei liste primite.</div>}</main>}
{page==='list'&&list&&<main className="wrap"><Title icon="list" extra={<span className="list-code">{list.id}</span>}><Crumbs items={[["Liste",()=>nav('lists')],[list.name]]}/></Title><p className="note">{list.items.length}/12 cântări · Salvată pe acest dispozitiv</p><div className="actions"><button className="primary" disabled={list.items.length>=12} onClick={()=>showModal('pick')}>Adaugă cântare</button><button className="secondary" onClick={()=>showModal('share')}>Distribuie lista</button><button className="secondary pdf-icon" title="Deschide lista PDF într-o filă nouă" aria-label="Deschide lista PDF într-o filă nouă" disabled={pdfBusy||!list.items.length} onClick={()=>savePDF(true)}><PdfIcon/></button></div>{!list.items.length&&<div className="empty">Lista este goală.</div>}{list.items.map((item,i)=>{const r=resolveEntry(item,songs);return <div className="list-choice" key={i}><button className="list-song" onClick={()=>r&&open(r.song,r.song.arrangements.indexOf(r.arrangement),'song',r.shift)}><b>{i+1}. {r?.song.title|| (typeof item==='string'?item:item.songId)}</b>{r&&<small>{r.arrangement.name} · {transpose(r.arrangement.key||r.song.key,r.shift)}</small>}</button><button className="smallbtn" aria-label="Editează cântarea" onClick={()=>r?configureEntry(r.song,list.id,i,r.song.arrangements.indexOf(r.arrangement),r.key):(Entry({listId:list.id,index:i,songId:typeof item==='string'?item:item.songId}),Modal('entry'))}><Icon name="settings"/></button></div>})}</main>}
{modal&&<div className="modal-overlay" onClick={()=>Modal('')}><div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><button style={{float:'right'}} onClick={()=>Modal('')} aria-label="Închide"><Icon name="close"/></button>{modal==='new'&&<><h2>Listă nouă</h2><input autoFocus placeholder="Numele listei" value={val} onChange={e=>Val(e.target.value)} onKeyDown={e=>e.key==='Enter'&&create()}/><button className="primary" onClick={create}>Creează lista</button></>}{modal==='join'&&<><h2>Adaugă Cod</h2><input autoFocus placeholder="Cod sau link de distribuire" value={val} onChange={e=>Val(e.target.value)} onKeyDown={e=>e.key==='Enter'&&join()}/><button className="primary" onClick={join}>Adaugă lista</button></>}{modal==='pick'&&<><h2>Adaugă cântare</h2><input placeholder="Caută..." value={val} onChange={e=>Val(e.target.value)}/>{songs.filter(s=>norm(s.title+' '+s.subtitle).includes(norm(val))).map(s=><Row s={s} key={s.id} onClick={()=>{if(list.items.length>=12)return;configureEntry(s,list.id)}}/>)}</>}{modal==='entry'&&entry&&(()=>{const es=songs.find(s=>s.id===entry.songId);const ea=es?.arrangements.find(a=>a.file===entry.arrangement)||es?.arrangements[0];const el=lists.find(l=>l.id===entry.listId);return <><h2>{entry.index===null?'Adaugă cântare':'Editează cântarea'}</h2><p>{es?.title||'Cântare indisponibilă'}</p>{es&&<><label className="entry-label">Aranjament<select value={ea.file} onChange={e=>{const ar=es.arrangements.find(a=>a.file===e.target.value);Entry({...entry,arrangement:ar.file,key:keyOptions[indexKey(videoKey(ar)||ar.key||es.key)]})}}>{es.arrangements.map(a=><option key={a.file} value={a.file}>{a.name}</option>)}</select></label><label className="entry-label">Tonalitate<select value={entry.key} onChange={e=>Entry({...entry,key:e.target.value})}>{keyOptions.map(k=><option key={k} value={k}>{k}{(ea.key||es.key).endsWith('m')?'m':''}{videoKey(ea)&&indexKey(videoKey(ea))===indexKey(k)?' · Tonalitate Video':''}</option>)}</select></label><button className="primary" onClick={saveEntry}>Salvează</button></>}{entry.index!==null&&<div className="entry-actions"><button className="secondary" disabled={entry.index===0} onClick={()=>editMove(-1)}>Mută sus</button><button className="secondary" disabled={entry.index===el.items.length-1} onClick={()=>editMove(1)}>Mută jos</button><button className="secondary remove-entry" onClick={()=>{Lists(old=>old.map(l=>l.id===entry.listId?{...l,items:l.items.filter((_,i)=>i!==entry.index)}:l));Modal('')}}>Elimină</button></div>}</>})()}{modal==='share'&&<><h2>Distribuie lista</h2><p>Codul scurt funcționează pe acest dispozitiv. Trimite linkul complet pentru a importa lista pe alt dispozitiv.</p><input readOnly value={location.origin+location.pathname+'#list='+listCode(list)}/><div className="actions"><button className="primary" onClick={()=>copy(location.origin+location.pathname+'#list='+listCode(list))}>Copiază link</button><button className="secondary" onClick={()=>copy(listCode(list))}>Copiază cod</button></div></>}{modal==='addSong'&&<><h2>Adaugă în listă</h2>{lists.length?lists.map(l=><button className="song-row" key={l.id} disabled={l.items.length>=12} onClick={()=>{configureEntry(song,l.id,null,arr,selectedKey)}}>{l.name} ({l.items.length}/12)</button>):<p>Mai întâi creează o listă în secțiunea Liste.</p>}<button className="secondary" onClick={()=>{Modal('');nav('lists')}}>Deschide Liste</button></>}</div></div>}{toast&&<div role="status" className="toast">{toast}</div>}</div></>}
createRoot(document.getElementById('app')).render(<App/>)
