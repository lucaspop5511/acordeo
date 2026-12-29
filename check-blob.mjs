import {put,get,del,head} from '@vercel/blob';
import {writeFileSync} from 'node:fs';
if(process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='test/catalog-etag'){
 const result={};
 const path='tests/catalog-'+crypto.randomUUID()+'.json';
 const options={access:'private',contentType:'application/json',addRandomSuffix:false};
 let first;
 try{
   first=await put(path,'[]',options);
   const item=await get(path,{access:'private',useCache:false});
   await new Response(item.stream).text();
   const raw=item.blob.etag;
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
