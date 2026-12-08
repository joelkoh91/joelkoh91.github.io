/* Terminal mode: press ~ (or the Terminal button) for a retro shell */
"use strict";
{
const term=$("term"),out=$("tout"),inp=$("tin"),lbl=$("tprompt");const SHELL="joel@questlog:~$";const hist=[];let hi=0;
const SECTIONS=["map","sheet","spells","check","arena","halls","camp","tavern"];
const line=(t,cls)=>{const p=document.createElement("div");p.textContent=t;if(cls)p.className=cls;out.append(p);out.scrollTop=out.scrollHeight};
const lines=a=>a.forEach(x=>line(x));
const sg=()=>FX.sgTime();
const DAYS={1:"Network Devices (plus the Day 1 Extra on Anki flashcards and the Day 1 Lab, an intro to Packet Tracer)",2:"Interfaces and Cables",3:"OSI Model and TCP/IP Suite",4:"Intro to the CLI. Its lab is Basic Device Security",9:"Switch Interfaces",12:"The Life of a Packet",13:"Subnetting, Part 1",14:"Subnetting, Part 2",15:"Subnetting (VLSM), Part 3",16:"VLANs, Part 1",17:"VLANs, Part 2",18:"VLANs, Part 3",19:"DTP and VTP",20:"Spanning Tree Protocol, Part 1",22:"Rapid Spanning Tree Protocol",23:"EtherChannel",24:"Dynamic Routing",25:"RIP and EIGRP",26:"OSPF, Part 1",27:"OSPF, Part 2",28:"OSPF, Part 3",50:"DHCP Snooping",54:"Virtualization and Cloud",55:"Wireless Fundamentals",59:"Intro to Network Automation"};
const LAB=["Cisco lab (simulated in your browser)","",
"  PC1 .10 --Fa0/2--+",
"                   SW1 --Fa0/1----Gi0/0-- R1 --Gi0/1-------Gi0/0-- R2",
"  PC2 .11 --Fa0/3--+    192.168.1.0/24          10.0.0.0/30        172.16.0.0/16",
"","R2 is already configured: 10.0.0.2/30, OSPF area 0, router ID 2.2.2.2.","",
"Challenge 1 (ssh R1): give Gi0/0 192.168.1.1/24 and Gi0/1 10.0.0.1/30, bring them up,",
"  run OSPF in area 0 on both networks, then ping 172.16.1.1.",
"Challenge 2 (ssh SW1): create VLAN 10 named USERS and put Fa0/2 in it as an access port.",
"","Tip: IOS accepts abbreviations (sh ip int br), ? lists options, Tab completes.","Save with copy run start (or wr). lab reset wipes both devices."];
const CMDS={
  help:()=>lines(["Commands:","  whoami            who is this adventurer","  neofetch          the character at a glance","  ls [dir]          list quests, spells, skills or files","  cat <file>        read cv.txt, skills.txt, contact.txt","  quests            every module and its status","  quest <n>         show quest n on the map","  spells            spells learned so far","  cast <spell>      read a spell's description","  roll [dc]         roll a d20 with Joel's Wisdom","  open <section>    jump to "+SECTIONS.join(", "),"  achievements      badges you have unlocked","  ping joel         get in touch","  ssh R1 | ssh SW1  console into the Cisco lab (router or switch)","  lab               the lab topology and a challenge (lab reset to start over)","  visitors          how many travellers have visited","  date, uname -a, history, echo, clear, exit"]),
  whoami:()=>line("Joel Koh (许嘉晋). Cleric "+LV+" of the Bastion Domain. AI-enabled project manager retraining in infrastructure and security at Red Alpha ESTP #8, Singapore."),
  neofetch:()=>lines([
    "    _____      joel@questlog",
    "   |[=-=]|     -------------",
    "   |_____|     Class: Cleric "+LV+" (Bastion Domain)",
    "  [#]|+|\\*    Background: Guild Strategist",
    "  [#]|_|/|    HP: "+HP+"   AC: 20   Spell DC: "+(8+PB+MOD("WIS")),
    "     | |      Realms: "+M.filter(m=>m.st==="cleared").length+" of "+M.length+" cleared",
    "    _| |_     Level "+LV+" · proficiency "+sgn(PB),
    "               Credentials: "+CREDS]),
  ls:a=>{const w=(a[0]||"").replace(/\/$/,"");
    if(!w)return line("quests/  spells/  skills/  cv.txt  skills.txt  contact.txt");
    if(w==="quests")return lines(M.map((m,i)=>`${String(i+1).padStart(2)}  ${m.c}`));
    if(w==="spells")return CMDS.spells();
    if(w==="skills")return lines(SK.map(s=>`${sgn(skill(s[0]).bonus).padStart(3)}  ${s[0]}`));
    line(`ls: cannot access '${w}': No such file or directory`)},
  cat:a=>{const f=a[0]||"",S=SUMMARY();
    if(f==="cv.txt")return lines([S.intro,...(S.seeking?[S.seeking]:[]),"","Completed: "+S.cleared.join(", "),...(S.current.length?["In progress: "+S.current.join(", ")]:[]),...(S.locked.length?["Coming up: "+S.locked.join(", ")]:[]),"Credentials: "+S.creds,"","Career:",...S.career.map(c=>"  - "+c),"","Education:",...S.edu.map(c=>"  - "+c)]);
    if(f==="skills.txt")return lines(["Trained: "+S.skills.join(", "),"","Tools: "+S.tools]);
    if(f==="contact.txt")return CMDS.ping(["joel"]);
    line(`cat: ${f||"(nothing)"}: No such file. Try ls.`)},
  quests:()=>lines(M.map((m,i)=>`${String(i+1).padStart(2)}  ${({cleared:"[cleared] ",current:"[current] ",locked:"[  fog  ] "})[m.st]}${m.c}`)),
  quest:a=>{const n=parseInt(a[0],10);if(!(n>=1&&n<=M.length))return line(`quest: pick a number from 1 to ${M.length}`);close();select(n-1);$("map").scrollIntoView()},
  spells:()=>lines(SP.filter(s=>spState(s[9])!=="locked").map(s=>`  ${s[0]}  (${s[8]})`)),
  cast:a=>{const q=a.join(" ").toLowerCase();if(!q)return line("cast: name a spell, e.g. cast glyph");const s=SP.find(x=>x[0].toLowerCase().includes(q));
    if(!s)return line(`cast: no spell matches "${q}".`);if(spState(s[9])==="locked")return line(`${s[0]} is not learned yet. It waits in ${M[s[9]].z}.`);lines([s[0]+" — "+s[7],"Arcane focus: "+s[8]])},
  roll:a=>{const dc=parseInt(a[0],10)||15,r=1+Math.floor(Math.random()*20),t=r+MOD("WIS");line(`d20 (${r}) + WIS ${sgn(MOD("WIS"))} = ${t} vs DC ${dc}: ${r===20?"natural 20, critical success!":r===1?"natural 1, critical failure.":t>=dc?"success.":"failure."}`);if(r===20)FX.ach("nat20");if(r===1)FX.ach("nat1")},
  open:a=>{const s=(a[0]||"").toLowerCase();if(!SECTIONS.includes(s))return line("open: try one of "+SECTIONS.join(", "));close();$(s).scrollIntoView()},
  achievements:()=>{const g=FX.got();lines(FX.A.map(x=>`${g[x[0]]?"[x]":"[ ]"} ${x[1]}: ${x[2]}`))},
  ping:a=>{if((a[0]||"")!=="joel")return line("ping: unknown host. Try: ping joel");const c=CONFIG.contact;
    lines(["PING joel (raven) 56 bytes of courage","64 bytes from joel: icmp_seq=1 ttl=64 time=0.42 ms","--- joel ping statistics: 1 sent, 1 received, 0% loss ---","Email: "+(c.email||"(not set yet)"),"LinkedIn: "+(c.linkedin||"(not set yet)")])},
  sudo:()=>{FX.ach("sudo");line("joel is not in the sudoers file. This incident will be reported to the guild master.","err")},
  date:()=>line("Singapore time "+sg()+" ("+(FX.night()?"night":"day")+")"),
  uname:()=>line("QuestOS 7.0.0-bastion #1 SMP cleric x86_64 GNU/Linux"),
  history:()=>lines(hist.map((h,i)=>`${String(i+1).padStart(3)}  ${h}`)),
  echo:a=>line(a.join(" ")),
  clear:()=>{out.textContent=""},
  visitors:()=>line(window.QL_VISITS?`Travellers who have passed through the gate: ${window.QL_VISITS.toLocaleString("en-GB")}`:"visitors: the guild's tally keeper is not on duty here."),
  ssh:a=>{const h=(a[a.length-1]||"").replace(/^.*@/,"").toUpperCase();if(!IOS.hosts.includes(h))return line("ssh: try ssh R1 or ssh SW1 (type lab for the map)");FX.sfx("open");lines(IOS.connect(h));sync()},
  telnet:a=>CMDS.ssh(a),console:a=>CMDS.ssh(a),connect:a=>CMDS.ssh(a),
  lab:a=>{if((a[0]||"").toLowerCase()==="reset"){IOS.reset();return line("Lab reset: R1 and SW1 are back to factory defaults.")}lines(LAB)},
  jeremy:()=>{lines([...IOS.jeremy,"Try: day <n>, anki, megalab, boson"]);FX.ach("jitl")},
  anki:()=>{lines(IOS.flash());FX.ach("jitl")},
  day:a=>{const n=parseInt(a[0],10);FX.ach("jitl");if(DAYS[n])return line(`Day ${n}: ${DAYS[n]}. Lecture, quiz, flashcards, lab. Repeat tomorrow.`);
    line(n>=1&&n<=70?`Day ${n}: not in my notes, but the answer is probably "it depends", then subnetting.`:"day: pick a number, e.g. day 13 (the subnetting one)")},
  megalab:()=>{lines(["The CCNA Mega Lab: OSPF, VLANs, STP, DHCP, security, wireless and more, all in one Packet Tracer topology.","This little lab is the warm-up. ssh R1 to begin."]);FX.ach("jitl")},
  boson:()=>{lines(["Each video in the course ends with a Boson ExSim practice question.","Joel's exam is on 19 Dec 2026: practice exams first, then sleep."]);FX.ach("jitl")},
  exit:()=>close()
};
function sync(){const on=IOS.active();lbl.textContent=on?IOS.prompt():SHELL;inp.type=IOS.masked()?"password":"text";term.classList.toggle("ios",on)}
function run(raw){
  if(IOS.active()){
    const masked=IOS.masked(),pr=IOS.prompt();
    if(!masked&&/\?$/.test(raw)){const body=raw.slice(0,-1);line(pr+raw,"cmd");lines(IOS.help(body));sync();return body}
    line(masked?pr:pr+raw,"cmd");if(!masked&&raw.trim()){hist.push(raw.trim());hi=hist.length}
    const res=IOS.run(raw);res.forEach(x=>line(x));FX.sfx(res.some(x=>/^% /.test(x))?"err":res.some(x=>/^(!!!!!|\.!!!!)$/.test(x))?"ok":"type");if(!IOS.active()){line("");FX.sfx("close")}sync();return ""}
  const t=raw.trim();if(!t)return "";hist.push(t);hi=hist.length;line(SHELL+" "+t,"cmd");
  const [c,...a]=t.split(/\s+/);const f=CMDS[c.toLowerCase()];
  FX.sfx(f?"type":"err");if(f)f(a);else if(/^(en|enable|conf|configure|sh|show|int|interface|router)$/i.test(c))line(`${c}: that is an IOS command. Type ssh R1 first.`,"err");else line(`${c}: command not found. Type help.`,"err");
  return ""}
function open(){if(!term.classList.contains("on"))FX.sfx("open");term.classList.add("on");FX.ach("hacker");if(!out.childElementCount)lines(["QuestOS 7.0 (tty1)","Welcome, traveller. Type help to see what you can do.","New: a Cisco router and switch lab. Type lab, then ssh R1.",""]);setTimeout(()=>inp.focus(),0)}
function close(){if(term.classList.contains("on"))FX.sfx("close");term.classList.remove("on");if(location.hash==="#terminal")history.replaceState(null,"",location.pathname+location.search)}
$("tform").addEventListener("submit",e=>{e.preventDefault();inp.value=run(inp.value)});
inp.addEventListener("keydown",e=>{
  if(e.key==="ArrowUp"){e.preventDefault();if(hi>0){hi--;inp.value=hist[hi]}}
  else if(e.key==="ArrowDown"){e.preventDefault();if(hi<hist.length-1){hi++;inp.value=hist[hi]}else{hi=hist.length;inp.value=""}}
  else if(e.key==="Tab"&&IOS.active()){e.preventDefault();if(IOS.masked())return;const c=IOS.complete(inp.value);if(c)inp.value=c}
  else if(e.key==="z"&&e.ctrlKey&&IOS.active()){e.preventDefault();inp.value=run("^Z")}
  else if(e.key==="Tab"){e.preventDefault();const m=Object.keys(CMDS).filter(k=>k.startsWith(inp.value.trim()));if(m.length===1)inp.value=m[0]+" ";else if(m.length)line(m.join("  "))}
  else if(e.key==="Escape")close()});
$("termbtn").onclick=open;$("tclose").onclick=close;
term.addEventListener("click",e=>{if(e.target===term)close()});
document.addEventListener("keydown",e=>{if((e.key==="~"||e.key==="`")&&!/INPUT|TEXTAREA/.test(e.target.tagName||"")){e.preventDefault();term.classList.contains("on")?close():open()}});
const route=()=>{if(location.hash==="#terminal")open()};route();window.addEventListener("hashchange",route);
}
