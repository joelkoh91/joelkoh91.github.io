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
    ["recruiter","Straight to the Point","Open the plain summary"],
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
  let ctx=null,on=false;
  const SEQ={click:[[660,.03]],roll:[[300,.04],[400,.04],[500,.04],[600,.04]],ok:[[523,.08],[659,.08],[784,.14]],no:[[220,.12],[165,.2]],hit:[[150,.09]],ach:[[784,.08],[988,.08],[1319,.2]]};
  const sfx=k=>{
    if(!on)return;
    try{
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      let t=ctx.currentTime;
      (SEQ[k]||SEQ.click).forEach(([f,d])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="square";o.frequency.value=f;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d);t+=d});
    }catch{}
  };
  const ach=id=>{if(got[id])return;const a=A.find(x=>x[0]===id);if(!a)return;got[id]=Date.now();save();sfx("ach");listeners.forEach(f=>f(a))};
  const fmt=o=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Singapore",hour12:false,...o}).format(new Date());
  const night=()=>{const h=parseInt(fmt({hour:"2-digit"}),10)%24;return h<7||h>=19};
  return{A,got:()=>got,ach,sfx,setSound:v=>{on=v},sound:()=>on,onAch:f=>listeners.push(f),night,sgTime:()=>fmt({hour:"2-digit",minute:"2-digit"})};
})();
