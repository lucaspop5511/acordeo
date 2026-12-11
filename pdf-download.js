import {makePDF} from './pdf-layout.mjs';
import fontURL from './assets/DejaVuSans.ttf?url';
let cachedFont;
async function loadFont(){if(!cachedFont){const r=await fetch(fontURL);if(!r.ok)throw new Error('Font unavailable');let bytes=new Uint8Array(await r.arrayBuffer()),str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));cachedFont=btoa(str)}return cachedFont}
export async function downloadPDF(options){const doc=makePDF({...options,fontData:await loadFont()});const name=options.title.replace(/[\\/:*?"<>|]/g,'-').trim()||'acordeo';doc.save(name+'.pdf');}
