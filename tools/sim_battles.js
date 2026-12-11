/* Balance check: plays many boss battles with simple strategies and prints win rates.
   Run: node tools/sim_battles.js  */
"use strict";
const fs=require("fs"),path=require("path");
global.window={};const vm=require("vm");vm.runInThisContext(fs.readFileSync(path.join(__dirname,"../data/quests.js"),"utf8").replace(/^const /gm,"var "));
const RULES=require("../js/rules.js");
const SCORE={};AB.forEach(([k])=>{let s=10;M.forEach(m=>{if(m.g[k]&&m.st==="cleared")s+=m.g[k]});(BG[k]||[]).forEach(b=>s+=b[1]);SCORE[k]=s});
const mod={};Object.keys(SCORE).forEach(k=>mod[k]=Math.floor((SCORE[k]-10)/2));
const LV=10,PB=4,HP=8+mod.CON+(LV-1)*(5+mod.CON),SLOTS=[4,3,3,3,2];
const known=SP.filter(s=>s[1]<=5&&s[9]>=0&&M[s[9]].st!=="locked");
const find=n=>known.find(s=>s[0].startsWith(n));
function play(i,policy){
  const J=RULES.joel({hp:HP,pb:PB,mod,slots:SLOTS}),S=RULES.start(i,M[i].id,M[i].bm,J);let rounds=0;
  while(S.bhp>0&&S.j.hp>0&&rounds<40){rounds++;
    const A=RULES.actions(S,known),ok=id=>{const a=A.find(x=>x[0]===id||x[0]==="spell:"+(find(id)||[""])[0]);return a&&!a[3]?a:null};
    const pick=policy(S,ok);const a=A.find(x=>x[0]===pick)||A.find(x=>x[0]==="spell:"+(find(pick)||[""])[0]);
    RULES.act(S,a[0],a[5]);if(S.bhp<=0)break;RULES.bossTurn(S);if(S.j.hp<S.j.max/2)S.low=true}
  return{win:S.bhp<=0,rounds,left:S.j.hp/S.j.max,flaw:!S.low};
}
const smart=(S,ok)=>{const j=S.j,low=j.hp<j.max*.4;
  if(low){for(const x of["Cure Wounds","coffee","snap","pray"])if(ok(x))return x}
  if(!j.conc&&ok("Insect Plague"))return"Insect Plague";
  if(!j.conc&&ok("Spirit Guardians"))return"Spirit Guardians";
  if(!j.ward&&j.hp<j.max*.6&&ok("Death Ward"))return"Death Ward";
  if(S.b.undead&&!S.turned&&ok("turn")&&j.hp<j.max*.6)return"turn";
  if(j.hp<j.max*.6&&ok("plan"))return"plan";
  if(!S.read&&ok("read")&&j.hp<j.max*.8)return"read";
  if(!S.glyph&&ok("Glyph of Warding"))return"Glyph of Warding";
  if(!S.commanded&&S.recharge&&ok("Command"))return"Command";
  if(ok("Guiding Bolt"))return"Guiding Bolt";
  return S.bhp<S.b.hp?"Toll the Dead":"weapon"};
const naive=(S,ok)=>{const j=S.j;if(j.hp<j.max*.3){for(const x of["coffee","snap"])if(ok(x))return x}return"weapon"};
/* a visitor who clicks any attack or spell, and drinks coffee when low */
const casual=(S,ok)=>{const j=S.j;if(j.hp<j.max*.3){for(const x of["coffee","snap","Cure Wounds"])if(ok(x))return x}
  const A=RULES.actions(S,known).filter(a=>!a[3]&&a[4]!=="bag"&&!["pray","plan","turn","read"].includes(a[0]));const a=A[Math.floor(Math.random()*A.length)];return a[5]?a[5][0].split(":")[0]:a[0]};
const N=+process.argv[2]||3000;
for(const [name,pol] of [["smart",smart],["casual",casual],["weapon only",naive]]){let all=0;const row=[];
  M.forEach((m,i)=>{let w=0,r=0,l=0,f=0;for(let k=0;k<N;k++){const x=play(i,pol);if(x.win){w++;l+=x.left;if(x.flaw)f++}r+=x.rounds}all+=w;row.push(`${m.id.padEnd(16)} win ${(100*w/N).toFixed(0).padStart(3)}%  rounds ${(r/N).toFixed(1)}  hp left ${(w?100*l/w:0).toFixed(0)}%  above half ${(100*f/N).toFixed(1)}%`)});
  console.log(`\n${name}: overall ${(100*all/N/M.length).toFixed(0)}%  (Joel HP ${HP}, AC 19, spell DC ${8+PB+mod.WIS})`);row.forEach(r=>console.log("  "+r))}
