/* Original chiptune music, written for this site: a looping map theme, a battle loop and an achievement fanfare.
   Scores are rendered once into audio buffers in the browser (OfflineAudioContext), so loops are seamless
   and no music files are downloaded. Music has its own switch, separate from sound effects. */
"use strict";
const MUSIC=(()=>{
  /* Each voice is a string of "note:length" tokens; length is in sixteenth notes; r is a rest. */
  const SONGS={
    map:{bpm:96,bars:16,vol:.5,
      lead:["A4:4 D5:2 E5:2 F#5:6 E5:2","D5:4 B4:4 F#4:8","G4:2 A4:2 B4:4 D5:4 B4:4","C#5:4 E5:4 A4:8",
            "A4:4 D5:2 E5:2 F#5:4 A5:4","B5:6 A5:2 F#5:4 D5:4","E5:4 G5:4 F#5:2 E5:2 D5:2 B4:2","C#5:4 E5:4 A5:8",
            "B5:6 A5:2 G5:4 D5:4","A5:6 G5:2 F#5:4 E5:4","F#5:4 C#5:4 A4:4 C#5:4","D5:6 E5:2 F#5:8",
            "G5:4 F#5:2 E5:2 D5:4 B4:4","C#5:4 D5:2 E5:2 A5:8","F#5:4 E5:2 D5:2 A4:4 F#4:4","G4:2 A4:2 C#5:2 E5:2 G5:4 E5:4"],
      chords:["D","Bm","G","A","D","Bm","Em","A","G","A","F#m","Bm","G","A","D","A7"],
      bass:"walk",harm:"arp8",drums:"soft"},
    battle:{bpm:168,bars:16,vol:.48,
      lead:["A4:2 C5:2 E5:2 A5:4 G5:2 E5:2 C5:2","D5:2 E5:2 C5:2 A4:6 r:4","F4:2 A4:2 C5:2 F5:4 E5:2 C5:2 A4:2","B4:2 D5:2 G5:4 F5:2 D5:2 B4:4",
            "A5:4 G5:2 E5:2 A5:4 B5:2 C6:2","B5:2 A5:2 G5:2 E5:2 A5:8","F5:2 G5:2 A5:2 C6:4 A5:2 F5:4","G#5:4 B5:4 E5:4 G#4:4",
            "D5:6 F5:2 A5:6 F5:2","E5:6 G#5:2 B5:6 G#5:2","C6:4 B5:2 A5:2 E5:4 C5:4","F5:4 A5:4 C6:4 A5:4",
            "D6:4 C6:2 A5:2 F5:4 D5:4","E5:2 G#5:2 B5:2 E6:6 D6:2 B5:2","C6:4 A5:2 F5:2 A5:4 C6:4","B5:2 G#5:2 E5:2 B4:2 G#4:2 B4:2 E5:2 G#5:2"],
      chords:["Am","Am","F","G","Am","Am","F","E","Dm","E","Am","F","Dm","E","F","E"],
      bass:"drive",harm:"stab",drums:"drive"},
    fanfare:{bpm:150,bars:1,vol:.6,tail:true,
      lead:["E5:1 G5:1 C6:1 E6:1 r:1 D6:1 E6:10"],chords:["C"],bass:"hold",harm:"hold",drums:"none"}
  };
  const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const hz=n=>{const m=/^([A-G])([#b]?)(\d)$/.exec(n);if(!m)return 0;const s=NOTE[m[1]]+(m[2]==="#"?1:m[2]==="b"?-1:0)+(+m[3]+1)*12;return 440*2**((s-69)/12)};
  const CH={"":[0,4,7],m:[0,3,7],"7":[0,4,7,10]};
  /* chord name to [root pitch class, intervals] */
  const chord=c=>{const m=/^([A-G][#b]?)(m|7)?$/.exec(c);const r=NOTE[m[1][0]]+(m[1][1]==="#"?1:m[1][1]==="b"?-1:0);return{r,iv:CH[m[2]||""]}};
  const pc=(p,oct)=>440*2**((p+(oct+1)*12-69)/12);

  let ctx=null,out=null,on=false,want="map",cur=null;const buf={},pending={};
  const pulse=(c,duty)=>{const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)re[k]=2*Math.sin(Math.PI*k*duty)/(Math.PI*k);return c.createPeriodicWave(re,im)};

  function render(name){
    if(buf[name])return Promise.resolve(buf[name]);if(pending[name])return pending[name];
    const S=SONGS[name],sx=60/S.bpm/4,len=S.bars*16*sx+(S.tail?1.2:0),sr=22050;
    const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OC)return Promise.reject(new Error("no offline audio"));
    const c=new OC(1,Math.ceil(len*sr),sr),mix=c.createGain();mix.gain.value=S.vol;mix.connect(c.destination);
    const w25=pulse(c,.25),w12=pulse(c,.125),w50=pulse(c,.5);
    const tone=(wave,f,t,d,v,type)=>{if(!f||d<=0)return;const o=c.createOscillator(),g=c.createGain();if(type)o.type=type;else o.setPeriodicWave(wave);o.frequency.value=f;
      const rel=Math.min(.04,d/3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v*.8,t+Math.min(.08,d*.4));g.gain.setValueAtTime(v*.8,t+d-rel);g.gain.linearRampToValueAtTime(0,t+d);
      o.connect(g).connect(mix);o.start(t);o.stop(t+d+.01)};
    const nb=c.createBuffer(1,sr,sr),nd=nb.getChannelData(0);let seed=7;for(let k=0;k<nd.length;k++){seed=(seed*1103515245+12345)&0x7fffffff;nd[k]=seed/0x3fffffff-1}
    const noise=(t,d,v,hp)=>{const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;f.type="highpass";f.frequency.value=hp;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(mix);s.start(t,Math.random()*.5);s.stop(t+d+.01)};
    const kick=(t,v)=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.11);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(mix);o.start(t);o.stop(t+.17)};
    S.lead.forEach((bar,b)=>{let t=b*16*sx;bar.split(" ").forEach(tok=>{const[n,l]=tok.split(":"),d=+l*sx;if(n!=="r"){tone(w25,hz(n),t,d*.94,.16);tone(w12,hz(n)*1.003,t+sx*.75,d*.9-sx*.75,.04)}t+=d})});
    S.chords.forEach((cn,b)=>{const t0=b*16*sx,{r,iv}=chord(cn),bar=16*sx;
      if(S.bass==="walk")[0,7,12,7].forEach((x,k)=>tone(null,pc(r+x,2),t0+k*4*sx,4*sx*.9,.3,"triangle"));
      if(S.bass==="drive")for(let k=0;k<8;k++)tone(null,pc(r+(k%2?12:0),2),t0+k*2*sx,2*sx*.8,.32,"triangle");
      if(S.bass==="hold"){tone(null,pc(r,2),t0,2*sx,.32,"triangle");tone(null,pc(r+7,1),t0+2*sx,2*sx,.32,"triangle");tone(null,pc(r,2),t0+4*sx,12*sx,.32,"triangle")}
      if(S.harm==="arp8")for(let k=0;k<8;k++){const x=iv[[0,1,2,1,0,1,2,iv.length-1][k]];tone(w50,pc(r+x,4),t0+k*2*sx,2*sx*.6,.045)}
      if(S.harm==="stab")[2,6,10,14].forEach(k=>iv.slice(0,3).forEach(x=>tone(w12,pc(r+x,4),t0+k*sx,sx*.9,.035)));
      if(S.harm==="hold")iv.forEach((x,k)=>tone(w50,pc(r+x,4),t0+(6+k*.5)*sx,bar-(6+k*.5)*sx,.05));
      if(S.drums==="soft")for(let k=0;k<16;k+=2){if(k%8===0)kick(t0+k*sx,.5);else if(k%8===4)noise(t0+k*sx,.12,.12,1800);else noise(t0+k*sx,.04,.05,7000)}
      if(S.drums==="drive")for(let k=0;k<16;k++){if(k%4===0)kick(t0+k*sx,.6);if(k%8===4)noise(t0+k*sx,.14,.2,1500);if(k%2===1)noise(t0+k*sx,.03,.06,8000)}});
    pending[name]=c.startRendering().then(b=>{buf[name]=b;delete pending[name];return b});
    return pending[name];
  }

  const ensure=()=>{const a=FX.audio();ctx=a.ctx;if(!out){out=ctx.createGain();out.gain.value=.55;out.connect(a.master)}};
  /* start a looping song, fading in, from where it was last left (so the map theme resumes after a battle) */
  const pos={};
  function start(name){
    if(!on)return;ensure();if(cur&&cur.name===name)return;stop(.9);
    const g=ctx.createGain();g.connect(out);const entry={name,g,src:null};cur=entry;
    render(name).then(b=>{if(cur!==entry||!on)return;const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);
      const off=name==="map"?(pos.map||0)%b.duration:0,t=ctx.currentTime;s.start(t,off);entry.src=s;entry.t0=t-off;entry.dur=b.duration;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+(name==="battle"?.35:1.2))}).catch(()=>{});
  }
  function stop(fade){
    if(!cur)return;const e=cur;cur=null;if(!e.src){e.g.disconnect();return}
    const t=ctx.currentTime;if(e.name==="map")pos.map=(t-e.t0)%e.dur;
    e.g.gain.cancelScheduledValues(t);e.g.gain.setValueAtTime(e.g.gain.value,t);e.g.gain.linearRampToValueAtTime(0,t+fade);e.src.stop(t+fade+.05);
    setTimeout(()=>e.g.disconnect(),(fade+.2)*1000)}
  /* achievement fanfare: ducks the music, plays once; returns false if it is not ready yet so the caller can beep instead */
  function fanfare(){
    try{ensure();const b=buf.fanfare;if(!b){render("fanfare").catch(()=>{});return false}
      const t=ctx.currentTime,s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=.9;s.connect(g).connect(FX.audio().master);s.start(t);
      if(out){out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(out.gain.value,t);out.gain.linearRampToValueAtTime(.12,t+.08);out.gain.setValueAtTime(.12,t+b.duration-.6);out.gain.linearRampToValueAtTime(.55,t+b.duration+.4)}
      return true}catch{return false}}
  /* pause while the tab is hidden, pick up again on return */
  document.addEventListener("visibilitychange",()=>{if(!ctx)return;if(document.hidden){if(cur)ctx.suspend().catch(()=>{})}else if(on||FX.sound())ctx.resume().catch(()=>{})});
  return{
    setOn(v){on=v;if(v){ensure();start(want);render(want==="map"?"battle":"map").catch(()=>{})}else stop(.4)},
    on:()=>on,
    scene(name){want=name;if(on)start(name)},
    prep(){try{ensure();render("fanfare").catch(()=>{})}catch{}},
    fanfare,
    songs:SONGS,render
  };
})();
