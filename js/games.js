/* Training grounds: boss battles with real spells, Subnet Sigils, Firewall Keep */
"use strict";
{
const d=n=>1+Math.floor(Math.random()*n);
const cap=t=>t[0].toUpperCase()+t.slice(1);
const reduceM=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- tabs ---------- */
const TABS=[["battle","Boss battle"],["subnet","Subnet Sigils"],["fw","Firewall Keep"]];let tab="battle";
function showTab(t){if(t!==tab){if(typeof stopGames==="function")stopGames();let sc="map";try{if(t==="battle"&&B&&!B.over)sc="battle"}catch{}MUSIC.scene(sc)}tab=t;$("artabs").innerHTML=TABS.map(([k,n])=>`<button type="button" data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join("");TABS.forEach(([k])=>{$("ar-"+k).hidden=k!==tab})}
$("artabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b){FX.sfx("tab");showTab(b.dataset.t)}});
showTab("battle");

/* ---------- boss battle: a classic handheld-RPG battle screen ---------- */
const BCOL=[["#7c8a4a","#59652f"],["#4a8a6a","#2f6549"],["#5a6fb0","#3b4f8c"],["#8a5aa8","#663d82"],["#a8794a","#83582f"],["#4a9aa8","#2f7683"],["#a84a4a","#832f2f"],["#b0a04a","#8c7c2f"],["#6a6a7a","#4a4a5a"],["#a86a2a","#834a12"],["#3a7ab0","#1f568c"]];
const reach=()=>M.map((m,i)=>i).filter(i=>M[i].st!=="locked");
const known=()=>SP.filter(s=>s[1]<=SLOTS.length&&s[9]>=0&&M[s[9]].st!=="locked");
const battleSpells=()=>known().filter(s=>RULES.BATTLE[RULES.short(s[0])]);
const beaten=new Set();let B=null,busy=false,menu=null,cur=0,skip=null;
const scr=$("bscreen"),msgEl=$("bmsg"),menuEl=$("bmenu");
const UP=t=>t.toUpperCase();
/* sprite motion: idle loops per creature, blinking eyes, Joel's casting pose, and battle effects */
const IDLE={"net-basics":"float",linux:"stomp",python:"sway",windows:"float",os:"bob",cisco:"breathe",troubleshooting:"hop",compliance:"stomp",enterprise:"buzz",automation:"float",cloud:"sway"};
const EYES={"net-basics":"Ee",linux:"R",python:"E",windows:"E",os:"E",cisco:"E",troubleshooting:"Ee",compliance:"Ee",automation:"E",cloud:"E"};
let blinkT=0;
function blinkLoop(){clearTimeout(blinkT);if(reduceM)return;blinkT=setTimeout(()=>{const e=$("esprite");if(B&&!B.over&&e.querySelector(".eyes")){e.classList.add("shut");setTimeout(()=>e.classList.remove("shut"),150)}if(B&&!B.over)blinkLoop()},2200+Math.random()*2600)}
const fx=(name)=>{const p=BFX.play(name);skip=()=>BFX.end();return p};
const pose=on=>$("psprite").classList.toggle("casting",on);
const bname=i=>UP(M[i].boss.replace(/^the /,"").replace(/ \(.*\)$/,""));
const BN=()=>bname(B.i);
const wait=ms=>new Promise(r=>{const t=setTimeout(r,reduceM?Math.min(ms,150):ms);skip=()=>{clearTimeout(t);r()}});
const logLine=(t,cls)=>{const li=document.createElement("li");li.textContent=t;if(cls)li.className=cls;$("blog").prepend(li);while($("blog").children.length>40)$("blog").lastChild.remove()};
async function say(t,hold){
  menuEl.innerHTML="";menuEl.hidden=true;scr.classList.remove("cmd","sub");menu=null;logLine(t);
  const box=document.createElement("p");msgEl.textContent="";msgEl.append(box);
  if(reduceM){box.textContent=t}else{let done=false;const finish=()=>{done=true};skip=finish;
    for(let k=1;k<=t.length&&!done;k++){box.textContent=t.slice(0,k);await new Promise(r=>setTimeout(r,16))}box.textContent=t}
  msgEl.insertAdjacentHTML("beforeend",'<span class="more" aria-hidden="true">&#9660;</span>');
  await wait(hold??750);
}
const anim=async(el,cls,ms)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);await wait(ms);el.classList.remove(cls)};
function hpBar(id,v,max){const el=$(id),r=v/max;el.style.width=(r*100)+"%";el.className=r>.5?"":r>.2?"mid":"low"}
function drawInfo(){
  $("ename").textContent=BN();$("elv").textContent="Lv"+B.b.lv;hpBar("ehp",B.bhp,B.b.hp);
  $("plv").textContent="Lv"+LV;hpBar("php",B.j.hp,B.j.max);$("phpn").textContent=`${B.j.hp}/${B.j.max}`;
  const st=[];if(B.j.conc)st.push(RULES.short(B.j.conc));if(B.j.ward)st.push(B.j.ward>1?"Death Ward x2":"Death Ward");if(B.j.plan)st.push("Contingency");if(B.j.adv)st.push("Advantage");
  $("pstat").textContent=st.join(" · ");
}
const bossLv=i=>RULES.boss(i,M[i].id,M[i].bm).lv;
function renderList(){
  $("bosslist").innerHTML=`<p class="lab" style="margin:0 0 4px;color:var(--gold2)">Choose your foe</p>`+reach().map(i=>`<button type="button" data-b="${i}" aria-pressed="${!!B&&B.i===i}"><span>${esc(cap(M[i].boss))}</span><small>${esc(M[i].z)} · Lv${bossLv(i)}${beaten.has(i)?" · defeated":""}</small></button>`).join("")+
    `<p class="k" style="margin:6px 0 0">Bosses of realms still in fog cannot be reached yet.</p>`;
}
/* menus: each item is [label, info, action, disabled] */
/* each item: [label, info, action, disabled, title, role, super effective] */
const opts=g=>RULES.actions(B,battleSpells()).filter(a=>a[4]===g).map(a=>[a[1],(a[7]?"Super effective against this boss: double effect! · ":"")+a[2]+(a[5]?` · real skill: ${a[5][8]}`:""),()=>turn(a[0],a[5]),a[3],a[1]+` (${a[6]})`+(a[7]?", super effective":""),a[6],a[7]]);
function mainMenu(){
  showMenu("main",[["FIGHT","Mace, cantrip and Channel Divinity",()=>showMenu("sub",opts("fight"))],["SPELLS","Spells that use slots",()=>showMenu("sub",opts("spell"))],["BAG","Coffee and snapshots",()=>showMenu("sub",opts("bag"))],["RUN","Retreat to choose another foe",run]],`What will ${UP("Joel")} do?`)}
function showMenu(kind,items,prompt){
  menu={kind,items};cur=Math.max(0,items.findIndex(x=>!x[3]));
  scr.classList.toggle("cmd",kind==="main");scr.classList.toggle("sub",kind==="sub");
  if(kind==="main"){msgEl.innerHTML="";const p=document.createElement("p");p.textContent=prompt;msgEl.append(p)}
  else{msgEl.innerHTML='<p class="minfo" id="minfo"></p>'}
  menuEl.hidden=false;paintMenu();
}
function paintMenu(){
  menuEl.className="menu "+menu.kind;
  menuEl.innerHTML=menu.items.map((x,k)=>`<button type="button" role="menuitem" data-k="${k}" class="${[k===cur?"on":"",x[6]?"super":""].join(" ").trim()}" title="${esc(x[4]||x[0])}" ${x[3]?"disabled":""}>${esc(x[0])}${x[5]?` <span class="role ${x[5]}">(${x[5]})</span>`:""}</button>`).join("")+(menu.kind==="sub"?`<button type="button" role="menuitem" data-k="back" class="back">Back</button>`:"");
  if(menu.kind==="sub"){const it=menu.items[cur];$("minfo").innerHTML=it?`<b>${esc(it[0])}${it[5]?` (${esc(it[5])})`:""}</b>${esc(it[1])}`:""}
  const on=menuEl.querySelector(".on");if(on&&on.scrollIntoView&&menuEl.scrollHeight>menuEl.clientHeight)on.scrollIntoView({block:"nearest"});
}
function choose(k){if(busy||!menu)return;if(k==="back"){if(menu.kind==="sub"){FX.sfx("close");mainMenu()}return}const it=menu.items[k];if(!it||it[3])return;FX.sfx("click");it[2]()}
menuEl.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;const k=b.dataset.k==="back"?"back":+b.dataset.k;if(k!=="back"){cur=k;paintMenu()}choose(k)});
menuEl.addEventListener("mouseover",e=>{const b=e.target.closest("button[data-k]");if(b&&b.dataset.k!=="back"&&!b.disabled&&+b.dataset.k!==cur){cur=+b.dataset.k;paintMenu()}});
scr.addEventListener("click",e=>{if(!e.target.closest("button")&&skip)skip()});
scr.addEventListener("keydown",e=>{
  if(busy){if(["Enter"," ","z","Z"].includes(e.key)&&skip){e.preventDefault();skip()}return}
  if(!menu)return;const n=menu.items.length,cols=menu.kind==="main"?2:1;
  const mv={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[e.key];
  if(mv){e.preventDefault();let c=cur;for(let t=0;t<n;t++){c=(c+mv+n)%n;if(!menu.items[c][3])break}cur=c;FX.sfx("move");paintMenu();return}
  if(["Enter"," ","z","Z"].includes(e.key)){e.preventDefault();choose(cur);return}
  if(["Escape","x","X","Backspace"].includes(e.key)&&menu.kind==="sub"){e.preventDefault();e.stopPropagation();mainMenu()}
});
async function startBattle(i){
  if(busy)return;busy=true;
  const J=RULES.joel({hp:HP,pb:PB,mod:{STR:MOD("STR"),DEX:MOD("DEX"),CON:MOD("CON"),INT:MOD("INT"),WIS:MOD("WIS"),CHA:MOD("CHA")},slots:SLOTS});
  B=RULES.start(i,M[i].id,M[i].bm,J);B.i=i;
  renderList();const [c1,c2]=BCOL[i%BCOL.length];
  const bs=SPR.boss[M[i].id];const id=M[i].id,shut={};if(bs)[...(EYES[id]||"")].forEach(k=>{shut[k]=bs.p.k});
  $("esprite").innerHTML=`<div class="sw">${bs?pxsvg(bs.r,6,bs.p)+(EYES[id]?pxsvg(bs.r,6,{...bs.p,...shut}).replace('class="pxi"','class="pxi eyes"'):""):pxsvg(SPR.beast,6,{M:c1,m:c2})}</div>`;
  $("esprite").dataset.idle=IDLE[id]||"bob";$("psprite").innerHTML=`<div class="sw">${pxsvg(SPR.hero,6)}${pxsvg(SPR.heroCast,6).replace('class="pxi"','class="pxi cast"')}</div>`;pose(false);blinkLoop();
  scr.classList.add("live");scr.classList.remove("over");$("esprite").classList.remove("faint");$("psprite").classList.remove("faint");drawInfo();
  scr.focus({preventScroll:true});FX.sfx("encounter");MUSIC.scene("battle");
  await anim(scr,"wipe",500);$("esprite").classList.add("enter-e");$("psprite").classList.add("enter-p");await wait(650);
  $("esprite").classList.remove("enter-e");$("psprite").classList.remove("enter-p");
  await say(`${BN()} blocks the road to ${UP(M[i].z)}!`);
  const sk=battleSpells().filter(s=>s[9]===i).map(s=>RULES.short(s[0]));
  await say(sk.length?`Skills from ${M[i].z} are super effective here: ${sk.join(", ")}.`:B.b.undead?"It is undead: Turn Undead will work on it.":"Damage spells, wards and healing will win this. The mace alone will not.",900);
  busy=false;mainMenu();
}
/* play back the events the rules produced */
function weave(sch){let w={};try{w=JSON.parse(localStorage.getItem("ql-weave")||"{}")||{}}catch{w={}}w[sch]=1;try{localStorage.setItem("ql-weave",JSON.stringify(w))}catch{}
  if(battleSpells().every(s=>w[s[2]]))FX.ach("weaver")}
const SPK=t=>t.replace(/\bJoel\b/g,"JOEL").replace(/^It(?!'s super)\b/,BN());
async function playEv(evs){
  let posing=false;
  for(const e of evs){
    const announce=!!(e.lunge||e.pose);
    if(e.pose){pose(true);posing=true}
    if(announce&&e.say)await say(SPK(e.say),350);
    if(e.lunge==="p")await anim($("psprite"),"lunge-p",350);
    if(e.fx){const ps=[fx(e.fx)];if(e.lunge==="e")ps.push(anim($("esprite"),"lunge-e",350));await Promise.all(ps);if(posing){pose(false);posing=false}}
    if(!announce&&e.say)await say(SPK(e.say),e.soft?500:undefined);
    if(e.crit){FX.sfx("crit");FX.ach("crit")}
    if(e.se){FX.sfx("crit");const bf=scr.querySelector(".bfield");if(bf&&!reduceM)anim(bf,"shake",400)}
    if(e.hurt==="e"){FX.sfx("hit");BFX.num("esprite",e.n,"#fff");await anim($("esprite"),"blink",500);hpBar("ehp",B.bhp,B.b.hp);await wait(400)}
    if(e.hurt==="p"){FX.sfx("hit");BFX.num("psprite",e.n,"#ff8a7a");await anim($("psprite"),"blink",500);drawInfo();await wait(400)}
    if(e.heal){FX.sfx("heal");drawInfo()}
    if(e.real)logLine("Real skill: "+e.real,"real");
    if(e.weave)weave(e.weave);
    drawInfo();
  }
  if(posing)pose(false);
}
async function turn(id,spell){
  if(busy||!B||B.over)return;busy=true;menuEl.hidden=true;scr.classList.remove("cmd","sub");menu=null;
  await playEv(RULES.act(B,id,spell));
  if(B.bhp<=0)return win();
  await playEv(RULES.bossTurn(B));
  if(B.j.hp<B.j.max/2)B.low=true;
  if(B.bhp<=0)return win();
  if(B.j.hp<=0)return lose();
  busy=false;mainMenu();
}
async function win(){
  B.over=true;beaten.add(B.i);await Promise.all([anim($("esprite"),"faint",650),fx("faint")]);$("esprite").classList.add("faint");
  await say(`${BN()} was defeated!`);await say(`${UP(M[B.i].z)} is safe.`);
  FX.sfx("victory");setTimeout(()=>{if(!B||B.over)MUSIC.scene("map")},2200);FX.ach("slayer");if(!B.low)FX.ach("flawless");if(reach().every(i=>beaten.has(i)))FX.ach("archmage");renderList();endMenu();
}
async function lose(){
  B.over=true;$("psprite").classList.add("faint");FX.sfx("defeat");setTimeout(()=>{if(!B||B.over)MUSIC.scene("map")},1800);await say(`${UP("Joel")} falls to one knee!`);
  await say("A good cleric keeps backups. Take a long rest and try again.");endMenu();
}
function endMenu(){busy=false;scr.classList.add("over");showMenu("main",[["REMATCH","Fight this boss again",()=>startBattle(B.i)],["NEW FOE","Choose another boss",run]],"The battle is over.")}
async function run(){if(B&&!B.over){busy=true;FX.sfx("flee");await say(`${UP("Joel")} retreats to the keep to prepare.`,600)}busy=false;B=null;menu=null;MUSIC.scene("map");idle()}
function idle(){BFX.end();clearTimeout(blinkT);scr.classList.remove("live","cmd","sub","over");menuEl.hidden=true;menuEl.innerHTML="";$("esprite").innerHTML="";$("psprite").innerHTML="";
  msgEl.innerHTML='<p>Choose a foe from the list. You fight as a level 10 cleric with the spells Joel has actually learned; each one names its real skill in the battle log.</p>';renderList();
  $("ename").textContent="???";$("elv").textContent="";hpBar("ehp",1,1);$("plv").textContent="Lv"+LV;hpBar("php",1,1);$("phpn").textContent=`${HP}/${HP}`;$("pstat").textContent=""}
$("bosslist").addEventListener("click",e=>{const b=e.target.closest("button[data-b]");if(b&&!busy)startBattle(+b.dataset.b)});
idle();

/* ---------- Subnet Sigils ---------- */
const ipS=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join(".");
const maskOf=p=>p===0?0:(0xFFFFFFFF<<(32-p))>>>0;
const best=()=>{try{return+(localStorage.getItem("ql-subnet")||0)}catch{return 0}};
let SG={on:false,score:0,t:60,q:null,lock:false,timer:0};
function pick(){
  const base=[()=>(10<<24|d(255)<<16|d(255)<<8|d(254))>>>0,()=>(172<<24|(15+d(16))<<16|d(255)<<8|d(254))>>>0,()=>(192<<24|168<<16|d(255)<<8|d(254))>>>0][d(3)-1]();
  const p=19+d(11),m=maskOf(p),net=(base&m)>>>0,size=2**(32-p),bc=(net+size-1)>>>0,hosts=size-2,kind=["net","bc","hosts","mask"][d(4)-1];
  let ans,opts,qq;
  if(kind==="net"){qq=`Network address of ${ipS(base)}/${p}?`;ans=ipS(net);opts=[net,(net+size)>>>0,(net-size)>>>0,(net&maskOf(p-1))>>>0===net?(net+2*size)>>>0:(net&maskOf(p-1))>>>0].map(ipS)}
  else if(kind==="bc"){qq=`Broadcast address of ${ipS(base)}/${p}?`;ans=ipS(bc);opts=[bc,(bc-size)>>>0,(bc+size)>>>0,(bc-1)>>>0].map(ipS)}
  else if(kind==="hosts"){qq=`Usable hosts in a /${p}?`;ans=String(hosts);opts=[hosts,size,size-1,size*2-2].map(String)}
  else{qq=`Subnet mask for /${p}?`;ans=ipS(maskOf(p));opts=[p,p-1,p+1,p-2].map(x=>ipS(maskOf(x)))}
  opts=[...new Set(opts)];while(opts.length<4)opts.push(ipS((net+size*(opts.length+2))>>>0));
  opts.sort(()=>Math.random()-.5);
  return{qq,ans,opts,why:`/${p} makes blocks of ${size} addresses. ${ipS(base)} sits in ${ipS(net)} to ${ipS(bc)}: ${hosts} usable hosts, mask ${ipS(m)}.`};
}
function sgRender(){
  $("sgstat").textContent=`Time ${SG.t}s · Score ${SG.score} · Best ${best()}`;
  if(!SG.q){$("sgq").textContent=SG.on?"":"Sixty seconds. Four choices a question. Subnet fast.";$("sgopts").innerHTML="";return}
  $("sgq").textContent=SG.q.qq;
  $("sgopts").innerHTML=SG.q.opts.map(o=>`<button type="button" data-o="${esc(o)}" ${SG.lock||!SG.on?"disabled":""}>${esc(o)}</button>`).join("");
}
function sgNext(){SG.q=pick();SG.lock=false;sgRender()}
function sgEnd(){clearInterval(SG.timer);SG.on=false;SG.lock=true;const b=best();if(SG.score>b){try{localStorage.setItem("ql-subnet",String(SG.score))}catch{}}
  $("sgfb").textContent=`Time! You scored ${SG.score}.${SG.score>b?" A new best.":""}`;if(SG.score>=10)FX.ach("subnet");FX.sfx("over");$("sgstart").textContent="Play again";sgRender()}
$("sgstart").onclick=()=>{FX.sfx("start");clearInterval(SG.timer);SG={on:true,score:0,t:60,q:null,lock:false,timer:0};$("sgfb").textContent="";sgNext();
  SG.timer=setInterval(()=>{SG.t--;if(SG.t<=0){SG.t=0;sgEnd()}else $("sgstat").textContent=`Time ${SG.t}s · Score ${SG.score} · Best ${best()}`},1000)};
$("sgopts").addEventListener("click",e=>{const b=e.target.closest("button[data-o]");if(!b||!SG.on||SG.lock)return;SG.lock=true;
  const ok=b.dataset.o===SG.q.ans;if(ok){SG.score++;FX.sfx("ok")}else FX.sfx("no");
  $("sgfb").textContent=(ok?"Correct. ":`Not quite: ${SG.q.ans}. `)+SG.q.why;
  [...$("sgopts").children].forEach(x=>{x.disabled=true;if(x.dataset.o===SG.q.ans)x.classList.add("right");else if(x===b)x.classList.add("wrong")});
  setTimeout(()=>{if(SG.on)sgNext()},ok?700:1800)});
sgRender();

/* ---------- Firewall Keep ---------- */
const ext=()=>`${[203,198,45,91][d(4)-1]}.${d(254)}.${d(254)}.${d(254)}`;
const PK=[
 [()=>({p:"TCP",port:443,src:ext(),dst:"10.0.1.10"}),true,"HTTPS to the web server is allowed (rule 1)."],
 [()=>({p:"TCP",port:22,src:`10.0.9.${d(254)}`,dst:`10.0.1.${d(60)}`}),true,"SSH from the admin net is allowed (rule 2)."],
 [()=>({p:"UDP",port:53,src:`10.0.2.${d(254)}`,dst:"10.0.1.53"}),true,"DNS to the resolver is allowed (rule 3)."],
 [()=>({p:"TCP",port:22,src:ext(),dst:`10.0.1.${d(60)}`}),false,"SSH from the internet is not the admin net (rule 2), so default deny."],
 [()=>({p:"TCP",port:3389,src:ext(),dst:`10.0.1.${d(60)}`}),false,"RDP from outside matches no rule: default deny."],
 [()=>({p:"TCP",port:443,src:ext(),dst:"10.0.1.20"}),false,"HTTPS, but not to the web server (rule 1 names 10.0.1.10 only)."],
 [()=>({p:"UDP",port:53,src:`10.0.2.${d(254)}`,dst:"10.0.1.10"}),false,"DNS, but not to the resolver (rule 3 names 10.0.1.53 only)."],
 [()=>({p:"TCP",port:23,src:ext(),dst:`10.0.1.${d(60)}`}),false,"Telnet matches no rule: default deny."],
 [()=>({p:"TCP",port:445,src:ext(),dst:`10.0.1.${d(60)}`}),false,"SMB from the internet matches no rule: default deny."]
];
let FW={on:false};const fwBest=()=>{try{return+(localStorage.getItem("ql-fw")||0)}catch{return 0}};
function fwStat(){$("fwstat").textContent=`Gate ${"■".repeat(Math.max(0,FW.hp||0))}${"□".repeat(3-Math.max(0,FW.hp||0))} · Score ${FW.score||0} · Best ${fwBest()}`}
function fwSpawn(){const k=PK[d(PK.length)-1];FW.cur={pk:k[0](),ok:k[1],why:k[2]};FW.x=0;FW.dur=Math.max(4500,8000-FW.score*200);FW.t0=performance.now();
  $("pkt").textContent=`${FW.cur.pk.p} ${FW.cur.pk.port} · ${FW.cur.pk.src} → ${FW.cur.pk.dst}`;$("pkt").style.left="0%";$("pkt").hidden=false}
function fwFrame(now){if(!FW.on)return;const f=Math.min(1,(now-FW.t0)/FW.dur);$("pkt").style.left=`calc(${f*100}% - ${f*($("pkt").offsetWidth+26)}px)`;
  if(f>=1)return fwDecide(true,true);FW.raf=requestAnimationFrame(fwFrame)}
function fwDecide(allow,timeout){if(!FW.on||!FW.cur)return;cancelAnimationFrame(FW.raf);const right=allow===FW.cur.ok;
  if(right){FW.score++;FX.sfx("ok")}else{FW.hp--;FX.sfx("no")}
  $("fwfb").textContent=`${timeout?"It reached the gate unchecked, so it passed. ":""}${right?"Correct":"Wrong"}: ${FW.cur.why}`;
  FW.cur=null;$("pkt").hidden=true;fwStat();if(FW.hp<=0)return fwEnd();
  FW.to=setTimeout(()=>{if(!FW.on)return;fwSpawn();FW.raf=requestAnimationFrame(fwFrame)},right?1200:2400)}
function fwEnd(){FX.sfx("over");FW.on=false;$("pkt").hidden=true;const b=fwBest();if(FW.score>b){try{localStorage.setItem("ql-fw",String(FW.score))}catch{}}
  $("fwfb").textContent+=` The gate falls. You held it for ${FW.score} packets.`;if(FW.score>=15)FX.ach("warden");$("fwstart").textContent="Defend again";fwStat();["fwallow","fwdeny"].forEach(i=>$(i).disabled=true)}
$("fwstart").onclick=()=>{FX.sfx("start");cancelAnimationFrame(FW.raf);clearTimeout(FW.to);FW={on:true,hp:3,score:0};$("fwfb").textContent="";["fwallow","fwdeny"].forEach(i=>$(i).disabled=false);fwStat();fwSpawn();FW.raf=requestAnimationFrame(fwFrame)};
$("fwallow").onclick=()=>fwDecide(true,false);$("fwdeny").onclick=()=>fwDecide(false,false);
document.addEventListener("keydown",e=>{if(!FW.on||tab!=="fw"||/INPUT|TEXTAREA/.test(e.target.tagName||""))return;if(e.key==="a"||e.key==="A"){e.preventDefault();fwDecide(true,false)}if(e.key==="d"||e.key==="D"){e.preventDefault();fwDecide(false,false)}});
fwStat();
function stopGames(){if(SG.on){clearInterval(SG.timer);SG.on=false;SG.q=null;$("sgfb").textContent="Paused: start again when you are ready.";$("sgstart").textContent="Start the sixty seconds";sgRender()}
  if(FW.on){FW.on=false;cancelAnimationFrame(FW.raf);clearTimeout(FW.to);$("pkt").hidden=true;["fwallow","fwdeny"].forEach(i=>$(i).disabled=true);$("fwfb").textContent="The siege paused while you were away.";$("fwstart").textContent="Defend the keep"}}
}
