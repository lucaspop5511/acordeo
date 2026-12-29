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
 const linesize=Math.max(9,Math.min(18,fontSize*.68)),chsize=Math.max(8,linesize*.82),lh=linesize*.47;
 const em=chsize*25.4/72,pad=em*.31,boxHeight=em*1.38;
 const badgeWidth=label=>width(label,chsize)+2*pad;
 function badge(label,x,baseline){
   doc.setFillColor(color);
   doc.roundedRect(x,baseline-em*1.04,badgeWidth(label),boxHeight,.85,.85,'F');
   txt(label,x+pad,baseline,chsize,'#ffffff');
 }
 const split=(s,size)=>{doc.setFontSize(size);return doc.splitTextToSize(String(s),W)};
 const pageRecords=[];
 if(collection){
   heading('Listă de cântări');
   for(const l of split(title,21)){need(12);txt(l,M,y,21,teal);y+=10}
   y+=4;
   txt(entries.length+(entries.length===1?' cântare':' cântări')+' · Cuprins',M,y,11,'#657675');y+=13;
   entries.forEach(({song,arrangement,shift},i)=>{
     const info=arrangement.name+' · '+transpose(arrangement.key||song.key,shift||0);
     doc.setFontSize(12);
     const names=doc.splitTextToSize((i+1)+'. '+song.title,W-16);
     doc.setFontSize(9);
     const details=doc.splitTextToSize(info,W-22);
     const height=names.length*6+details.length*5+5;
     need(height);
     pageRecords.push({page:doc.getNumberOfPages(),y,height});
     for(const l of names){txt(l,M,y,12);y+=6}
     for(const l of details){txt(l,M+7,y,9,'#657675');y+=5}
     y+=5;
   });
 }
 entries.forEach((e,i)=>{
  if(collection||i>0)doc.addPage();entryTitle=e.song.title;heading('');
  const page=doc.getNumberOfPages();if(collection){pageRecords[i].start=page;doc.outline.add(null,e.song.title,{pageNumber:page})}
  for(const line of split(e.song.title,19)){txt(line,M,y,19,teal);y+=9}
  if(e.song.subtitle){for(const l of split(e.song.subtitle,11)){txt(l,M,y,11,'#657675');y+=6}}
  const key=transpose(e.arrangement.key||e.song.key||'C',e.shift||0,(e.arrangement.key||'').includes('b'));txt(e.arrangement.name+'  |  Tonalitate: '+key,M,y,10,teal);y+=11;mod=0;
  const flat=(e.arrangement.key||'').includes('b');const tr=c=>transpose(c,(e.shift||0)+mod,flat);
  function renderLine(groups,hasChords){
   const vocalOffset=boxHeight+1.1;
   const rowHeight=hasChords?(groups.some(g=>g.word)?vocalOffset+lh+1.4:boxHeight+2.2):lh+1.5;
   let x=M,used=false;
   const flush=()=>{if(used)y+=rowHeight;x=M;used=false;need(rowHeight+2)};
   need(rowHeight+2);
   for(const {word,chords} of groups){
    let chordEnd=0;const labels=hasChords?chords.map(c=>{const label=tr(c.chord);const offset=Math.max(width(word.slice(0,c.offset),linesize),chordEnd);chordEnd=offset+badgeWidth(label)+.8;return {label,offset}}):[];
    const w=Math.max(width(word,linesize),chordEnd)+width(' ',linesize);
    if(x+w>M+W&&used)flush();
    labels.forEach(c=>badge(c.label,x+c.offset,y));
    if(word)txt(word,x,y+(hasChords?vocalOffset:0),linesize);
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
       const w=chord?badgeWidth(value)+.65:width(value,chsize);
       if(x+w>M+W){y+=boxHeight+2;need(boxHeight+2);x=M}
       if(chord)badge(value,x,y);else txt(value,x,y,chsize,'#657675');x+=w;
     }
     y+=8;continue;
   }
   const chordTokens=t.split(/[\s–—-]+/).filter(Boolean);
   if(chordTokens.length&&chordTokens.every(x=>chordOnly.test(x))){if(!lyrics){need(9);renderLine(chordTokens.map(c=>({word:'',chords:[{chord:c.replace(/[\[\]]/g,''),offset:0}]})),true);}continue}
   renderLine(wordGroups(raw),!lyrics&&raw.includes('['));

  }
 });
 if(collection)pageRecords.forEach(r=>{doc.setPage(r.page);txt(String(r.start),192-width(String(r.start),10),r.y,10,teal);doc.link(M,r.y-5,W,r.height,{pageNumber:r.start})});
 const n=doc.getNumberOfPages();for(let p=1;p<=n;p++){doc.setPage(p);doc.setDrawColor('#d7e5e4');doc.line(M,284,192,284);txt('acordeo',M,290,9,teal);txt(p+' / '+n,180,290,9,'#657675')}
 return doc;
}
