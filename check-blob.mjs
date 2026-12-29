import {put,get,del,head} from '@vercel/blob';
import {writeFileSync} from 'node:fs';
if(process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='test/catalog-version'){
 const result={};
 const path='tests/catalog-'+crypto.randomUUID()+'.json';
 const options={access:'private',contentType:'application/json',addRandomSuffix:false};
 let first;
 try{
   const live='acordeo/approved-v1.json';
   const orig=await get(live,{access:'private',useCache:false});
   const info=await head(live);
   const length=(await new Response(orig.stream).text()).length;
   result.liveMatch=orig.blob.etag===info.etag;
   result.weak=orig.blob.etag.startsWith('W/');
   result.liveEncoding=orig.headers.get('content-encoding');
   result.cleanedMatches=orig.blob.etag.replace(/^W\//,'')===info.etag;
   first=await put(path,JSON.stringify('acordeo'.repeat(Math.max(1000,length))),options);
   const item=await get(path,{access:'private',useCache:false});
   await new Response(item.stream).text();
   const raw=item.blob.etag;
   result.encoding=item.headers.get('content-encoding');
   const cleaned=raw.replace(/^"(.*)"$/,'$1');
   const h=await head(path);
   result.quoted=raw.startsWith('"');
   result.equal=raw===first.etag;
   result.cleaned=cleaned===first.etag;
   result.header=h.etag===first.etag;
   for(const [name,tag] of Object.entries({raw,cleaned,head:h.etag})){
     try{
       await put(path,'[1]',{...options,allowOverwrite:true,ifMatch:tag});
       result.success=name;
       break;
     }catch(e){result[name]=e.constructor.name}
   }
 }catch(e){result.error=e.constructor.name}
 finally{if(first)await del(first.url)}
 writeFileSync('dist/check.json',JSON.stringify(result));
}
