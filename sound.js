// All sounds are made here with the Web Audio API, so there are no audio files to load.
window.Sound=(()=>{
let ctx=null,out=null,on=true,root=261.63;
const SC=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36,38,40,43,45];
function start(){if(!on)return;try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();const c=ctx.createDynamicsCompressor();out=ctx.createGain();out.gain.value=.5;
  const d=ctx.createDelay(.5),f=ctx.createGain(),w=ctx.createGain();d.delayTime.value=.19;f.gain.value=.26;w.gain.value=.22;out.connect(c);out.connect(d);d.connect(f);f.connect(d);d.connect(w);w.connect(c);c.connect(ctx.destination)}
  if(ctx.state!='running')ctx.resume()}catch{ctx=null}}
const ok=()=>on&&ctx&&ctx.state!='closed';
function tone(f,t=0,len=.5,vol=.3,type='sine',to){if(!ok())return;if(f>14000)return;const a=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(to)o.frequency.exponentialRampToValueAtTime(to,a+len);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(vol,a+.006);g.gain.exponentialRampToValueAtTime(.0008,a+len);o.connect(g);g.connect(out);o.start(a);o.stop(a+len+.02)}
const wood=(f,t=0,v=.3)=>{tone(f,t,.42,v);tone(f*3.93,t,.09,v*.35);tone(f*9.1,t,.03,v*.12)}; // a marimba bar
function noise(t,len,vol,lo,hi){if(!ok())return;const a=ctx.currentTime+t,n=Math.floor(ctx.sampleRate*len),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.6);
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(lo,a);f.frequency.exponentialRampToValueAtTime(hi,a+len);f.Q.value=.8;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(out);s.start(a)}
const note=i=>root*Math.pow(2,SC[Math.max(0,Math.min(SC.length-1,i))]/12);
return{start,rest(){ctx?.suspend()},set(v){on=v;if(ctx)v?ctx.resume():ctx.suspend()},get on(){return on},
 key(v){root=261.63*Math.pow(2,[0,2,-2,3,-3,5][v%6]/12)},
 step(i){wood(note(Math.min(i,11)),0,.42)},                             // one letter added while dragging: the pitch climbs
 tap(){wood(note(2),0,.34)},
 wrong(){tone(150,0,.24,.5,'triangle',92);noise(0,.08,.3,300,140)},
 found(len,streak){const b=Math.min(6,streak);for(let i=0;i<5;i++)wood(note(b+[0,2,4,5,7][i]),i*.07,.26);tone(note(b)/2,.35,.9,.12,'triangle')},
 bolt(){noise(0,.16,.6,1800,240);tone(96,0,.3,.6,'sine',44);tone(1240,.02,.16,.07,'square',890)},
 secret(){for(let i=0;i<8;i++)tone(note(5+i),i*.05,.5,.1,'triangle')},
 tick(i){tone(900+i*40,0,.05,.05,'square')},
 star(i){wood(note(5+i*2),0,.34);tone(note(10+i*2),.03,.7,.09,'triangle')},
 open(){noise(0,1.5,.5,90,420);tone(52,0,1.6,.5,'sine',74);[0,2,4,7,9].forEach((s,i)=>{tone(note(s),.55+i*.11,2.1,.13,'triangle');tone(note(s)*2,.6+i*.11,1.6,.05)})},
 whoosh(){noise(0,1,.5,260,2400)}}})();
