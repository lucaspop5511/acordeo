import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{page} from './api/planning.mjs';
import {matches,prepare,hasChords,chartLines} from './planning.mjs';
const input={song:{id:'10',title:'Mărețul Har'},arr:{id:'20',key:'Cm',name:'Band',chart:'{title: X}\n{start_of_verse: 1}\n[Ab/C]Cân[Gsus4]tec\n{eov}'}};
const existing=[{title:'Har, Maretul!',id:'old',arrangements:[{name:'Clasic'}]}];
test('Romanian title match requires review before adding',()=>{
 assert.equal(matches(input.song,existing).length,1);
 assert.throws(()=>prepare(input,existing),/dublură/);
 const result=prepare({...input,target:'old'},existing);
 assert.equal(result.catalog[0].arrangements.length,2);
 assert.equal(existing[0].arrangements.length,1);
 assert.throws(()=>prepare(input,result.catalog),/deja/);
});
test('ChordPro directives and exact chord positions',()=>{
 assert.deepEqual(chartLines(input.arr.chart),['VERSE 1','[Ab/C]Cân[Gsus4]tec']);
 assert.ok(hasChords('[F#m7/B]'));
 assert.ok(!hasChords('[Chorus]'));
 assert.match(prepare(input,[]).raw,/VERSE 1\n\[Ab\/C\]Cân/);
 assert.throws(()=>prepare({...input,song:{...input.song,id:'../abc'}},[]));
});
test('Only built-in charts are returned, pagination stays on fixed origin',async()=>{
 const data=await page('10',100,'test',async url=>{
   assert.equal(url.href,'https://api.planningcenteronline.com/services/v2/songs/10/arrangements?per_page=100&offset=100');
   return Response.json({data:[{id:'20',attributes:{chord_chart:'[D]Test',notes:'private'}},{id:'21',attributes:{lyrics:'abc',attachment:'file.pdf'}}],links:{next:'https://example.org'}});
 });
 assert.deepEqual(data,{items:[{id:'20',name:'Clasic',key:'',chart:'[D]Test'}],next:102});
});
test('Reject missing configuration, wrong access and invalid requests',async()=>{
 const res={setHeader(){},status(code){this.code=code;return this},json(){}};
 const req={method:'POST',headers:{}};
 delete process.env.ACORDEO_IMPORT_KEY;
 await handler(req,res);assert.equal(res.code,503);
 Object.assign(process.env,{PCO_APP_ID:'example',PCO_SECRET:'example',ACORDEO_IMPORT_KEY:'x'.repeat(32)});
 await handler(req,res);assert.equal(res.code,401);
 req.headers.authorization='Bearer '+process.env.ACORDEO_IMPORT_KEY;
 req.body={song:'../other'};await handler(req,res);assert.equal(res.code,400);
});
import {convertChart} from './planning.mjs';
test('legacy rows align by column and retain syllables and slash chords',()=>{
 const source='VERSE 1\r\nD    G/B   Am7\r\nCânt astăzi iar';
 const result=convertChart(source);
 assert.equal(result.chart,'VERSE 1\n[D]Cânt [G/B]astăzi [Am7]iar');
 assert.equal(result.pairs,1);
 assert.equal(convertChart('  E\nÎnalt').chart,'În[E]alt');
 assert.equal(convertChart('Am\nAcum').chart,'[Am]Acum');
});
test('mixed charts keep existing brackets and separate instrumental passages',()=>{
 const result=convertChart('INTRO\nD - G/B\nVERSE 1\n[D]Cânt\nG      A\nAstăzi iar\n\nBm\nCHORUS\n[D]Da');
 assert.equal(result.chart,'INTRO\n[D] - [G/B]\nVERSE 1\n[D]Cânt\n[G]Astăzi [A]iar\n\n[Bm]\nCHORUS\n[D]Da');
 assert.equal(convertChart(result.chart).chart,result.chart);
});
test('tabs, trailing chords, repeated spaces and lyrics without chords',()=>{
 assert.equal(convertChart('F#m7\tBb\nCânt    azi').chart,'[F#m7]Cânt    [Bb]azi');
 assert.equal(convertChart('C     G    D\nDa').chart,'[C]Da[G][D]');
 assert.equal(convertChart('Am fost aici\nE bine').format,'De verificat');
 assert.equal(convertChart('[G]Da\n[Am]Azi').chart,'[G]Da\n[Am]Azi');
});
test('converted chart reaches the catalog without moving chords a second time',()=>{
 const {chart}=convertChart('Cm    Fm\nPașii mei');
 assert.match(prepare({...input,arr:{...input.arr,chart}},[]).raw,/\[Cm\]Pașii \[Fm\]mei/);
});
import {richLines,progression,isSection} from './chart-text.mjs';
import {wordGroups,transpose} from './music.mjs';
test('emphasis nests without rendering editor attributes or other tags',()=>{
 const [a,b]=richLines(['<b class="x">A<i>B</i></b><br/>C<img src="x">']);
 assert.deepEqual(a,{text:'AB',styles:[1,3]});
 assert.equal(b.text,'C');
 assert.equal(convertChart('<b>D    A</b>\nCânt azi').chart,'[D]Cânt [A]azi');
});
test('labeled progressions keep separators, transpose and avoid matching lyrics',()=>{
 const s='INTRO: D - A - G - A ';
 assert.equal(hasChords(s),true);
 const {label,tokens}=progression(s);
 assert.equal(label,'INTRO:');
 assert.equal(tokens.map(t=>t.sep||transpose(t.chord,2)).join(''),'E - B - A - B');
 assert.equal(progression('INTRO: Dă-mi pace'),null);
});
test('a rest before the vocals stays separate from a chord on the first syllable',()=>{
 assert.deepEqual(wordGroups('[E] Isus e Calea!').map(g=>g.word),['','Isus','e','Calea!']);
 assert.equal(wordGroups('[E]Isus')[0].word,'Isus');
});

test('uppercase section names survive conversion after a standalone chord row',()=>{
 for(const title of ['INSTRUMENTAL','RĂSPUNS – TOȚI 2','ÎNĂLȚARE (X2):','FINAL LIBER']){
   assert.ok(isSection(title));
   assert.equal(convertChart('D   G\n'+title).chart,'[D]   [G]\n'+title);
 }
 assert.ok(isSection('Verse 3'));
 for(const text of ['Vers cântat','123','---','[G]SLAVĂ','[A] [D]']) assert.ok(!isSection(text));
});
