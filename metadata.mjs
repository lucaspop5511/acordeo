export function youtubeId(value){
  try{
    const url=new URL(value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return '';
    const host=url.hostname.replace(/^www\./,'');
    const parts=url.pathname.split('/');
    let id='';
    if(host==='youtu.be')id=parts[1];
    if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
      if(parts[1]==='watch')id=url.searchParams.get('v');
      else if(['embed','shorts','live'].includes(parts[1]))id=parts[2];
    }
    return /^[\w-]{11}$/.test(id||'')?id:'';
  }catch{return ''}
}

export function metadata(song,arr){
  const subtitle=song.subtitle?.trim()||'';
  if(subtitle.length>250||/[{};\r\n]/.test(subtitle))throw Error('Verifică titlul secundar.');
  const id=youtubeId(arr.video);
  if(arr.video?.trim()&&!id)throw Error('Introdu un link YouTube valid sau lasă câmpul gol.');
  return {subtitle,video:id?'https://www.youtube.com/watch?v='+id:''};
}
export function orderedSongs(songs,sort){
  const items=[...songs];
  if(sort==='recent')return items;
  if(sort==='first')return items.reverse();
  return items.sort((a,b)=>(sort==='za'?-1:1)*a.title.localeCompare(b.title,'ro'));
}
