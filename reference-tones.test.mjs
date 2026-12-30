import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pitches,samplesFor,startTone} from './reference-tones.mjs';

test('five reference notes are tuned to A440 with silent endpoints and headroom',()=>{
  const expected={C:261.626,D:293.665,E:329.628,G:391.995,A:440};
  assert.deepEqual(Object.keys(pitches),Object.keys(expected));
  for(const rate of [44100,48000])for(const [note,hz] of Object.entries(expected)){
    const wave=samplesFor(note,rate);
    const crossings=[];
    assert.ok(wave[0]===0&&wave.at(-1)===0);
    assert.ok(wave.every(sample=>Math.abs(sample)<0.5));
    for(let i=1;i<wave.length-1;i++)if(wave[i-1]<0&&wave[i]>=0)crossings.push(i);
    const measured=(crossings.length-1)*rate/(crossings.at(-1)-crossings[0]);
    assert.ok(Math.abs(measured-hz)<.02,note+' '+measured);
  }
});
test('switching notes fades and releases the previous voice',()=>{
  let end,stopped,finished=false;
  const source={connect(){},disconnect(){},start(){},stop(t){stopped=t}};
  const gain={connect(){},disconnect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(v,t){end=t}}};
  const ctx={sampleRate:44100,currentTime:1,createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    createBufferSource:()=>source,createGain:()=>gain};
  const stop=startTone(ctx,'C',()=>{finished=true});
  stop();assert.ok(end>1&&stopped>end&&stopped<1.03);
  source.onended();assert.ok(finished);
});
