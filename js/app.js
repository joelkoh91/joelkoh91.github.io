/* Core: header, map, quest log, character sheet, spellbook, skill checks, halls, chronicles, tavern */
const NAV=[["map","Map","map"],["sheet","Sheet","shield"],["spells","Spells","book"],["check","Roll","die"],["arena","Arena","swords"],["halls","CCNA","gate"],["camp","Past","banner"],["tavern","Tavern","mug"]];

const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const sgn=n=>(n>=0?"+":"")+n;

/* ===== derived numbers ===== */
const cleared=M.filter(m=>m.st==="cleared").length;
const curI=Math.max(M.findIndex(m=>m.st==="current"),cleared-1);
/* Joel is a level 10 cleric: the level is fixed, and progress shows as realms cleared */
const LV=10,PB=2+Math.floor((LV-1)/4);
/* level 10 cleric spell slots, 1st to 5th */
const SLOTS=[4,3,3,3,2];
const ORD=["","1st","2nd","3rd","4th","5th","6th"];
const CCNA=(()=>{const c=CONFIG.ccna||{},today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Singapore"}).format(new Date()),days=c.date?Math.round((Date.parse(c.date)-Date.parse(today))/864e5):null,nice=c.date?new Date(c.date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}):"";return{passed:c.result==="passed",days,nice}})();
const CPM=CONFIG.cpmai?` (target ${CONFIG.cpmai})`:"";
const CREDS=CCNA.passed?`MBA, PMP, CSM, ICAgile Certified Professional, CCNA. In progress: PMI CPMAI${CPM}.`:`MBA, PMP, CSM, ICAgile Certified Professional. In progress: CCNA 200-301 and PMI CPMAI${CPM}.`;
const SCORE={},SRC={},PEND={};
AB.forEach(([k])=>{SRC[k]=[];PEND[k]=0;M.forEach(m=>{if(m.g[k]){if(m.st==="cleared")SRC[k].push([m.c,m.g[k]]);if(m.st==="current")PEND[k]+=m.g[k]}});(BG[k]||[]).forEach(b=>SRC[k].push(b));SCORE[k]=10+SRC[k].reduce((a,b)=>a+b[1],0)});
const MOD=k=>Math.floor((SCORE[k]-10)/2);
const mState=src=>{const ids=[].concat(src);if(ids.some(i=>M[i].st==="cleared"))return 1;if(ids.some(i=>M[i].st==="current"))return .5;return 0};
const skill=name=>{const s=SK.find(x=>x[0]===name);let lvl=s[2]==="bg"?s[3]:mState(s[2]);if(lvl===1&&DOMAIN.expertise.includes(name))lvl=2;const p=lvl===2?2*PB:lvl===1?PB:0;return{lvl,ab:s[1],bonus:MOD(s[1])+p}};
const HP=8+MOD("CON")+(LV-1)*(5+MOD("CON"));

/* ===== header ===== */
$("crest").innerHTML=pxsvg(SPR.hero,4);
$("lvbadge").textContent=LV;
$("clsline").textContent=`Level ${LV} Cleric of the ${DOMAIN.name} Domain · Background: Guild Strategist`;
$("hpt").textContent=`HP ${HP} / ${HP}`;
$("xpf").style.width=`calc(${cleared/M.length*100}% - 6px)`;
$("xpt").textContent=`Realms ${cleared}/${M.length}`;
$("abar").innerHTML=NAV.map((n,i)=>`<a href="#${n[0]}" title="${n[1]} (key ${i+1})"><b>${i+1}</b>${pxsvg(SPR[n[2]],3)}<span>${n[1]}</span></a>`).join("");

/* ===== overworld map: drawn on a small canvas, scaled up with crisp pixels ===== */
let sel=curI;const VIS=new Set();const fig=$("fig"),cv=$("cv"),locs=$("locs");
const mh=document.createElement("div");mh.className="mhero";mh.setAttribute("aria-hidden","true");fig.append(mh);
const HF={stand:pxsvg(SPR.hero,3),walk:pxsvg(SPR.heroWalk,3)};let MP=[],mapGW=0,hp=null,hw=null,hat=curI;
const rest=i=>{const[x,y]=MP[i];return[x-28<4?x+10:x-28,y-10]},restFace=i=>MP[i][0]-28<4,road=i=>{const[x,y]=MP[i];return[x-9,y-9]};
const put=(ctx,rows,x,y,over)=>rows.forEach((row,j)=>[...row].forEach((c,i)=>{const col=(over&&over[c])||PAL[c];if(c!=="."&&col){ctx.fillStyle=col;ctx.fillRect(x+i,y+j,1,1)}}));
/* keeps wear their realm's colours; a locked realm's colours are faded into the fog */
const fade=h=>{const n=parseInt(h.slice(1),16),m=(v,g)=>Math.round(v*.35+g*.65);return"#"+[m(n>>16,0xb0),m((n>>8)&255,0xa8),m(n&255,0x94)].map(v=>v.toString(16).padStart(2,"0")).join("")};
const realmOf=id=>REALMS[id]||{wall:{W:"#ecdcb4",w:"#b8955a",T:"#6b4a1e"},flag:["xxxxxxx","xxxxxxx","xxxxxxx","xxxxxxx","xxxxxxx"],p:{x:"#b32828"},why:"the realm's colours"};
const realmCol=(m,extra)=>{const R=realmOf(m.id),c={...R.wall,...R.p};if(m.st==="locked")Object.keys(c).forEach(k=>{c[k]=fade(c[k])});return{...c,...extra}};
function draw(){
  const W=fig.clientWidth,H=fig.clientHeight;if(!W)return;
  const S=3,gw=Math.ceil(W/S),gh=Math.ceil(H/S);cv.width=gw;cv.height=gh;
  const ctx=cv.getContext("2d");let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const img=ctx.createImageData(gw,gh),d=img.data;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const e=Math.min(x,y,gw-1-x,gh-1-y),o=(y*gw+x)*4;
    const c=e<2?[141,107,56]:e<6&&(x+y)%2?[205,178,122]:e<4?[218,196,146]:rnd()<.05?[221,201,152]:[234,218,176];d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255}
  ctx.putImageData(img,0,0);
  const cols=W>=560?4:3,rows=Math.ceil(M.length/cols),cw=gw/cols,rh=gh/rows;
  const P=M.map((m,i)=>{const r=Math.floor(i/cols);let c=i%cols;if(r%2)c=cols-1-c;return[Math.round((c+.5)*cw),Math.round(r*rh+rh*.46)]});
  /* river */
  const bz=t=>{const p0=[gw+4,gh*.06],p1=[gw*.68,gh*.32],p2=[gw*.86,gh*.6],p3=[-4,gh*.93];const u=1-t;return[u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]};
  for(let t=0;t<=1;t+=1/(gw*3)){const[x,y]=bz(t);ctx.fillStyle="#4f86a8";ctx.fillRect(Math.round(x)-2,Math.round(y)-1,4,3);ctx.fillStyle="#7fb0cc";ctx.fillRect(Math.round(x)-1,Math.round(y),2,1)}
  /* scenery, kept clear of keeps and labels */
  const last=Math.floor((M.length-1)/cols),used=M.map((m,i)=>Math.floor(i/cols)===last?(last%2?cols-1-i%cols:i%cols):-1),ec=[...Array(cols).keys()].reverse().find(c=>!used.includes(c));
  const clear=(x,y)=>P.every(([px,py],i)=>!(Math.abs(x-px)<(i===curI?30:22)&&y>py-(i===curI?24:16)&&y<py+24))&&!(ec!==undefined&&Math.abs(x-(ec+.5)*cw)<cw*.4&&y>last*rh);
  const n=Math.round(gw*gh/170);
  for(let i=0;i<n;i++){const x=Math.round(rnd()*(gw-16))+4,y=Math.round(rnd()*(gh-16))+6;if(!clear(x+5,y+3))continue;
    if(y<gh*.32&&rnd()<.75)put(ctx,SPR.mtn,x,y);else{put(ctx,SPR.tree,x,y);if(rnd()<.6&&clear(x+9,y+4))put(ctx,SPR.tree,x+5,y+3)}}
  /* compass in the empty corner of the last row */
  for(let c=cols-1;c>=0;c--)if(!used.includes(c)){const cx=Math.round((c+.5)*cw),cy=Math.round(last*rh+rh*.45),R=Math.round(Math.min(cw,rh)*.22);
    ctx.fillStyle="#2a1a0c";for(let a=0;a<64;a++){ctx.fillRect(Math.round(cx+R*Math.cos(a/64*6.283)),Math.round(cy+R*Math.sin(a/64*6.283)),1,1)}
    for(let k=-R+1;k<R;k++){ctx.fillStyle=k<0?"#8f1d1d":"#2a1a0c";ctx.fillRect(cx,cy+k,1,1);ctx.fillStyle="#6b4a1e";ctx.fillRect(cx+k,cy,1,1)}
    put(ctx,["K...K","KK..K","K.K.K","K..KK","K...K"],cx-2,cy-R-8);break}
  /* road */
  const seg=(a,b,col,sz,gap)=>{for(let i=a;i<b;i++){const[x1,y1]=P[i],[x2,y2]=P[i+1],L=Math.hypot(x2-x1,y2-y1);for(let s=0;s<=L;s+=gap){ctx.fillStyle=col;ctx.fillRect(Math.round(x1+(x2-x1)*s/L),Math.round(y1+(y2-y1)*s/L)+8,sz,sz)}}};
  seg(curI,M.length-1,"#a07a5a",1,5);seg(0,curI,"#8f1d1d",2,4);
  const night=FX.night();if(night){ctx.fillStyle="rgba(14,16,48,.5)";ctx.fillRect(0,0,gw,gh);ctx.fillStyle="#fff8e6";for(let i=0;i<gw*gh/500;i++)ctx.fillRect(Math.floor(rnd()*gw),Math.floor(rnd()*gh),1,1)}
  /* keeps */
  M.forEach((m,i)=>{const[x,y]=P[i],kx=x-8,ky=y-7;put(ctx,SPR.keep,kx,ky,realmCol(m,night&&m.st!=="locked"?{O:"#f5c542"}:{}));
    put(ctx,banner(m.id),kx+11,ky-8,realmCol(m));
    if(m.st==="locked"){ctx.fillStyle="#fbf4e2";for(let yy=ky+2;yy<ky+16;yy++)for(let xx=kx-3;xx<kx+19;xx++)if((xx+yy)%2===0&&rnd()<.55)ctx.fillRect(xx,yy,1,1)}
    if(i===sel){ctx.fillStyle="#d4a944";for(let xx=kx-3;xx<kx+19;xx++)if(xx%2===0){ctx.fillRect(xx,ky+16,1,1)}}});
  const[hx,hy]=P[curI];MP=P;heroPlace(gw!==mapGW);mapGW=gw;
  /* labels and click targets */
  const bw=Math.min(cw*S*.95,150);
  locs.innerHTML=M.map((m,i)=>{const[x,y]=P[i];return`<button type="button" class="loc" data-i="${i}" aria-pressed="${i===sel}" aria-label="${esc(m.s)}: ${esc(m.z)}, ${esc(m.c)}, ${ST[m.st]}" style="left:${x*S-bw/2}px;top:${(y-9)*S}px;width:${bw}px;height:${17*S+28}px"><span>${esc(m.s)}</span></button>`}).join("")+(M.some(m=>m.st==="current")?`<span class="bang" style="left:${hx*S-8}px;top:${(hy-7)*S-44}px">!</span>`:"");
}
const mapObs=new ResizeObserver(draw);mapObs.observe(fig);
/* Joel walks the road to whichever keep is chosen */
function heroPlace(resized){if(!hw||resized){if(hw){cancelAnimationFrame(hw.raf);hw=null}heroAt(rest(hat),restFace(hat));mh.innerHTML=HF.stand}}
function heroAt(p,left){hp=p;mh.style.transform=`translate(${Math.round(p[0])*3}px,${Math.round(p[1])*3}px)`;mh.classList.toggle("left",!!left)}
function walkTo(b){
  if(!MP.length)return;if(reduce||!hp){if(hw)cancelAnimationFrame(hw.raf);hw=null;hat=b;heroAt(rest(b),restFace(b));mh.innerHTML=HF.stand;return}
  if(!hw&&b===hat){heroAt(rest(b),restFace(b));return}
  let from=hat;if(hw){cancelAnimationFrame(hw.raf);const nx=hw.pts.slice(hw.seg+1).find(q=>q.k!=null);from=nx?nx.k:hw.to}
  const pts=[{p:hp.slice()}];if(!hw)pts.push({p:road(hat),k:hat});const dir=b>=from?1:-1;for(let k=from;k!==b+dir;k+=dir)pts.push({p:road(k),k});pts.push({p:rest(b)});
  const P2=pts.filter((q,i)=>i===0||Math.hypot(q.p[0]-pts[i-1].p[0],q.p[1]-pts[i-1].p[1])>.5);const lens=P2.slice(1).map((q,i)=>Math.hypot(q.p[0]-P2[i].p[0],q.p[1]-P2[i].p[1])),tot=lens.reduce((a,c)=>a+c,0);
  if(tot<1){hat=b;heroAt(rest(b),restFace(b));return}
  const v=Math.max(.06,tot/2200),t0=performance.now();hw={pts:P2,seg:0,to:b,raf:0,from:hw&&hw.from!=null?hw.from:from};mh.classList.add("walking");
  const step=now=>{let dist=(now-t0)*v,i=0;while(i<lens.length-1&&dist>lens[i]){dist-=lens[i];i++}hw.seg=i;
    if(i>=lens.length-1&&dist>=lens[i]){if(Math.abs(b-hw.from)===M.length-1)FX.ach("pilgrim");hw=null;hat=b;mh.classList.remove("walking");mh.innerHTML=HF.stand;heroAt(rest(b),restFace(b));return}
    const a=P2[i].p,c=P2[i+1].p,f=Math.min(1,dist/lens[i]),dx=c[0]-a[0];heroAt([a[0]+dx*f,a[1]+(c[1]-a[1])*f],Math.abs(dx)>.5?dx<0:mh.classList.contains("left"));
    const fr=Math.floor((now-t0)/140)%2;if(fr&&mh.innerHTML!==HF.walk)FX.sfx("step",{vol:.5});mh.innerHTML=fr?HF.walk:HF.stand;hw.raf=requestAnimationFrame(step)};
  hw.raf=requestAnimationFrame(step)}
locs.addEventListener("click",e=>{const b=e.target.closest(".loc");if(b){FX.sfx("select");select(+b.dataset.i,true)}});
locs.addEventListener("keydown",e=>{const f=e.target.closest(".loc"),at=f?+f.dataset.i:sel;if(e.key==="ArrowRight"){e.preventDefault();FX.sfx("select");select(at+1,true)}if(e.key==="ArrowLeft"){e.preventDefault();FX.sfx("select");select(at-1,true)}});

function select(i,focus){
  sel=(i+M.length)%M.length;const m=M[sel],done=m.st==="cleared",lock=m.st==="locked";draw();walkTo(sel);
  VIS.add(sel);if(VIS.size===M.length)FX.ach("explorer");
  if(focus){const b=locs.querySelector(`[data-i="${sel}"]`);b&&b.focus()}
  const learned=SP.filter(s=>s[9]===sel).map(s=>`<a href="#spells" data-sp="${esc(s[0])}">${esc(s[0])}</a>`).join(" · ");
  $("ql").innerHTML=`<div class="qhead"><span class="px" style="color:#6a4f28;font-size:15px;font-weight:700">Quest ${sel+1} of ${M.length}</span><span class="tag s-${m.st}">${ST[m.st]}</span></div>
  <h3 class="qtitle"><span class="qflag" title="Banner: ${esc(realmOf(m.id).why)}">${pxsvg(realmOf(m.id).flag,4,realmCol(m))}</span>${esc(m.z)}</h3><p class="from">ESTP #8 module: ${esc(m.c)}${m.d?" · "+esc(m.d):""}</p>
  <p style="margin:0">${esc(m.t)}</p>
  <p class="lab">Objectives</p><ul>${m.q.map(q=>`<li class="${done?"done":""}">${esc(q)}</li>`).join("")}</ul>
  <p class="lab">${done?"Boss slain":lock?"Rumoured boss":"Boss ahead"}</p><p style="margin:0">${esc(m.boss[0].toUpperCase()+m.boss.slice(1))}</p>
  <p class="lab">Rewards</p><div class="rw"><span class="px" style="font-weight:700;font-size:16px">${Object.entries(m.g).map(([k,v])=>`+${v} ${k}`).join(" · ")}</span>${learned?`<br>Spells: ${learned}`:""}</div>
  ${m.scroll?`<p class="lab">Scroll</p><p style="margin:0"><a href="scrolls/${SLUGS[sel]}.html">Read the lab write-up</a></p>`:""}
  <div class="pg"><button type="button" id="prv">&#9664; Previous</button><button type="button" id="nxt">Next &#9654;</button></div>`;
  $("prv").onclick=()=>select(sel-1);$("nxt").onclick=()=>select(sel+1);
}

/* ===== character sheet ===== */
$("meta").innerHTML=[["Class and level",`Cleric ${LV}, ${DOMAIN.name} Domain`],["Background","Guild Strategist"],["Player","Joel"],["Race","Human (Singapore)"],["Alignment","Lawful good"],["Realms cleared",`${cleared} of ${M.length}`]].map(([a,b])=>`<div><span class="lbl">${a}</span>${b}</div>`).join("");
$("pb").textContent=sgn(PB);
$("abil").innerHTML=AB.map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="false"><span class="an">${n}</span><span class="am">${sgn(MOD(k))}</span><span class="as">${SCORE[k]}</span></button>`).join("");
$("abil").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.k,a=AB.find(x=>x[0]===k);
  $("abil").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  $("prov").innerHTML=`<b class="px">${a[1]}</b> stands for ${a[2].toLowerCase()}. Base 10${SRC[k].map(s=>`, ${esc(s[0])} ${sgn(s[1])}`).join("")}.${PEND[k]?` ${sgn(PEND[k])} more when the current quest is done.`:""}`});
$("saves").innerHTML=AB.map(([k,n])=>{const p=SAVES.includes(k);return`<div class="row"><span class="dot ${p?"p":""}"></span><span class="v">${sgn(MOD(k)+(p?PB:0))}</span><span class="sn">${n}</span></div>`}).join("");
const pp=10+skill("Troubleshooting").bonus;
$("trio").innerHTML=`<div><span class="lbl">Armour class</span><b>19</b><span style="font-size:17px">half plate and shield</span></div><div><span class="lbl">Initiative</span><b>${sgn(MOD("DEX"))}</b></div><div><span class="lbl">Speed</span><b>30 ft</b></div>`;
$("hpbox").innerHTML=`<span class="lbl">Hit points</span><div class="row"><b class="px" style="font-size:24px">${HP}</b><span>maximum · Hit dice ${LV}d8</span></div><div class="row"><span>Death saves: 3 successes (backups tested)</span></div><div class="row"><span>Passive perception ${pp}: notices the blinking amber port</span></div>`;
{const learned=SP.filter(x=>x[1]<9&&(x[9]===-1||x[9]>=0&&M[x[9]].st==="cleared")),can=learned.filter(x=>x[1]===0).length,dc=8+PB+MOD("WIS"),slots=SLOTS;
$("cast").innerHTML=`<span class="lbl">Spellcasting (Wisdom)</span><div class="trio" style="margin:6px 0 8px"><div><span class="lbl">Save DC</span><b>${dc}</b></div><div><span class="lbl">Attack</span><b>${sgn(PB+MOD("WIS"))}</b></div><div><span class="lbl">Prepared</span><b>${MOD("WIS")+LV}</b></div></div>
<div class="row">Spell slots:</div>${slots.map((n,i)=>`<div class="row"><span style="width:3em">${ORD[i+1]}</span>${"<span class=\"dot p\"></span>".repeat(n)}</div>`).join("")}<div class="row">Cantrips known: ${can} · Channel Divinity: 2 per rest</div><div class="row">Potent Spellcasting: +${MOD("WIS")} cantrip damage · Divine Intervention: 10% chance, once a week</div>`;}
$("skills").innerHTML=SK.map(s=>{const r=skill(s[0]);const cls=r.lvl===2?"e":r.lvl===1?"p":r.lvl===.5?"l":"";return`<div class="row"><span class="dot ${cls}"></span><span class="v">${sgn(r.bonus)}</span><span class="sn">${esc(s[0])}</span><span class="ab3">${s[1]}</span></div>`}).join("");

/* ===== spellbook ===== */
const spState=i=>i===-1?"cleared":i===-2?"current":M[i].st;
const SCH=["All","Abjuration","Conjuration","Divination","Enchantment","Evocation","Necromancy","Transmutation","Channel Divinity","Domain feature","Background feature"],ICON={Abjuration:"abj",Conjuration:"con",Divination:"div",Enchantment:"enc",Evocation:"evo",Necromancy:"nec",Transmutation:"tra","Channel Divinity":"cd","Domain feature":"dom","Background feature":"banner"};let school="All";
const spLabel=s=>s[2]==="Channel Divinity"?"Channel Divinity, 2 uses per rest":s[2]==="Domain feature"?`${DOMAIN.name} Domain feature`:s[2]==="Background feature"?"Guild Strategist background feature":s[1]===0?`${s[2]} cantrip`:`${["","1st","2nd","3rd","4th","5th","6th"][s[1]]}-level ${s[2].toLowerCase()}`;
const battleUse=s=>{const b=RULES.BATTLE[RULES.short(s[0])];const t=b?b.tip:s[0].startsWith("Turn Undead")?"Undead foes save or cannot act until hurt (uses Channel Divinity)":s[0].startsWith("Read Thoughts")?"WIS save or its next attacks have disadvantage, and you see its special coming (uses Channel Divinity)":s[0]==="Contingency Plan"?"Once per battle, the next blow against you does nothing":s[0]==="Potent Spellcasting"?`Toll the Dead deals +${MOD("WIS")} damage`:"";
  return t?`<p class="use"><b>In battle:</b> ${esc(t)}</p>`:s[1]<9?`<p class="use off">Utility magic: used outside battle.</p>`:""};
function renderSB(){
  $("sbf").innerHTML=SCH.map(s=>`<button type="button" data-s="${s}" aria-pressed="${s===school}">${s}</button>`).join("");
  $("sb").innerHTML=SP.filter(s=>school==="All"||s[2]===school).sort((a,b)=>(spState(a[9])==="locked")-(spState(b[9])==="locked")||a[1]-b[1]).map(s=>{
    const st=spState(s[9]),src=s[9]===-1?"Known from earlier campaigns":s[9]===-2?"Being learned now: PMI CPMAI":st==="locked"?`Not yet learned: ${M[s[9]].z}`:st==="current"?`Being learned now: ${M[s[9]].z}`:`Learned in ${M[s[9]].z} (${M[s[9]].c})`;
    return`<article class="page sp ${st}" tabindex="-1" data-n="${esc(s[0])}"><div class="hd">${pxsvg(SPR[ICON[s[2]]],5)}<div><h3>${esc(s[0])}</h3><p class="sch">${spLabel(s)}</p></div></div>
    <dl><dt>Casting time</dt><dd>${esc(s[3])}</dd><dt>Range</dt><dd>${esc(s[4])}</dd><dt>Components</dt><dd>${esc(s[5])}</dd><dt>Duration</dt><dd>${esc(s[6])}</dd><dt>Arcane focus</dt><dd>${esc(s[8])}</dd></dl>
    <p>${esc(s[7])}</p>${battleUse(s)}<p class="src">${esc(src)}</p></article>`}).join("");
}
$("sbf").addEventListener("click",e=>{const b=e.target.closest("button");if(b){school=b.dataset.s;renderSB()}});
$("ql").addEventListener("click",e=>{const a=e.target.closest("a[data-sp]");if(!a)return;school="All";renderSB();const c=[...document.querySelectorAll(".sp")].find(x=>x.dataset.n===a.dataset.sp);if(c){e.preventDefault();c.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center",inline:"center"});c.focus({preventScroll:true})}});
renderSB();
select(sel);

/* ===== skill check with a pixel d20 ===== */
(function(){const c=$("dcv").getContext("2d"),N=42,cx=21,cy=21;
  const hex=[0,1,2,3,4,5].map(i=>[cx+19*Math.cos(Math.PI/3*i-Math.PI/2),cy+19*Math.sin(Math.PI/3*i-Math.PI/2)]),tri=[[cx,cy-13],[cx+13,cy+10],[cx-13,cy+10]];
  const inside=(p,poly)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)r=!r}return r};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=[x+.5,y+.5];if(inside(p,hex)){c.fillStyle=inside(p,tri)?"#b32828":(x<cx?"#8f1d1d":"#6e1010");c.fillRect(x,y,1,1)}}
  const line=(a,b,col)=>{let[x0,y0]=a.map(Math.round),[x1,y1]=b.map(Math.round);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;c.fillStyle=col;for(;;){c.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
  for(let i=0;i<6;i++)line(hex[i],hex[(i+1)%6],"#000");
  for(let i=0;i<3;i++)line(tri[i],tri[(i+1)%3],"#f1d27a");
  [[0,0],[1,1],[2,1],[3,2],[4,2],[5,0]].forEach(([h,t])=>line(hex[h],tri[t],"#d4a944"));
})();
let enc=0,adv=false,spin=0,rolling=false;const logA=[];
function renderEnc(){
  $("enc").innerHTML=ENC.map((x,i)=>{const r=skill(x[1]);return`<button type="button" data-i="${i}" aria-pressed="${i===enc}"><span>${esc(x[0])}</span><span>DC ${x[2]}</span><small>${esc(x[1])} check, bonus ${sgn(r.bonus)}${r.lvl===0||r.lvl===.5?" (still training)":""}</small></button>`}).join("");
  const x=ENC[enc],r=skill(x[1]);const need=Math.min(20,Math.max(2,x[2]-r.bonus));let p=(21-need)/20;if(adv)p=1-(1-p)**2;
  $("math").innerHTML=`<span class="k">${esc(x[0])}</span><span class="big">d20 ${sgn(r.bonus)} vs DC ${x[2]}</span><span class="k">${esc(x[1])} bonus ${sgn(r.bonus)}: ${sgn(MOD(r.ab))} ${r.ab}${r.lvl>=1?` and ${r.lvl===2?"double ":""}proficiency`:""}. Chance to succeed: ${Math.round(p*100)}%${adv?" with advantage":""}.</span>`;
  $("tell").textContent="";
}
$("enc").addEventListener("click",e=>{const b=e.target.closest("button");if(b){FX.sfx("move");enc=+b.dataset.i;renderEnc()}});
$("adv").onclick=()=>{adv=!adv;$("adv").setAttribute("aria-pressed",String(adv));renderEnc()};
function roll(){
  if(rolling)return;rolling=true;FX.sfx("roll");const x=ENC[enc],r=skill(x[1]);
  const a=1+Math.floor(Math.random()*20),b=1+Math.floor(Math.random()*20),d=adv?Math.max(a,b):a,tot=d+r.bonus,ok=d===20||(d!==1&&tot>=x[2]);
  const fin=()=>{rolling=false;$("dn").dataset.n=d;FX.sfx(d===20?"nat20":d===1?"nat1":ok?"ok":"no");if(d===20)FX.ach("nat20");if(d===1)FX.ach("nat1");
    $("math").innerHTML=`<span class="k">${esc(x[0])}${adv?` · rolled ${a} and ${b}, kept ${d}`:""}</span><span class="big ${ok?"ok":"no"}">${d} ${sgn(r.bonus)} = ${tot} vs DC ${x[2]}</span><span class="${ok?"ok":"no"} px" style="font-size:17px;font-weight:700">${d===20?"Natural 20. Critical success!":d===1?"Natural 1. Critical failure.":ok?"Success.":"Failure."}</span>`;
    $("tell").textContent=ok?x[3]:x[4];
    logA.unshift(`${x[0]}: ${tot} vs DC ${x[2]}, ${ok?"success":"failure"}`);$("log").innerHTML=logA.slice(0,4).map(l=>`<li>&#9656; ${esc(l)}</li>`).join("")};
  if(reduce)return fin();
  spin+=360;$("die").style.transform=`rotate(${spin}deg)`;let k=0;
  const h=setInterval(()=>{$("dn").dataset.n=1+Math.floor(Math.random()*20);if(++k>11){clearInterval(h);fin()}},70);
}
$("roll").onclick=roll;$("die").addEventListener("click",roll);$("die").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();roll()}});
$("goroll").onclick=()=>{$("check").scrollIntoView({behavior:reduce?"auto":"smooth"});$("roll").focus({preventScroll:true})};
renderEnc();

/* ===== halls, chronicles, tavern ===== */
$("hallsl").innerHTML=FLOORS.map((f,i)=>`<div class="hall"><span class="hn">Hall ${i+1}</span><div>${esc(f[0])}<small>Guarded by ${esc(f[2])}</small></div><div class="wc"><div class="w" style="width:${f[1]/25*100}%"></div><small>${esc(f[3])}</small></div><span class="pc">${f[1]}%</span></div>`).join("");
$("ch").innerHTML=CAMPS.map(c=>`<div class="ban"><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p><p class="dt">${esc(c[2])}</p><p class="lt">Loot: ${esc(c[3])}</p></div>`).join("");
const slot=(id,label,href,blank)=>{const el=$(id);if(!href){el.textContent=blank;el.className="k";return}const a=document.createElement("a");a.href=href;a.textContent=label;el.append(a)};
if(CONFIG.contact.email)$("mail").textContent=CONFIG.contact.email;else slot("mail","","","add your email address");
slot("li","LinkedIn",CONFIG.contact.linkedin,"add your LinkedIn link");
if(CONFIG.contact.guestbook)slot("gb","Sign the guestbook",CONFIG.contact.guestbook,"");else $("gb").closest("li").remove();
$("seek").textContent=CONFIG.seeking||"";

/* ===== plain-text profile, used by the terminal (cat cv.txt) ===== */
const TOOLS="pfSense, Snort, Suricata, Zeek, Nessus, Nipper, CIS Benchmarks, Cisco Packet Tracer (OSPF, EIGRP), Active Directory, Group Policy, PowerShell, Ubuntu and Bash, Python, VMware ESXi and Workstation, TrueNAS, RAID, Zabbix, AWS load balancers and CloudFront, Terraform, Ansible, Puppet, WinRM, Docker, Kubernetes";
const SUMMARY=()=>({
  intro:"Joel Koh is an AI-enabled project manager (MBA, PMP, CSM) who has "+(M.every(m=>m.st==="cleared")?"completed all eleven modules of":"been training in infrastructure and security through")+" Red Alpha's Enterprise Specialist Training Programme, cohort 8, in Singapore. He "+(CCNA.passed?"holds the CCNA":"is preparing for the CCNA 200-301")+" and is working towards PMI's CPMAI"+CPM+".",
  seeking:CONFIG.seeking||"",
  cleared:M.filter(m=>m.st==="cleared").map(m=>m.c),current:M.filter(m=>m.st==="current").map(m=>m.c),locked:M.filter(m=>m.st==="locked").map(m=>m.c),
  skills:SK.filter(s=>skill(s[0]).lvl>=1).map(s=>s[0]),tools:TOOLS,creds:CREDS,
  career:CAMPS.slice().reverse().map(c=>`${c[1]} (${c[2]}): ${c[3]}`),
  edu:["MBA, Yonsei University (2016–2018)","Bachelor of Accountancy, Nanyang Technological University (2012–2015)","Specialist Diploma in Business Psychology, SMF Institute of Higher Learning (2012–2013)"]});
const toast=t=>{const el=$("toast");el.textContent=t;el.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>el.classList.remove("on"),3800)};

/* ===== keys: 1-7 jump, Escape closes, a hidden code ===== */
const KON=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];let kp=0;
document.addEventListener("keydown",e=>{
  if(!document.querySelector(".ov.on")&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||"")&&/^[1-8]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$(NAV[+e.key-1][0]).scrollIntoView({behavior:reduce?"auto":"smooth"});
  kp=e.key===KON[kp]?kp+1:(e.key===KON[0]?1:0);
  if(kp===KON.length){kp=0;FX.ach("konami");toast("A wizard appears and grants +1 to all rolls. The CCNA, sadly, must still be passed by hand.")}
});

/* ===== settings, achievements, adventure log, clock ===== */
FX.onAch(a=>{toast(`Achievement unlocked: ${a[1]}`);achCount()});
const achCount=()=>{$("achbtn").textContent=`Achievements ${FX.count()}/${FX.A.length}`};achCount();
$("snd").onclick=()=>{const v=!FX.sound();FX.setSound(v);$("snd").setAttribute("aria-pressed",String(v));$("snd").textContent=v?"Sound: on":"Sound: off";if(v){MUSIC.prep();FX.ach("bard");FX.sfx("ok")}};
$("mus").onclick=()=>{const v=!MUSIC.on();MUSIC.setOn(v);$("mus").setAttribute("aria-pressed",String(v));$("mus").textContent=v?"Music: on":"Music: off";if(v)FX.ach("bard")};
$("scan").onclick=()=>{const off=document.body.classList.toggle("noscan");$("scan").setAttribute("aria-pressed",String(!off));$("scan").textContent=off?"Scanlines: off":"Scanlines: on";if(!off){const c=$("crt");c.classList.remove("boot");void c.offsetWidth;c.classList.add("boot");setTimeout(()=>c.classList.remove("boot"),700)}};
const achov=$("achov");
$("achbtn").onclick=()=>{FX.sfx("open");const g=FX.got();const groups=[...new Set(FX.A.map(a=>a[3]))];$("achl").innerHTML=`<p class="achsum">${FX.count()} of ${FX.A.length} unlocked</p>`+groups.map(gr=>{const list=FX.A.filter(a=>a[3]===gr);return`<h3 class="achg px">${esc(gr)} <span>${list.filter(a=>g[a[0]]).length}/${list.length}</span></h3>`+list.map(a=>`<div class="achi${g[a[0]]?"":" off"}">${pxsvg(SPR.trophy,5)}<div><b class="px">${esc(a[1])}</b><br>${esc(a[2])}${g[a[0]]?"":" <span class=\"k\">(locked)</span>"}</div></div>`).join("")}).join("");achov.classList.add("on");$("achclose").focus()};
$("achclose").onclick=()=>{FX.sfx("close");achov.classList.remove("on");$("achbtn").focus()};
achov.addEventListener("click",e=>{if(e.target===achov)$("achclose").click()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&achov.classList.contains("on"))$("achclose").click()});
document.addEventListener("click",e=>{if(e.target.closest("button,a,.loc,[role=button]"))FX.sfx("click",{soft:true})});
if(FX.night())FX.ach("owl");
document.addEventListener("click",e=>{if(e.target.closest('a[href^="scrolls/"]'))FX.ach("reader")});
const footObs=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))FX.ach("scholar")});footObs.observe(document.querySelector("footer"));
let wasNight=FX.night();
const tick=()=>{const n=FX.night();$("clock").textContent=`Singapore time ${FX.sgTime()} · ${n?"night: the keeps have lit their lamps":"day"}`;if(n!==wasNight){wasNight=n;draw()}};tick();setInterval(tick,60000);
(async()=>{const el=$("advlog"),{user,repo}=CONFIG.github;
  if(!user||!repo){el.innerHTML='<li class="k">Appears once the site is on GitHub and CONFIG.github is set in data/quests.js.</li>';return}
  const KEY="ql-advlog",show=deeds=>{el.innerHTML=deeds.map(([d,m])=>`<li><span class="k">${esc(d)}</span> ${esc(m)}</li>`).join("")||'<li class="k">New deeds will be recorded here as quests are completed.</li>'};
  let cached=null;try{cached=JSON.parse(localStorage.getItem(KEY)||"null")}catch{}
  if(cached&&Date.now()-cached.t<36e5)return show(cached.d);   /* GitHub allows 60 requests an hour per visitor: reuse for an hour */
  try{const r=await fetch(`https://api.github.com/repos/${encodeURIComponent(user)}/${encodeURIComponent(repo)}/commits?per_page=30`);if(!r.ok)throw new Error(r.status);const js=await r.json();
    const generic=/^(Add files via upload|(Create|Update|Delete|Rename|Upload) \S+|Initial commit|Merge .*)$/i,deeds=js.map(c=>[String(c.commit.author.date).slice(0,10),String(c.commit.message).split("\n")[0]]).filter(([,m])=>!generic.test(m.trim())).slice(0,6);
    try{localStorage.setItem(KEY,JSON.stringify({t:Date.now(),d:deeds}))}catch{}
    show(deeds)}
  catch{if(cached)return show(cached.d);el.innerHTML='<li class="k">The ravens could not reach GitHub just now.</li>'}})();
/* ===== visitor counter (GoatCounter: no cookies, no personal data) ===== */
(async()=>{const code=(CONFIG.goatcounter||"").trim();if(!code)return;const base=`https://${encodeURIComponent(code)}.goatcounter.com`;
  if(CONFIG.site&&location.origin===new URL(CONFIG.site).origin){const sc=document.createElement("script");sc.async=true;sc.src="https://gc.zgo.at/count.js";sc.dataset.goatcounter=base+"/count";document.head.append(sc)}
  try{const r=await fetch(base+"/counter/TOTAL.json");if(!r.ok)return;const n=String((await r.json()).count||"").replace(/\D/g,"");if(!n)return;
    $("odo").textContent=n.padStart(6,"0");$("visits").hidden=false;window.QL_VISITS=+n}catch{}})();
/* ===== keyboard access to boxes that scroll (fit-to-screen layout) ===== */
const markScrollers=()=>{document.querySelectorAll("main *").forEach(el=>{const cs=getComputedStyle(el),sc=(/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+1)||(/(auto|scroll)/.test(cs.overflowX)&&el.scrollWidth>el.clientWidth+1);
  const own=el.dataset.sf!==undefined,ti=el.getAttribute("tabindex");if(sc&&!own&&(ti===null||ti==="-1")&&!el.matches("button,a,input,canvas")){el.dataset.sf=ti||"";el.tabIndex=0;if(!el.hasAttribute("aria-label")&&!el.getAttribute("role")){const h=el.querySelector("h3,h4,.lbl,.lab");el.setAttribute("role","region");el.setAttribute("aria-label",(h?h.textContent.trim():el.dataset.n||"Scrollable content").slice(0,60))}}
  else if(!sc&&own){if(el.dataset.sf)el.setAttribute("tabindex",el.dataset.sf);else el.removeAttribute("tabindex");delete el.dataset.sf;if(el.getAttribute("role")==="region"){el.removeAttribute("role");el.removeAttribute("aria-label")}}})};
let msT=0;const msLater=()=>{clearTimeout(msT);msT=setTimeout(markScrollers,300)};window.addEventListener("resize",msLater);window.addEventListener("load",msLater);new MutationObserver(msLater).observe($("main"),{childList:true,subtree:true});msLater();

/* ===== CCNA countdown and credentials ===== */
$("creds").textContent=CREDS;
$("ccnalede").textContent=CCNA.passed?"Joel has cleared all six halls and claimed the CCNA.":CCNA.days>0?`The final assault on the halls is set for ${CCNA.nice}: ${CCNA.days} day${CCNA.days===1?"":"s"} to go.`:CCNA.days===0?"Today is the day of the final assault. Wish him a natural 20.":"The final assault has happened. The result will be recorded here soon.";
$("ccnadrop").textContent=CCNA.passed?"Claimed! Joel is CCNA certified.":CCNA.days>0?`Falls from the sixth hall on ${CCNA.nice}. Not yet claimed.`:"Not yet claimed: the result is on its way.";

/* ===== spellbook: sideways scroller with buttons and arrow keys ===== */
{const sb=$("sb"),step=d=>{const c=sb.querySelector(".sp");const w=c?c.getBoundingClientRect().width+16:300;sb.scrollBy({left:d*w*Math.max(1,Math.floor(sb.clientWidth/w)),behavior:reduce?"auto":"smooth"})};
$("sbprev").onclick=()=>{FX.sfx("move");step(-1)};$("sbnext").onclick=()=>{FX.sfx("move");step(1)};
sb.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();step(1)}if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}});
$("sbf").addEventListener("click",()=>{sb.scrollLeft=0});
sb.addEventListener("scroll",()=>{if(sb.scrollWidth>sb.clientWidth+8&&sb.scrollLeft+sb.clientWidth>=sb.scrollWidth-4&&$("sbf").querySelector('[aria-pressed="true"]')?.dataset.s==="All")FX.ach("bookworm")},{passive:true});}
