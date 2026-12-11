import { jsPDF } from 'jspdf';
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
 if(collection){heading('Listă de cântări');txt(title,M,y,21,teal);y+=14;txt(entries.length+' cântări · Cuprins',M,y,11,'#657675');y+=13;const tocY=y;for(let i=0;i<entries.length;i++){let name=(i+1)+'. '+entries[i].song.title;let arr=entries[i].arrangement.name;for(const l of split(name,12)){txt(l,M,y,12);y+=6}txt(arr,M+7,y,9,'#657675');y+=10;pageRecords.push({page:1,y:y-17,tocY})}}
 entries.forEach((e,i)=>{
  if(collection||i>0)doc.addPage();entryTitle=e.song.title;heading('');
  const page=doc.getNumberOfPages();if(collection){pageRecords[i].start=page;doc.outline.add(null,e.song.title,{pageNumber:page})}
  for(const line of split(e.song.title,19)){txt(line,M,y,19,teal);y+=9}
  if(e.song.subtitle){for(const l of split(e.song.subtitle,11)){txt(l,M,y,11,'#657675');y+=6}}
  const key=transpose(e.arrangement.key||e.song.key||'C',e.shift||0,(e.arrangement.key||'').includes('b'));txt(e.arrangement.name+'  |  Tonalitate: '+key,M,y,10,teal);y+=11;mod=0;
  const flat=(e.arrangement.key||'').includes('b');const tr=c=>transpose(c,(e.shift||0)+mod,flat);
  function renderLine(parts){
   let x=M;let used=false;
   const flush=()=>{if(used){y+=full;used=false;}x=M;need(full+2)};
   need(full+2);
   for(const [ch,ly] of parts){
    const words=ly.match(/\S+\s*|\s+/g)||[''];let first=true;
    for(const word of words){
     const chord=first?ch:'';first=false;
     const w=Math.max(width(word,linesize),!lyrics&&chord?width(chord,chsize)+1.5:0);
     if(w>W){const chunks=split(word,linesize);for(let j=0;j<chunks.length;j++){if(used)flush();if(!lyrics&&chord&&j===0)txt(chord,M,y,chsize,color);txt(chunks[j],M,y+(lyrics?0:5),linesize);used=true;flush()}continue}
     if(x+w>M+W&&used)flush();
     if(!lyrics&&chord)txt(chord,x,y,chsize,color);
     if(word)txt(word,x,y+(lyrics?0:5),linesize);
     x+=w;used=true;
    }
   }
   if(used)y+=full;
  }
  for(const raw of e.arrangement.lines||[]){const t=raw.trim();if(t==='PAGE_BREAK'){next();continue}if(!t){y+=3;continue}const match=t.match(/^TRANSPOSE(?:\s+KEY)?\s+([+-]?\d+)$/i);if(match){mod+=Number(match[1]);if(!lyrics){need(10);txt('Modulație '+match[1]+' semitonuri',M,y,9,teal);y+=9}continue}
   if(section.test(t)){need(15);y+=3;txt(t,M,y,10,teal);y+=8;continue}
   const chordTokens=t.split(/[\s–—-]+/).filter(Boolean);
   if(chordTokens.length&&chordTokens.every(x=>chordOnly.test(x))){if(!lyrics){need(9);renderLine(chordTokens.map(c=>[tr(c.replace(/[\[\]]/g,'')),'   ']));}continue}
   if(lyrics){renderLine([['',raw.replace(/\[[^\]]+\]/g,'')]]);continue}
   const p=raw.split(/(\[[^\]]+\])/g);const parts=[];if(p[0])parts.push(['',p[0]]);for(let j=1;j<p.length;j+=2)parts.push([tr(p[j].slice(1,-1)),p[j+1]||'']);renderLine(parts);
  }
 });
 if(collection){doc.setPage(1);pageRecords.forEach(r=>{txt(String(r.start),188,r.y,10,teal);doc.link(M,r.y-6,W,17,{pageNumber:r.start})})}
 const n=doc.getNumberOfPages();for(let p=1;p<=n;p++){doc.setPage(p);doc.setDrawColor('#d7e5e4');doc.line(M,284,192,284);txt('acordeo',M,290,9,teal);txt(p+' / '+n,180,290,9,'#657675')}
 return doc;
}
