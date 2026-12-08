/* Effects: achievements (kept in the visitor's own browser), optional 8-bit sound, Singapore day and night */
const FX=(()=>{
  const A=[
    ["explorer","Cartographer","Visit every keep on the map"],
    ["nat20","Natural 20","Roll a natural 20 on a skill check"],
    ["nat1","It Happens","Roll a natural 1 on a skill check"],
    ["slayer","Boss Slayer","Defeat a boss in the training grounds"],
    ["archmage","Champion of the Realm","Defeat every boss you can reach"],
    ["subnet","Sigil Sage","Score 10 or more in Subnet Sigils"],
    ["warden","Warden of the Keep","Score 15 or more in Firewall Keep"],
    ["hacker","Shell Access","Open the terminal"],
    ["sudo","Nice Try","Try sudo in the terminal"],
    ["konami","Cheat Code","Enter the old code"],
    ["bard","Bard","Turn on the sound"],
    ["scholar","Scholar","Read the chronicle to the very end"],
    ["ospf","Full Adjacency","Bring OSPF up on R1 and ping 172.16.1.1"],
    ["vlan","VLAN Warden","Put Fa0/2 on SW1 into VLAN 10 named USERS"],
    ["jitl","Day 0 Lab","Find a nod to Jeremy's IT Lab"]
  ];
  let got={};
  try{got=JSON.parse(localStorage.getItem("ql-ach")||"{}")||{}}catch{got={}}
  const save=()=>{try{localStorage.setItem("ql-ach",JSON.stringify(got))}catch{}};
  const listeners=[];
  let ctx=null,on=false,master=null,loading=null,last=0;const buf={},lastK={};
  /* 8-bit sound files made by tools/make_sfx.py; fetched only once sound is switched on */
  const NAMES=["ach","block","buzz","cast","click","close","crit","dark","defeat","encounter","err","faint","fire","flee","heal","hit","holy","ice","miss","move","nat1","nat20","no","ok","open","over","roar","roll","select","splash","start","step","swing","tab","toast","type","victory","zap"];
  const SEQ={click:[[660,.03]],roll:[[300,.04],[400,.04],[500,.04],[600,.04]],ok:[[523,.08],[659,.08],[784,.14]],no:[[220,.12],[165,.2]],hit:[[150,.09]],ach:[[784,.08],[988,.08],[1319,.2]]};
  const audio=()=>{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination)}if(ctx.state==="suspended")ctx.resume();return ctx};
  const load=()=>{if(loading)return loading;audio();loading=Promise.all(NAMES.map(n=>fetch(`assets/sfx/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(a=>{buf[n]=a}).catch(()=>{})));return loading};
  const beep=k=>{let t=ctx.currentTime;(SEQ[k]||SEQ.click).forEach(([f,d])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="square";o.frequency.value=f;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d);t+=d})};
  /* opt.soft: skip if another sound just played (the generic button click); opt.rate: pitch; quick repeats of small sounds are thinned out */
  const sfx=(k,opt={})=>{
    if(!on)return;
    try{
      audio();load();const now=performance.now();
      if(opt.soft&&now-last<60)return;
      if(/^(move|step|type)$/.test(k)&&now-(lastK[k]||0)<45)return;
      lastK[k]=now;last=now;
      const b=buf[k];if(!b)return beep(k);
      const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=opt.vol??1;if(opt.rate)src.playbackRate.value=opt.rate;src.connect(g).connect(master);src.start();
    }catch{}
  };
  const ach=id=>{if(got[id])return;const a=A.find(x=>x[0]===id);if(!a)return;got[id]=Date.now();save();sfx("ach");listeners.forEach(f=>f(a))};
  const fmt=o=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Singapore",hour12:false,...o}).format(new Date());
  const night=()=>{const h=parseInt(fmt({hour:"2-digit"}),10)%24;return h<7||h>=19};
  return{A,got:()=>got,ach,sfx,setSound:v=>{on=v;if(v){try{load()}catch{}}},sound:()=>on,onAch:f=>listeners.push(f),night,sgTime:()=>fmt({hour:"2-digit",minute:"2-digit"})};
})();
