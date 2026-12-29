import {put,del,BlobPreconditionFailedError} from '@vercel/blob';
import {catalogStore} from './catalog-store.mjs';
import {writeFileSync} from 'node:fs';
if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='test/verify-storage'){
  const path='tests/storage-'+crypto.randomUUID()+'.json';
  const store=catalogStore(path);
  const result={};
  let first;
  try{
    first=await put(path,JSON.stringify([{name:'Exemplu',chart:'[D]Test '.repeat(1800)}]),{access:'private',addRandomSuffix:false,contentType:'application/json'});
    const {entries,etag}=await store.read(true);
    entries[0].name='Pian';entries[0].video='https://youtu.be/F0mp0ZXA8fk';
    await store.write(entries,etag);
    result.saved=JSON.stringify((await store.read()).entries)===JSON.stringify(entries);
    try{await store.write([],etag)}catch(e){result.staleBlocked=e instanceof BlobPreconditionFailedError}
  }catch(e){result.error=e.constructor.name}
  finally{if(first)await del(first.url)}
  writeFileSync('dist/check.json',JSON.stringify(result));
}
