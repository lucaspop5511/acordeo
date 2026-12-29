import { timingSafeEqual } from 'node:crypto';

const root = 'https://api.planningcenteronline.com/services/v2/songs';
export async function page(song, offset, auth, request = fetch) {
  const url = new URL(root + (song ? '/' + song + '/arrangements' : ''));
  url.searchParams.set('per_page', '100');
  url.searchParams.set('offset', offset);
  const response = await request(url, {
    headers: { Authorization: 'Basic ' + auth, Accept: 'application/json' },
    redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Object.assign(new Error(), { status: response.status });
  const result = await response.json();
  const items = result.data.filter(x => !x.attributes.archived_at).flatMap(({id, attributes:a}) => {
    if (!song) return [{id, title:a.title, author:a.author || ''}];
    // Never use lyrics, files or links as a fallback for an empty chart.
    if (!a.chord_chart?.trim()) return [];
    return [{id, name:a.name || 'Clasic', key:a.chord_chart_key || '', chart:a.chord_chart}];
  });
  return {items, next:result.links?.next && result.data.length ? offset + result.data.length : null};
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const fail=(status,error)=>res.status(status).json({error});
  if(req.method!=='POST') return fail(405,'Folosește POST.');
  const {PCO_APP_ID,PCO_SECRET,ACORDEO_IMPORT_KEY:key}=process.env;
  if(!PCO_APP_ID || !PCO_SECRET || !key || key.length<32)
    return fail(503,'Conexiunea nu este configurată. Verifică variabilele din Vercel.');
  const token=Buffer.from(req.headers.authorization || '');
  const expected=Buffer.from('Bearer '+key);
  if(token.length!==expected.length || !timingSafeEqual(token,expected))
    return fail(401,'Cod de acces incorect.');
  const {song='',offset=0}=req.body||{};
  if(typeof song!=='string'|| !/^\d{0,18}$/.test(song)||!Number.isSafeInteger(offset)||offset<0)
    return fail(400,'Cerere invalidă.');
  try {
    const auth=Buffer.from(PCO_APP_ID+':'+PCO_SECRET).toString('base64');
    return res.status(200).json(await page(song,offset,auth));
  } catch(e) {
    if(e.status===429) return fail(429,'Limita Planning Center a fost atinsă. Reîncearcă mai târziu.');
    return fail(502,[401,403].includes(e.status)?'Verifică accesul la Services și datele de conectare.':'Planning Center nu răspunde. Reîncearcă.');
  }
}
