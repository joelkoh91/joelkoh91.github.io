/* Boss battle rules, modelled on D&D 5e for a level 10 cleric. Pure logic, no drawing:
   every action returns a list of events that games.js plays back with animation and sound.
   Kept separate so the balance can be simulated (tools/sim_battles.js). */
"use strict";
const RULES=(()=>{
  const roll=(rng,n)=>1+Math.floor(rng()*n);
  const dice=(rng,k,n)=>{let t=0;for(let i=0;i<k;i++)t+=roll(rng,n);return t};
  const short=s=>s.split(":")[0];

  /* what each spell does in a fight; spells not listed here are utility magic used outside battle */
  const BATTLE={
    "Toll the Dead":{kind:"save",save:"WIS",dmg:[2,8],hurt:[2,12],type:"necrotic",fx:"toll",tip:"2d8 necrotic, or 2d12 if the foe is already hurt · WIS save negates"},
    "Guiding Bolt":{kind:"attack",dmg:[4,6],up:6,type:"radiant",mark:true,fx:"detect",tip:"Spell attack, 4d6 radiant · your next attack has advantage"},
    "Command":{kind:"control",save:"WIS",fx:"serpent",tip:"WIS save or the foe loses its next turn"},
    "Shield of Faith":{kind:"buff",conc:true,fx:"policy",tip:"+2 AC while you concentrate"},
    "Cure Wounds":{kind:"heal",dmg:[2,8],up:8,fx:"revive",tip:"Heal 2d8 + WIS (+2d8 per slot above 1st)"},
    "Glyph of Warding":{kind:"glyph",save:"DEX",dmg:[5,8],up:8,type:"thunder",fx:"glyph",tip:"A ward bursts for 5d8 thunder when the foe next acts · DEX save half"},
    "Spirit Guardians":{kind:"aura",save:"WIS",dmg:[3,8],up:8,type:"radiant",conc:true,fx:"guardians",tip:"3d8 radiant each time the foe starts its turn · WIS save half · concentration"},
    "Death Ward":{kind:"ward",fx:"ward",tip:"The first time you would drop to 0 HP, you drop to 1 instead"},
    "Insect Plague":{kind:"aura",save:"CON",dmg:[4,10],up:10,type:"piercing",conc:true,now:true,fx:"crates",tip:"4d10 now and at the start of each foe turn · CON save half · concentration"}
  };
  const UNDEAD=["net-basics","windows"];

  /* bosses grow tougher along the learning path; the first is a warm-up, the last a real fight */
  function boss(i,id,moves){
    const t=Math.floor(i/6),u=Math.floor(i/4);
    const save={"net-basics":"DEX",linux:"CON",python:"DEX",windows:"WIS",os:"WIS",cisco:"DEX",troubleshooting:"WIS",compliance:"CON",enterprise:"WIS",automation:"WIS",cloud:"DEX"}[id]||"DEX";
    return{i,id,lv:8+Math.floor(i/2),hp:96+4*i,ac:15+t,atk:7+t,hits:2,dmg:[2,8],dmgB:2+u,
      saves:{STR:3+u,DEX:2+t,CON:3+u,WIS:2+u,INT:1+u,CHA:1+u},
      spec:{name:moves[1][0],line:moves[1][1],save,dc:14+t,dmg:[6,8],dmgB:u},atkMove:moves[0],undead:UNDEAD.includes(id)};
  }
  /* Joel: plate and shield, Wisdom caster, level 10 cleric of the Bastion Domain */
  function joel(o){return{hp:o.hp,max:o.hp,ac:20,pb:o.pb,mod:o.mod,dc:8+o.pb+o.mod.WIS,atk:o.pb+o.mod.WIS,weap:o.pb+o.mod.STR,
    saves:{STR:o.mod.STR,DEX:o.mod.DEX,CON:o.mod.CON,INT:o.mod.INT,WIS:o.mod.WIS+o.pb,CHA:o.mod.CHA+o.pb},slots:[0,...o.slots],cd:2,di:1,
    bag:{coffee:2,snap:1},conc:null,ward:false,plan:false,adv:false}}

  function start(i,id,moves,J,rng){const b=boss(i,id,moves);return{b,bhp:b.hp,j:J,rng:rng||(()=>Math.random()),glyph:null,aura:null,commanded:false,turned:false,recharge:true,round:1,over:false,hurt:false}}
  const slotFor=(S,L)=>{if(L===0)return 0;for(let k=L;k<S.j.slots.length;k++)if(S.j.slots[k]>0)return k;return -1};

  function dmgBoss(S,n,ev,why){n=Math.max(0,n);S.bhp=Math.max(0,S.bhp-n);if(S.turned&&n>0){S.turned=false;ev.push({say:`The fear breaks: ${why||"the blow"} wakes it.`,soft:1})}ev.push({hurt:"e",n});}
  function hurtJoel(S,n,ev){
    if(n<=0)return;
    if(S.j.plan){S.j.plan=false;ev.push({fx:"block",say:"The Contingency Plan fires! The blow does nothing."});return}
    S.hurt=true;let hp=S.j.hp-n;
    if(hp<=0&&S.j.ward){S.j.ward=false;hp=1;ev.push({hurt:"p",n:S.j.hp-1});S.j.hp=1;ev.push({fx:"ward",say:"DEATH WARD holds! Joel stays standing on 1 HP."});return}
    S.j.hp=Math.max(0,hp);ev.push({hurt:"p",n});
    if(S.j.conc&&S.j.hp>0){const dc=Math.max(10,Math.floor(n/2)),r=roll(S.rng,20)+S.j.saves.CON;
      if(r<dc){ev.push({say:`Concentration broken (${r} against DC ${dc}). ${short(S.j.conc)} ends.`});S.j.conc=null}}
  }
  const bossSave=(S,ab,weak)=>(weak?Math.min(roll(S.rng,20),roll(S.rng,20)):roll(S.rng,20))+S.b.saves[ab];

  /* the actions Joel can take now: [id, label, info, disabled, group] */
  function actions(S,known){
    const j=S.j,A=[];
    A.push(["weapon","Morningstar",`Weapon · hit ${sgn(j.weap)} · 1d8${sgn(j.mod.STR)} + 1d8 radiant (Divine Strike)`,false,"fight"]);
    known.filter(s=>s[1]===0&&BATTLE[short(s[0])]).forEach(s=>A.push(["spell:"+s[0],short(s[0]),`Cantrip · ${BATTLE[short(s[0])].tip}`,false,"fight",s]));
    A.push(["turn","Turn Undead",S.b.undead?`Channel Divinity · ${j.cd}/2 · WIS save or it cannot act until hurt`:"Channel Divinity · only undead foes",j.cd<1||!S.b.undead,"fight"]);
    A.push(["plan","Contingency Plan",`Channel Divinity · ${j.cd}/2 · the next blow against you does nothing`,j.cd<1||j.plan,"fight"]);
    A.push(["pray","Divine Intervention",j.di?"Once per battle · 10% chance your god restores you fully":"Already called on this battle",!j.di,"fight"]);
    known.filter(s=>s[1]>0&&BATTLE[short(s[0])]).forEach(s=>{const k=slotFor(S,s[1]),B=BATTLE[short(s[0])];
      const extra=B.kind==="ward"&&j.ward?" · already active":B.conc&&j.conc===s[0]?" · already active":"";
      A.push(["spell:"+s[0],short(s[0]),`${ORDS[s[1]]}-level · ${k<0?"no slots left":k>s[1]?`uses a ${ORDS[k]}-level slot`:`slots ${j.slots[s[1]]}`} · ${B.tip}${extra}`,k<0||!!extra,"spell",s])});
    A.push(["coffee","Coffee Flask",`Greater healing, 4d4+4 HP · ${j.bag.coffee} left`,j.bag.coffee<1,"bag"]);
    A.push(["snap","Snapshot Restore",`Superior healing, 8d4+8 HP · ${j.bag.snap} left`,j.bag.snap<1,"bag"]);
    return A;
  }
  const ORDS=["","1st","2nd","3rd","4th","5th"];
  const sgn=n=>(n>=0?"+":"")+n;

  /* Joel's turn */
  function act(S,id,spell){
    const j=S.j,ev=[],rng=S.rng;
    const attack=(bonus)=>{let r=roll(rng,20);if(j.adv){r=Math.max(r,roll(rng,20));j.adv=false;ev.push({say:"Rolling with advantage!",soft:1})}return{r,tot:r+bonus,hit:r===20||(r!==1&&r+bonus>=S.b.ac+(0)),crit:r===20}};
    if(id==="weapon"){
      ev.push({say:"Joel swings the MORNINGSTAR!",lunge:"p"});const a=attack(j.weap);
      if(a.hit){ev.push({fx:"swing"});if(a.crit)ev.push({crit:1,say:"A critical hit!"});dmgBoss(S,dice(rng,a.crit?2:1,8)+j.mod.STR+dice(rng,a.crit?2:1,8),ev)}
      else ev.push({fx:"fizzle",say:`${a.tot} against AC ${S.b.ac}. It missed!`});
    }else if(id==="turn"){
      j.cd--;ev.push({say:"Joel raises the holy symbol: TURN UNDEAD!",pose:1,fx:"turn"});const r=bossSave(S,"WIS");
      if(r<j.dc){S.turned=true;ev.push({say:"It fails its save and recoils in terror!"})}else ev.push({say:`It resists! (${r} against DC ${j.dc})`});
      ev.push({real:"Hunting zombie processes, orphaned VMs and stale accounts."});
    }else if(id==="plan"){
      j.cd--;j.plan=true;ev.push({say:"Joel invokes the CONTINGENCY PLAN.",pose:1,fx:"snapshot"},{say:"The next blow will meet a prepared response."},{real:"PMP risk management: a risk register with planned responses."});
    }else if(id==="pray"){
      j.di=0;ev.push({say:"Joel calls for DIVINE INTERVENTION…",pose:1});const r=roll(rng,100);
      if(r<=10){j.hp=j.max;ev.push({fx:"turn",say:`(${r} on d100) The heavens answer! HP fully restored.`},{heal:1})}else ev.push({say:`(${r} on d100, needed 10 or less) Only silence. Maybe next week.`});
    }else if(id==="coffee"||id==="snap"){
      const big=id==="snap";if(big)j.bag.snap--;else j.bag.coffee--;const h=big?dice(rng,8,4)+8:dice(rng,4,4)+4;j.hp=Math.min(j.max,j.hp+h);
      ev.push({say:big?"Joel restores from SNAPSHOT.":"Joel drinks a COFFEE FLASK.",fx:big?"snapshot":"coffee"},{heal:1,say:`+${h} HP.`});
    }else if(spell){
      const s=spell,name=short(s[0]),B=BATTLE[name],k=slotFor(S,s[1]),up=Math.max(0,k-s[1]);if(k>0)j.slots[k]--;
      ev.push({say:`Joel casts ${name.toUpperCase()}${up?` at ${ORDS[k]} level`:""}!`,pose:1,lunge:"p",school:s[2]});
      const strong=s[9]===S.b.i;
      if(strong){if(B.kind==="attack")j.adv=true;ev.push({say:"The right tool for the job! It knows this skill too well to resist it.",soft:1})}
      if(B.kind==="save"){const r=bossSave(S,B.save,strong);
        if(r<j.dc){ev.push({fx:B.fx});const n=dice(rng,...(S.bhp<S.b.hp&&B.hurt?B.hurt:B.dmg));dmgBoss(S,n,ev)}
        else{ev.push({fx:"fizzle",say:`It shrugs it off. (${B.save} save ${r} against DC ${j.dc})`})}}
      else if(B.kind==="attack"){const a=attack(j.atk);
        if(a.hit){ev.push({fx:B.fx});if(a.crit)ev.push({crit:1,say:"A critical hit!"});dmgBoss(S,dice(rng,(B.dmg[0]+up)*(a.crit?2:1),B.dmg[1]),ev);if(B.mark){j.adv=true;ev.push({say:"The flaw glows: the next attack has advantage.",soft:1})}}
        else ev.push({fx:"fizzle",say:`${a.tot} against AC ${S.b.ac}. The spell missed!`});}
      else if(B.kind==="control"){const r=bossSave(S,"WIS",strong);
        if(r<j.dc){S.commanded=true;ev.push({fx:B.fx,say:"“HALT!” It obeys and loses its next turn."})}else ev.push({fx:"fizzle",say:`It refuses the command. (WIS save ${r} against DC ${j.dc})`})}
      else if(B.kind==="buff"){if(j.conc&&j.conc!==s[0])ev.push({say:`${short(j.conc)} ends.`,soft:1});j.conc=s[0];ev.push({fx:B.fx,say:"A shimmering shield: +2 AC."})}
      else if(B.kind==="heal"){const h=dice(rng,2+2*up,8)+j.mod.WIS;j.hp=Math.min(j.max,j.hp+h);ev.push({fx:B.fx},{heal:1,say:`+${h} HP.`})}
      else if(B.kind==="glyph"){S.glyph={n:5+up,d:8,strong};ev.push({fx:B.fx,say:"A ward is set. It will burst when the foe moves."})}
      else if(B.kind==="ward"){j.ward=true;ev.push({fx:B.fx,say:"DEATH WARD: Joel will not fall to the next killing blow."})}
      else if(B.kind==="aura"){if(j.conc&&j.conc!==s[0])ev.push({say:`${short(j.conc)} ends.`,soft:1});j.conc=s[0];S.aura={name,save:B.save,n:B.dmg[0]+up,d:B.dmg[1],strong};ev.push({fx:B.fx,say:name==="Spirit Guardians"?"Spectral sentries circle the foe.":"A swarm of containers descends on the foe!"});
        if(B.now)auraTick(S,ev)}
      ev.push({real:`${s[8]}.`,weave:s[2]});
    }
    return ev;
  }
  function auraTick(S,ev){
    const A=S.aura;if(!A||S.j.conc===null||short(S.j.conc)!==A.name){S.aura=null;return}
    const r=bossSave(S,A.save,A.strong);let n=dice(S.rng,A.n,A.d);if(r>=S.j.dc)n=Math.floor(n/2);
    ev.push({fx:A.name==="Spirit Guardians"?"guardians":"crates",say:`${A.name} ${r>=S.j.dc?"grazes":"strikes"} the foe.`,soft:1});dmgBoss(S,n,ev,A.name);
  }
  /* the boss's turn: auras and glyphs first, then a recharging special or two attacks */
  function bossTurn(S){
    const b=S.b,j=S.j,ev=[],rng=S.rng;
    auraTick(S,ev);if(S.bhp<=0)return ev;
    if(S.commanded){S.commanded=false;ev.push({say:"It stands frozen, obeying the command."});return ev}
    if(S.turned){ev.push({say:"It cowers, too afraid to act."});return ev}
    if(S.glyph){const g=S.glyph;S.glyph=null;const r=bossSave(S,"DEX",g.strong);let n=dice(rng,g.n,g.d);if(r>=j.dc)n=Math.floor(n/2);ev.push({fx:"glyph",say:"It moves, and the GLYPH OF WARDING bursts!"});dmgBoss(S,n,ev,"the glyph");if(S.bhp<=0)return ev}
    if(!S.recharge&&roll(rng,6)>=5)S.recharge=true;
    if(S.recharge){S.recharge=false;const sp=b.spec;ev.push({say:`It used ${sp.name.toUpperCase()}!`,lunge:"e",fx:b.id+"1"},{say:sp.line.charAt(0).toUpperCase()+sp.line.slice(1)+".",soft:1});
      const r=roll(rng,20)+j.saves[sp.save];let n=dice(rng,...sp.dmg)+sp.dmgB;
      if(r>=sp.dc){n=Math.floor(n/2);ev.push({say:`Joel braces (${sp.save} save ${r} against DC ${sp.dc}): half damage.`,soft:1})}
      hurtJoel(S,n,ev);return ev}
    const ac=j.ac+(j.conc&&short(j.conc)==="Shield of Faith"?2:0);
    ev.push({say:`It used ${b.atkMove[0].toUpperCase()}!`,lunge:"e",fx:b.id+"0"},{say:b.atkMove[1].charAt(0).toUpperCase()+b.atkMove[1].slice(1)+".",soft:1});
    for(let h=0;h<b.hits&&j.hp>0;h++){const r=roll(rng,20),tot=r+b.atk,hit=r===20||(r!==1&&tot>=ac);
      if(hit){if(r===20)ev.push({say:"A critical hit!"});hurtJoel(S,dice(rng,b.dmg[0]*(r===20?2:1),b.dmg[1])+b.dmgB,ev)}
      else ev.push({fx:"block",say:`Joel's shield holds! (${tot} against AC ${ac})`})}
    return ev;
  }
  return{BATTLE,boss,joel,start,actions,act,bossTurn,short};
})();
/* global module */
if(typeof module!=="undefined")module.exports=RULES;
