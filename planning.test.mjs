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
