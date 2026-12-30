import React,{useEffect,useRef,useState} from 'react';
import {pitches,startTone} from './reference-tones.mjs';

export default function ReferenceNotes(){
  const audio=useRef(null),stop=useRef(null),sequence=useRef(0);
  const [active,setActive]=useState(''),[error,setError]=useState(false);
  useEffect(()=>()=>{sequence.current++;audio.current?.close();audio.current=null},[]);
  async function play(note){
    const id=++sequence.current;
    setError(false);
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      const ctx=audio.current??(audio.current=new Context());
      if(ctx.state!=='running')await ctx.resume();
      if(id!==sequence.current)return;
      stop.current?.();
      stop.current=startTone(ctx,note,()=>{
        if(id===sequence.current){setActive('');stop.current=null}
      });
      setActive(note);
    }catch{
      if(id===sequence.current){setActive('');setError(true)}
    }
  }
  return <div className="reference-notes" role="group" aria-label="Note de reper">
    <strong>Note de reper</strong>
    <div>{Object.keys(pitches).map(note=>
      <button key={note} type="button" aria-label={'Redă nota '+note}
        className={note===active?'sounding':''} onClick={()=>play(note)}>{note}</button>
    )}</div>
    {error&&<p role="alert">Nota nu a putut fi redată. Verifică dacă browserul permite sunetul.</p>}
  </div>
}
