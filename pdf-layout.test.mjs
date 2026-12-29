import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makePDF} from './pdf-layout.mjs';
import {transpose} from './music.mjs';

const fontData=readFileSync(new URL('./assets/DejaVuSans.ttf',import.meta.url)).toString('base64');
const entry={song:{title:'În zori'},arrangement:{name:'Acustic',key:'D',lines:[
  'INTRO: D - A','VERSE 1','[D] În [A/C#]zori','G - Bm7'
]},shift:3};
test('list PDF keeps one linked index and one start page per song',()=>{
  const pdf=makePDF({title:'Duminică',fontData,collection:true,entries:[entry,entry],transpose});
  assert.equal(pdf.getNumberOfPages(),3);
  assert.ok(pdf.internal.pages[1].length);
  assert.deepEqual(pdf.internal.getPageInfo(1).pageContext.annotations.map(a=>a.options.pageNumber),[2,3]);
  assert.ok(pdf.output('arraybuffer').byteLength>1000);
});
test('all chord formats have filled badges, lyrics-only pages have none',()=>{
  const render=lyrics=>makePDF({title:'Test',fontData,entries:[entry],transpose,color:'#0c5b58',lyrics});
  const fills=pdf=>pdf.internal.pages[1].filter(op=>op==='f').length;
  assert.equal(fills(render(false)),6);
  assert.equal(fills(render(true)),0);
});
