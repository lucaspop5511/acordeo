import React,{useEffect,useRef,useState} from 'react';
import {keyOptions,indexKey} from './music.mjs';

export default function KeyPicker({value,original,minor,onChange}){
  const [shown,show]=useState(false);
  const root=useRef(null),trigger=useRef(null);
  const source=original?keyOptions[indexKey(original)]:null;
  const label=k=>k+(minor?'m':'');
  function close(){show(false);trigger.current?.focus()}
  useEffect(()=>{
    if(!shown)return;
    const outside=e=>{if(!root.current?.contains(e.target))show(false)};
    document.addEventListener('pointerdown',outside);
    return ()=>document.removeEventListener('pointerdown',outside);
  },[shown]);
  return <div ref={root} className="key-picker" onKeyDown={e=>{if(e.key==='Escape')close()}}
    onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))show(false)}}>
    <button ref={trigger} className="key key-select" aria-label={'Transpune tonalitatea · '+label(value)}
      aria-expanded={shown} onClick={()=>show(!shown)}>{label(value)}</button>
    {shown&&<div className="key-panel" role="group" aria-label="Alege gama">
      <div className="key-grid">{keyOptions.map(k=><button type="button" key={k}
        aria-pressed={k===value} aria-label={label(k)+(k===source?' · Tonalitate Video':'')}
        className={k===source?'original-key':''} onClick={()=>{onChange(k);close()}}>{label(k)}</button>)}</div>
      {source&&<small>Tonalitate Video · {label(source)}</small>}
    </div>}
  </div>
}
