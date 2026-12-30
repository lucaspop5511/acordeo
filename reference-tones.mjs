export const pitches = { C:60, D:62, E:64, G:67, A:69 };

// A4 = 440 Hz. The upper partials fade sooner than the fundamental.
export function samplesFor(note,rate){
  const hz=440*2**((pitches[note]-69)/12);
  const samples=new Float32Array(Math.round(rate*1.8));
  for(let i=0;i<samples.length;i++){
    const t=i/rate, angle=2*Math.PI*hz*t;
    const envelope=Math.min(1,t/.008,(samples.length-1-i)/(.22*rate));
    samples[i]=.32*envelope*(Math.sin(angle)*Math.exp(-1.35*t)
      +.26*Math.sin(2*angle)*Math.exp(-3.2*t)
      +.11*Math.sin(3*angle)*Math.exp(-5*t));
  }
  return samples;
}

export function startTone(context,note,ended){
  const samples=samplesFor(note,context.sampleRate);
  const buffer=context.createBuffer(1,samples.length,context.sampleRate);
  buffer.getChannelData(0).set(samples);
  const source=context.createBufferSource(), gain=context.createGain();
  source.buffer=buffer;
  source.connect(gain);
  gain.connect(context.destination);
  source.onended=()=>{source.disconnect();gain.disconnect();ended()};
  source.start();
  return ()=>{
    const now=context.currentTime;
    gain.gain.setValueAtTime(1,now);
    gain.gain.linearRampToValueAtTime(0,now+.012);
    source.stop(now+.014);
  };
}
