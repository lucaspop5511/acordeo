// Treat editor markup as data. Only emphasis and line breaks carry meaning.
export function richLines(lines) {
  let bold=0,italic=0;
  const rows=[];
  for(const raw of lines){
    let text='',styles=[];
    const finish=()=>{rows.push({text,styles});text='';styles=[]};
    const source=raw.replace(/&(?:lt|gt|amp|nbsp|quot|#39);/gi,x=>({
      '&lt;':'<','&gt;':'>','&amp;':'&','&nbsp;':' ','&quot;':'"','&#39;':"'"
    })[x.toLowerCase()]);
    for(const part of source.split(/(<\/?[a-z][^>]*>)/gi)){
      const tag=part.match(/^<(\/?)([a-z]+)\b[^>]*>$/i);
      if(tag){
        const delta=tag[1]?-1:1;
        switch(tag[2].toLowerCase()){
          case 'b':case 'strong':bold=Math.max(0,bold+delta);break;
          case 'i':case 'em':italic=Math.max(0,italic+delta);break;
          case 'br':finish();break;
          case 'p':case 'div':if(text)finish();break;
        }
        continue;
      }
      text+=part;
      for(let j=0;j<part.length;j++)styles.push((bold?1:0)|(italic?2:0));
    }
    if(text||!/<(?:br|p|div)\b/i.test(source))finish();
  }
  return rows;
}

export function progression(text){
  const m=text.trim().match(/^(INTRO|OUTRO|INTERLUDE|SOLO|INSTRUMENTAL|TURN|TAG|BRIDGE|VERSE|CHORUS|REFREN|STROF[ĂA])(\s*\d*)\s*:\s*(.+)$/i);
  if(!m)return null;
  const parts=m[3].split(/(\s+|[-–—|]+)/).filter(Boolean);
  const tokens=[];
  for(const part of parts){
    if(/^[\s–—|-]+$/.test(part)){tokens.push({sep:part});continue}
    const chord=part.replace(/^\[([^\]]+)\]$/,'$1');
    if(!/^[A-G][#b]?(?:maj|min|dim|aug|add|sus|no|alt|[mM0-9#+b°ø(),Δ])*(?:\/(?:[A-G][#b]?|\d+))?$/.test(chord))return null;
    tokens.push({chord});
  }
  return tokens.some(t=>t.chord)?{label:m[1]+m[2].trimEnd()+':',tokens}:null;
}

// Chord rows, labeled progressions and control directives take precedence.
const namedSection=/^(INTRO|VERSE|CHORUS|BRIDGE|OUTRO|PRE[ -]?CHORUS|POST[ -]?CHORUS|INTERLUDE|TAG|STROFA|REFREN|PUNTE|TURN|MODIF\. BRIDGE)(\s*(?:X\s*)?\d+)?$/i;
export function isSection(text){
  return namedSection.test(text) ||
    (/\p{Lu}/u.test(text) && text===text.toUpperCase() && !/[\[\]{}]/.test(text));
}
