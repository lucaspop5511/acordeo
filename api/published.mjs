import {timingSafeEqual} from 'node:crypto';
import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import base from '../songs/catalog.json' with {type:'json'};
import {approval,updateSong} from '../published.mjs';

const path='acordeo/approved-v1.json';
async function read(){
  const result=await get(path,{access:'private',useCache:false});
  if(!result)return {entries:[]};
  const entries=await new Response(result.stream).json();
  if(!Array.isArray(entries)||!result.blob.etag)throw Error();
  return {entries,etag:result.blob.etag};
}
async function write(entries,etag){
  const body=JSON.stringify(entries);
  if(Buffer.byteLength(body)>3900000)throw Error('Catalog prea mare');
  await put(path,body,{access:'private',contentType:'application/json',addRandomSuffix:false,
    allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})});
}
async function inServices(song,arr){
  const {PCO_APP_ID,PCO_SECRET}=process.env;
  const auth=Buffer.from(PCO_APP_ID+':'+PCO_SECRET).toString('base64');
  const response=await fetch('https://api.planningcenteronline.com/services/v2/songs/'+song+'/arrangements/'+arr,
    {headers:{Authorization:'Basic '+auth},redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error();
  const {data}=await response.json();
  return data?.id===arr && !data.attributes.archived_at && !!data.attributes.chord_chart?.trim();
}

export function createHandler(storage){
  return async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    const fail=(status,error)=>res.status(status).json({error});
    const live=process.env.VERCEL_ENV==='production';
    try{
      if(req.method==='GET'){
        const {entries}=await storage.read();
        return res.status(200).json({entries,live});
      }
      if(req.method!=='POST')return fail(405,'Metodă neacceptată.');

      const key=process.env.ACORDEO_IMPORT_KEY;
      if(!key||key.length<32)return fail(503,'Publicarea nu este configurată.');
      const expected=Buffer.from('Bearer '+key);
      const token=Buffer.from(req.headers.authorization||'');
      if(token.length!==expected.length||!timingSafeEqual(token,expected))return fail(401,'Cod incorect.');
      if(req.body?.action==='login')return res.status(200).json({ok:true});
      if(!live)return fail(403,'Publicarea este disponibilă doar pe site-ul principal.');
      if(req.body?.approve!==true)return fail(400,'Lipsește aprobarea.');
      const {entries,etag}=await storage.read();
      if(req.body.action==='edit'){
        let next;
        try{next=updateSong(req.body,base,entries)}
        catch(e){return fail(409,e instanceof TypeError?'Date invalide.':e.message)}
        await storage.write(next,etag);
        return res.status(200).json({id:req.body.song.id});
      }
      let entry;
      try{entry=approval(req.body,base,entries)}
      catch(e){return fail(409,e instanceof TypeError?'Date invalide.':e.message)}
      try{
        if(!await storage.inServices(entry.pcoSong,entry.arr.pcoArrangement))
          return fail(422,'Aranjamentul nu mai are text activ în Planning Center.');
      }catch{return fail(502,'Nu am putut verifica aranjamentul în Planning Center. Reîncearcă.')}
      await storage.write([...entries,entry],etag);
      return res.status(201).json({id:entry.id});
    }catch(error){
      if(error instanceof BlobPreconditionFailedError)return fail(409,'Catalogul s-a schimbat. Verifică și reîncearcă.');
      return fail(503,'Nu am putut confirma salvarea. Verifică biblioteca înainte de a reîncerca.');
    }
  };
}
export default createHandler({read,write,inServices});
