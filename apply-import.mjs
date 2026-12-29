import {readFileSync,writeFileSync,mkdirSync,renameSync,unlinkSync} from 'node:fs';
import {prepare} from './planning.mjs';
const path='songs/catalog.json';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const lock=path+'.lock';
writeFileSync(lock,'',{flag:'wx'});
try {
  const {file,raw,catalog}=prepare(read(process.argv[2]),read(path));
  mkdirSync('songs/planning',{recursive:true});
  writeFileSync(lock,JSON.stringify(catalog,null,2)+'\n');
  writeFileSync('songs/'+file,raw,{flag:'wx'});
  try {renameSync(lock,path)} catch(e){unlinkSync('songs/'+file);throw e}
  console.log('Added songs/'+file+' locally. Review changes before publishing.');
} finally {try {unlinkSync(lock)} catch(e){if(e.code!=='ENOENT')throw e}}
