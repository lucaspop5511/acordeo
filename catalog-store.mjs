import {get,head,put,BlobPreconditionFailedError} from '@vercel/blob';

export function catalogStore(path,client={get,head,put}){
  async function read(forWrite=false){
    for(let i=0;i<3;i++){
      const result=await client.get(path,{access:'private',useCache:false});
      if(!result)return {entries:[]};
      const entries=await new Response(result.stream).json();
      let etag=result.blob.etag;
      if(!Array.isArray(entries)||!etag)throw Error('Catalog invalid');
      // Compressed GETs have weak response tags. Blob conditional PUT expects
      // the storage tag. Never pair an older body with a newer HEAD version.
      if(forWrite&&etag.startsWith('W/')){
        const version=await client.head(path);
        if(version.etag!==etag.slice(2))continue;
        etag=version.etag;
      }
      return {entries,etag};
    }
    throw new BlobPreconditionFailedError();
  }
  async function write(entries,etag){
    const body=JSON.stringify(entries);
    if(Buffer.byteLength(body)>3900000)throw Error('Catalog prea mare');
    await client.put(path,body,{access:'private',contentType:'application/json',addRandomSuffix:false,
      allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})});
  }
  return {read,write};
}
