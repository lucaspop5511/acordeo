import {richLines,progression} from './chart-text.mjs';
import { jsPDF } from 'jspdf';
import {wordGroups} from './music.mjs';
const section=/^(INTRO|VERSE|CHORUS|BRIDGE|OUTRO|PRE[ -]?CHORUS|POST[ -]?CHORUS|INTERLUDE|TAG|STROFA|REFREN|PUNTE|TURN|MODIF\. BRIDGE)(\s*(?:X\s*)?\d+)?$/i;
const chordOnly=/^\[?[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|\d|\+|°)*(?:\/[A-G][#b]?)?\]?$/i;
export function makePDF({title,entries,collection=false,fontData,transpose,color='#3a9693',lyrics=false,fontSize=18}){
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.addFileToVFS('DejaVuSans.ttf',fontData);doc.addFont('DejaVuSans.ttf','DejaVu','normal');doc.setFont('DejaVu');
 doc.setProperties({title,creator:'acordeo',subject:collection?'Listă de cântări':'Cântare'});
 const M=18,W=174,B=278,teal='#0c5b58';let y=22,mod=0,entryTitle='';
 const txt=(t,x,yy,size=11,c='#202626')=>{doc.setFontSize(size);doc.setTextColor(c);doc.text(String(t),x,yy)};
 const width=(t,size)=>{doc.setFontSize(size);return doc.getTextWidth(t)};
 const heading=(name)=>{txt('acordeo',M,13,12,teal);doc.setDrawColor('#d7e5e4');doc.line(M,16,192,16);if(name)txt(name,192-width(name,9),13,9,'#657675');y=24};
 const next=()=>{doc.addPage();heading(entryTitle)};
 const need=(n)=>{if(y+n>B)next()};
 const linesize=Math.max(9,Math.min(18,fontSize*.68)),chsize=Math.max(8,linesize*.82),lh=linesize*.47,full=lyrics?lh+2:lh+7;
 const split=(s,size)=>{doc.setFontSize(size);return doc.splitTextToSize(String(s),W)};
 const pageRecords=[];
 if(collection){heading('Listă de cântări');txt(title,M,y,21,teal);y+=14;txt(entries.length+' cântări · Cuprins',M,y,11,'#657675');y+=13;const tocY=y;for(let i=0;i<entries.length;i++){let name=(i+1)+'. '+entries[i].song.title;let arr=entries[i].arrangement.name+' · '+transpose(entries[i].arrangement.key||entries[i].song.key,entries[i].shift||0);for(const l of split(name,12)){txt(l,M,y,12);y+=6}txt(arr,M+7,y,9,'#657675');y+=10;pageRecords.push({page:1,y:y-17,tocY})}}
 entries.forEach((e,i)=>{
  if(collection||i>0)doc.addPage();entryTitle=e.song.title;heading('');
  const page=doc.getNumberOfPages();if(collection){pageRecords[i].start=page;doc.outline.add(null,e.song.title,{pageNumber:page})}
  for(const line of split(e.song.title,19)){txt(line,M,y,19,teal);y+=9}
  if(e.song.subtitle){for(const l of split(e.song.subtitle,11)){txt(l,M,y,11,'#657675');y+=6}}
  const key=transpose(e.arrangement.key||e.song.key||'C',e.shift||0,(e.arrangement.key||'').includes('b'));txt(e.arrangement.name+'  |  Tonalitate: '+key,M,y,10,teal);y+=11;mod=0;
  const flat=(e.arrangement.key||'').includes('b');const tr=c=>transpose(c,(e.shift||0)+mod,flat);
  function renderLine(groups,hasChords){
   const rowHeight=hasChords?lh+7:lh+1.5;
   let x=M,used=false;
   const flush=()=>{if(used)y+=rowHeight;x=M;used=false;need(rowHeight+2)};
   need(rowHeight+2);
   for(const {word,chords} of groups){
    let chordEnd=0;const labels=hasChords?chords.map(c=>{const label=tr(c.chord);const offset=Math.max(width(word.slice(0,c.offset),linesize),chordEnd);chordEnd=offset+width(label,chsize)+1.3;return {label,offset}}):[];
    const w=Math.max(width(word,linesize),chordEnd)+width(' ',linesize);
    if(x+w>M+W&&used)flush();
    labels.forEach(c=>txt(c.label,x+c.offset,y,chsize,color));
    if(word)txt(word,x,y+(hasChords?5:0),linesize);
    x+=w;used=true;
   }
   if(used)y+=rowHeight;
  }
  for(const {text:raw} of richLines(e.arrangement.lines||[])){const t=raw.trim();if(t==='PAGE_BREAK'){next();continue}if(!t){y+=3;continue}const match=t.match(/^TRANSPOSE(?:\s+KEY)?\s+([+-]?\d+)$/i);if(match){mod+=Number(match[1]);need(10);txt('Modulație în '+transpose(e.arrangement.key||e.song.key||'C',(e.shift||0)+mod),M,y,10,teal);y+=9;continue}
   if(section.test(t)){need(15);y+=3;txt(t,M,y,10,teal);y+=8;continue}
   const run=progression(t);
   if(run){
     need(12);y+=3;txt(run.label,M,y,10,teal);
     let x=M+width(run.label,10)+3;
     if(!lyrics)for(const {chord,sep} of run.tokens){
       const value=chord?tr(chord):sep;
       const w=width(value,chsize);
       if(x+w>M+W){y+=7;need(8);x=M}
       txt(value,x,y,chsize,chord?color:'#657675');x+=w;
     }
     y+=8;continue;
   }
   const chordTokens=t.split(/[\s–—-]+/).filter(Boolean);
   if(chordTokens.length&&chordTokens.every(x=>chordOnly.test(x))){if(!lyrics){need(9);renderLine(chordTokens.map(c=>({word:'',chords:[{chord:c.replace(/[\[\]]/g,''),offset:0}]})),true);}continue}
   renderLine(wordGroups(raw),!lyrics&&raw.includes('['));

  }
 });
 if(collection){doc.setPage(1);pageRecords.forEach(r=>{txt(String(r.start),188,r.y,10,teal);doc.link(M,r.y-6,W,17,{pageNumber:r.start})})}
 const n=doc.getNumberOfPages();for(let p=1;p<=n;p++){doc.setPage(p);doc.setDrawColor('#d7e5e4');doc.line(M,284,192,284);txt('acordeo',M,290,9,teal);txt(p+' / '+n,180,290,9,'#657675')}
 return doc;
}
