/* Cisco IOS simulator for the terminal (a teaching toy, not real IOS).
   Lab topology:
     PC1 192.168.1.10 -- SW1 Fa0/2      SW1 Fa0/1 -- R1 Gi0/0      R1 Gi0/1 -- R2 10.0.0.2/30
     PC2 192.168.1.11 -- SW1 Fa0/3      R2 runs OSPF area 0 and owns 172.16.0.0/16 */
"use strict";
const IOS=(()=>{
const ip2n=s=>{const p=String(s).split(".");if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return((+p[0]<<24)|(+p[1]<<16)|(+p[2]<<8)|+p[3])>>>0};
const n2ip=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join(".");
const mlen=m=>{let c=0,z=false;for(let i=31;i>=0;i--){if((m>>>i)&1){if(z)return -1;c++}else z=true}return c};
const net=(a,m)=>(a&m)>>>0;
const pad=(s,n)=>String(s).padEnd(n);
const short=n=>n.replace("GigabitEthernet","Gi").replace("FastEthernet","Fa").replace("Serial","Se").replace("Loopback","Lo");
const IFTYPES=[["gigabitethernet","GigabitEthernet"],["fastethernet","FastEthernet"],["serial","Serial"],["loopback","Loopback"],["vlan","Vlan"]];
const PC={"192.168.1.10":"FastEthernet0/2","192.168.1.11":"FastEthernet0/3"};
const R2IP=ip2n("10.0.0.2"),R2NET=ip2n("172.16.0.0"),R2MASK=ip2n("255.255.0.0");
const T0=Date.now();

/* ---------- devices ---------- */
const rif=(name,extra)=>({name,ip:null,mask:null,shut:!name.startsWith("Loopback"),desc:"",...extra});
const sif=name=>({name,shut:false,mode:"access",vlan:1,desc:""});
function factory(id){
  if(id==="R1")return{id,kind:"router",host:"R1",secret:"",motd:"",lookup:true,pwenc:false,
    ifs:["GigabitEthernet0/0","GigabitEthernet0/1","GigabitEthernet0/2","Serial0/0/0"].map(n=>rif(n)),ospf:null,routes:[],
    lines:{con:{pw:"",login:false},vty:{pw:"",login:false,transport:""}}};
  const ifs=[];for(let i=1;i<=8;i++)ifs.push(sif("FastEthernet0/"+i));ifs.push(sif("GigabitEthernet0/1"),sif("GigabitEthernet0/2"));
  ifs.push({name:"Vlan1",ip:null,mask:null,shut:true,desc:"",svi:true});
  return{id,kind:"switch",host:"SW1",secret:"",motd:"",lookup:true,pwenc:false,ifs,vlans:{1:"default"},gw:null,
    lines:{con:{pw:"",login:false},vty:{pw:"",login:false,transport:""}}};
}
const D={R1:factory("R1"),SW1:factory("SW1")};
const saved={R1:null,SW1:null};
const arp={R1:new Set(),SW1:new Set()};
const snap=d=>JSON.stringify(d);
const ifc=(d,n)=>d.ifs.find(i=>i.name===n);

/* ---------- link and reachability model ---------- */
function linkUp(d,i){
  if(i.shut)return false;
  if(d.kind==="router"){
    if(i.name.startsWith("Loopback"))return true;
    if(i.name==="GigabitEthernet0/0")return !ifc(D.SW1,"FastEthernet0/1").shut;
    if(i.name==="GigabitEthernet0/1")return true;
    return false;}
  if(i.svi){const v=+i.name.slice(4);return !!D.SW1.vlans[v]&&D.SW1.ifs.some(p=>!p.svi&&portUp(p)&&(p.mode==="trunk"||p.vlan===v))}
  return portUp(i);
}
function portUp(p){
  if(p.shut)return false;
  if(p.name==="FastEthernet0/1")return !ifc(D.R1,"GigabitEthernet0/0").shut;
  return p.name==="FastEthernet0/2"||p.name==="FastEthernet0/3";
}
const portVlan=p=>p.mode==="trunk"?1:p.vlan;
function ospfFull(){
  const o=D.R1.ospf,g=ifc(D.R1,"GigabitEthernet0/1");
  if(!o||!linkUp(D.R1,g)||g.ip==null||g.mask!==ip2n("255.255.255.252")||net(g.ip,g.mask)!==ip2n("10.0.0.0")||g.ip===R2IP)return false;
  return o.nets.some(s=>s.area==="0"&&net(g.ip,~s.wild>>>0)===net(s.net,~s.wild>>>0));
}
const lanAdvertised=()=>{const o=D.R1.ospf,g=ifc(D.R1,"GigabitEthernet0/0");return ospfFull()&&g.ip!=null&&o.nets.some(s=>s.area==="0"&&net(g.ip,~s.wild>>>0)===net(s.net,~s.wild>>>0))};
function r1Route(t){
  if(ospfFull()&&net(t,R2MASK)===R2NET)return{via:"ospf",nh:R2IP};
  const g=ifc(D.R1,"GigabitEthernet0/1");
  for(const r of D.R1.routes.slice().sort((a,b)=>mlen(b.mask)-mlen(a.mask))){
    if(net(t,r.mask)===r.net&&r.nh===R2IP&&linkUp(D.R1,g)&&g.ip!=null&&net(R2IP,g.mask)===net(g.ip,g.mask))return{via:"static",nh:R2IP,dflt:r.mask===0};}
  return null;
}
/* where can R1 reach t from? returns "ok", "unreach" (R2 answers U) or null */
function r1Reach(t){
  for(const i of D.R1.ifs)if(i.ip===t&&linkUp(D.R1,i))return{res:"ok",hop:t,self:true};
  const g0=ifc(D.R1,"GigabitEthernet0/0"),g1=ifc(D.R1,"GigabitEthernet0/1");
  if(g0.ip!=null&&linkUp(D.R1,g0)&&net(t,g0.mask)===net(g0.ip,g0.mask)){
    const vlan=portVlan(ifc(D.SW1,"FastEthernet0/1"));
    if(PC[n2ip(t)]){const p=ifc(D.SW1,PC[n2ip(t)]);return portUp(p)&&portVlan(p)===vlan?{res:"ok",hop:t}:null}
    const s=D.SW1.ifs.find(i=>i.svi&&i.ip===t);if(s&&linkUp(D.SW1,s)&&+s.name.slice(4)===vlan&&net(s.ip,s.mask)===net(g0.ip,g0.mask))return{res:"ok",hop:t};
    return null;}
  if(g1.ip!=null&&linkUp(D.R1,g1)&&net(t,g1.mask)===net(g1.ip,g1.mask))return t===R2IP?{res:"ok",hop:t}:null;
  const r=r1Route(t);if(!r)return null;
  return net(t,R2MASK)===R2NET?{res:"ok",hop:R2IP,via:r.via}:{res:"unreach",hop:R2IP};
}
function swReach(t){
  const s=D.SW1.ifs.find(i=>i.svi&&i.ip!=null&&linkUp(D.SW1,i));if(!s)return null;
  if(s.ip===t)return{res:"ok",hop:t,self:true};
  const v=+s.name.slice(4),same=net(t,s.mask)===net(s.ip,s.mask);
  if(same){
    if(PC[n2ip(t)]){const p=ifc(D.SW1,PC[n2ip(t)]);return portUp(p)&&portVlan(p)===v?{res:"ok",hop:t}:null}
    const g0=ifc(D.R1,"GigabitEthernet0/0"),f1=ifc(D.SW1,"FastEthernet0/1");
    return g0.ip===t&&linkUp(D.R1,g0)&&portVlan(f1)===v?{res:"ok",hop:t}:null;}
  const g0=ifc(D.R1,"GigabitEthernet0/0");
  if(D.SW1.gw==null||D.SW1.gw!==g0.ip||!linkUp(D.R1,g0)||portVlan(ifc(D.SW1,"FastEthernet0/1"))!==v)return null;
  const r=r1Reach(t);if(!r)return null;
  if(r.res==="ok"&&r.hop===R2IP&&!lanAdvertised())return null; /* R2 has no route back to the LAN */
  return{res:r.res,hop:D.SW1.gw};
}

/* ---------- command matcher: abbreviations, ambiguity, incomplete, ? help ---------- */
const PH={"<ip>":"A.B.C.D","<mask>":"A.B.C.D","<n>":"<number>","<word>":"WORD","<if...>":"INTERFACE","<text...>":"LINE"};
function okArg(w,t){if(w==="<ip>"||w==="<mask>")return ip2n(t)!==null;if(w==="<n>")return /^\d+$/.test(t);return true}
function tokenize(raw){const out=[],re=/\S+/g;let m;while((m=re.exec(raw)))out.push({t:m[0],at:m.index});return out}
function step(c,tok,i){
  const lo=tok.t.toLowerCase(),next=[];
  for(const x of c){
    if(x.rest>=0){next.push(x);continue}
    const w=x.w[i];if(!w)continue;
    if(w.endsWith("...>")){next.push({...x,rest:i});continue}
    if(w[0]==="<"){if(okArg(w,tok.t))next.push(x);continue}
    if(w.startsWith(lo))next.push(x)}
  const kw=next.filter(x=>x.rest<0&&x.w[i][0]!=="<");
  if(kw.some(x=>x.w[i]===lo))return{c:next.filter(x=>!(x.rest<0&&x.w[i][0]!=="<")||x.w[i]===lo)};
  const set=new Set(kw.map(x=>x.w[i]));
  return{c:next,amb:set.size>1&&kw.length===next.length};
}
function match(pats,toks){
  let c=pats.map(p=>({w:p[0].split(" "),h:p[1],rest:-1}));
  for(let i=0;i<toks.length;i++){
    const r=step(c,toks[i],i);
    if(!r.c.length)return{err:"invalid",at:i};
    if(r.amb)return{err:"ambiguous",at:i};
    c=r.c}
  const done=c.filter(x=>x.rest>=0||x.w.length===toks.length);
  if(!done.length)return{err:"incomplete"};
  const x=done.sort((a,b)=>(a.rest>=0)-(b.rest>=0))[0],args=[];
  x.w.forEach((w,k)=>{if(w[0]==="<"&&k<toks.length)args.push(w.endsWith("...>")?toks.slice(k).map(z=>z.t).join(" "):toks[k].t)});
  return{h:x.h,args};
}
function nextWords(pats,toks,partial){
  let c=pats.map(p=>({w:p[0].split(" "),rest:-1}));
  for(let i=0;i<toks.length;i++){c=step(c,toks[i],i).c;if(!c.length)return{words:[],cr:false}}
  const k=toks.length,set=new Set();let cr=false;
  c.forEach(x=>{if(x.rest>=0){set.add(x.w[x.rest]);return}const w=x.w[k];if(!w){cr=true;return}
    if(partial!=null&&(w[0]==="<"||!w.startsWith(partial.toLowerCase())))return;set.add(w)});
  return{words:[...set],cr};
}

/* ---------- session ---------- */
let S=null;/* {d, mode, iface, vlan, ask, pwTries} */
const PROMPT={user:">",priv:"#",config:"(config)#",if:"(config-if)#",router:"(config-router)#",line:"(config-line)#",vlan:"(config-vlan)#"};
const prompt=()=>S?S.d.host+PROMPT[S.mode]:"";
const say=[];const o=t=>say.push(t);
const oo=a=>a.forEach(o);
const changed=()=>{const was=S._ospf,now=ospfFull();if(was&&!now)o(`%OSPF-5-ADJCHG: Process ${D.R1.ospf?D.R1.ospf.pid:1}, Nbr 2.2.2.2 on GigabitEthernet0/1 from FULL to DOWN, Neighbor Down: Interface down or detached`);
  if(!was&&now&&S.d.id==="R1")o(`%OSPF-5-ADJCHG: Process ${D.R1.ospf.pid}, Nbr 2.2.2.2 on GigabitEthernet0/1 from LOADING to FULL, Loading Done`);S._ospf=now;checkLabs()};
function checkLabs(){const sw=D.SW1,f2=ifc(sw,"FastEthernet0/2");if(sw.vlans[10]&&/^users$/i.test(sw.vlans[10])&&f2.mode==="access"&&f2.vlan===10)FX.ach("vlan")}
const egg=()=>FX.ach("jitl");

/* ---------- show commands ---------- */
function ipIntBrief(d){
  o("Interface              IP-Address      OK? Method Status                Protocol");
  d.ifs.forEach(i=>{const up=linkUp(d,i),st=i.shut?"administratively down":up?"up":"down";
    o(pad(i.name,23)+pad(i.ip!=null?n2ip(i.ip):"unassigned",16)+"YES "+pad(i.ip!=null?"manual":"unset",7)+pad(st,22)+(up?"up":"down"))});
}
function runCfg(d,startup){
  const L=["!","version 15.2","no service timestamps log datetime msec",(d.pwenc?"":"no ")+"service password-encryption","!","hostname "+d.host,"!"];
  if(d.secret)L.push("enable secret 5 $1$mERr$"+btoa(d.secret).replace(/=/g,"").slice(0,22),"!");
  if(!d.lookup)L.push("no ip domain-lookup","!");
  d.ifs.forEach(i=>{L.push("interface "+i.name);if(i.desc)L.push(" description "+i.desc);
    if(d.kind==="switch"&&!i.svi){if(i.mode==="trunk")L.push(" switchport mode trunk");else{if(i.vlan!==1)L.push(" switchport access vlan "+i.vlan);}}
    if(d.kind==="router"||i.svi)L.push(i.ip!=null?` ip address ${n2ip(i.ip)} ${n2ip(i.mask)}`:" no ip address");
    if(i.shut)L.push(" shutdown");L.push("!")});
  if(d.kind==="router"&&d.ospf){L.push("router ospf "+d.ospf.pid);if(d.ospf.rid)L.push(" router-id "+d.ospf.rid);d.ospf.nets.forEach(s=>L.push(` network ${n2ip(s.net)} ${n2ip(s.wild)} area ${s.area}`));L.push("!")}
  if(d.kind==="router")d.routes.forEach(r=>L.push(`ip route ${n2ip(r.net)} ${n2ip(r.mask)} ${n2ip(r.nh)}`));
  if(d.kind==="switch"&&d.gw!=null)L.push("ip default-gateway "+n2ip(d.gw));
  L.push("!");if(d.motd)L.push("banner motd ^C"+d.motd+"^C","!");
  const pw=p=>d.pwenc?" password 7 0822455D0A16"+p.length:" password "+p;
  L.push("line con 0");if(d.lines.con.pw)L.push(pw(d.lines.con.pw));if(d.lines.con.login)L.push(" login");
  L.push("line vty 0 4");if(d.lines.vty.pw)L.push(pw(d.lines.vty.pw));if(d.lines.vty.login)L.push(" login");if(d.lines.vty.transport)L.push(" transport input "+d.lines.vty.transport);
  L.push("!","end");
  const body=L.join("\n");
  if(startup)return["Using "+body.length+" bytes",...L];
  return["Building configuration...","","Current configuration : "+body.length+" bytes",...L];
}
function showRoute(d){
  if(d.kind==="switch"){o(d.gw!=null?"Default gateway is "+n2ip(d.gw):"Default gateway is not set");o("");o("Host               Gateway           Last Use    Total Uses  Interface");o("ICMP redirect cache is empty");return}
  oo(["Codes: L - local, C - connected, S - static, O - OSPF, * - candidate default",""]);
  const dflt=d.routes.find(r=>r.mask===0&&r1Route(ip2n("8.8.8.8")));
  o(dflt?`Gateway of last resort is ${n2ip(dflt.nh)} to network 0.0.0.0`:"Gateway of last resort is not set");o("");
  const rows=[];
  d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)){rows.push([net(i.ip,i.mask),`C        ${n2ip(net(i.ip,i.mask))}/${mlen(i.mask)} is directly connected, ${i.name}`]);rows.push([i.ip,`L        ${n2ip(i.ip)}/32 is directly connected, ${i.name}`])}});
  if(ospfFull())rows.push([R2NET,`O        172.16.0.0/16 [110/2] via 10.0.0.2, 00:0${1+Math.floor((Date.now()-T0)/60000)%9}:12, GigabitEthernet0/1`]);
  d.routes.forEach(r=>{if(r1Route(r.mask===0?ip2n("8.8.8.8"):r.net))rows.push([r.net,`S${r.mask===0?"*":" "}       ${n2ip(r.net)}/${mlen(r.mask)} [1/0] via ${n2ip(r.nh)}`])});
  rows.sort((a,b)=>a[0]-b[0]).forEach(r=>o(r[1]));
}
function showVlan(d){
  o("VLAN Name                             Status    Ports");o("---- -------------------------------- --------- -------------------------------");
  Object.keys(d.vlans).map(Number).sort((a,b)=>a-b).forEach(v=>{const ports=d.ifs.filter(p=>!p.svi&&p.mode==="access"&&p.vlan===v).map(p=>short(p.name));
    const chunks=[];for(let k=0;k<ports.length;k+=4)chunks.push(ports.slice(k,k+4).join(", "));
    o(pad(v,5)+pad(d.vlans[v],33)+pad("active",10)+(chunks[0]||""));chunks.slice(1).forEach(c=>o(" ".repeat(48)+c))});
  [["1002","fddi-default"],["1003","token-ring-default"],["1004","fddinet-default"],["1005","trnet-default"]].forEach(([v,n])=>o(pad(v,5)+pad(n,33)+"act/unsup"));
}
function showStatus(d){
  o("Port      Name               Status       Vlan       Duplex  Speed Type");
  d.ifs.filter(p=>!p.svi).forEach(p=>{const st=p.shut?"disabled":portUp(p)?"connected":"notconnect",u=st==="connected";
    o(pad(short(p.name),10)+pad(p.desc.slice(0,18),19)+pad(st,13)+pad(p.mode==="trunk"?"trunk":p.vlan,11)+pad(u?"a-full":"auto",8)+pad(u?"a-100":"auto",6)+(p.name.startsWith("Fast")?"10/100BaseTX":"10/100/1000BaseTX"))});
}
function showTrunk(d){const t=d.ifs.filter(p=>!p.svi&&p.mode==="trunk");if(!t.length)return;
  o("Port        Mode             Encapsulation  Status        Native vlan");t.forEach(p=>o(pad(short(p.name),12)+pad("on",17)+pad("802.1q",15)+pad(portUp(p)?"trunking":"not-trunking",14)+"1"));
  o("");o("Port        Vlans allowed on trunk");t.forEach(p=>o(pad(short(p.name),12)+"1-4094"))}
function showMac(d){oo(["          Mac Address Table","-------------------------------------------","","Vlan    Mac Address       Type        Ports","----    -----------       --------    -----"]);
  [["FastEthernet0/1","0060.5c1a.2b01"],["FastEthernet0/2","00d0.97aa.1010"],["FastEthernet0/3","00d0.97aa.1111"]].forEach(([n,mac])=>{const p=ifc(d,n);if(portUp(p))o(pad("   "+portVlan(p),8)+pad(mac,18)+pad("DYNAMIC",12)+short(n))});}
function showCdp(d){oo(["Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge","                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone","","Device ID        Local Intrfce   Holdtme    Capability   Platform    Port ID"]);
  if(d.kind==="router"){const g0=ifc(d,"GigabitEthernet0/0");if(linkUp(d,g0))o(pad(D.SW1.host,17)+pad("Gig 0/0",16)+pad("137",11)+pad("S",13)+pad("2960",12)+"Fas 0/1");
    if(linkUp(d,ifc(d,"GigabitEthernet0/1")))o(pad("R2",17)+pad("Gig 0/1",16)+pad("151",11)+pad("R",13)+pad("ISR4331",12)+"Gig 0/0")}
  else{const f1=ifc(d,"FastEthernet0/1");if(portUp(f1))o(pad(D.R1.host,17)+pad("Fas 0/1",16)+pad("163",11)+pad("R",13)+pad("C2900",12)+"Gig 0/0")}}
function showOspfNbr(d){if(d.kind!=="router")return o("% OSPF is not running on this switch.");if(!ospfFull())return;
  o("Neighbor ID     Pri   State           Dead Time   Address         Interface");o("2.2.2.2           1   FULL/DR         00:00:3"+(5+Math.floor(Math.random()*5))+"    10.0.0.2        GigabitEthernet0/1")}
function showVersion(d){const up=Math.max(1,Math.round((Date.now()-T0)/60000));
  oo([`Cisco IOS Software (simulated in Joel's Quest Log), Version 15.2, RELEASE SOFTWARE`,"This is a teaching simulator running in your browser, not a real Cisco device.","",
    `${d.host} uptime is ${up} minute${up>1?"s":""}`,`System image file is "flash:quest-${d.kind==="router"?"universalk9":"lanbasek9"}.bin"`,"",
    d.kind==="router"?"cisco ISR (simulated) with 524288K bytes of memory.":"cisco WS-C2960 (simulated) with 65536K bytes of memory.",
    d.kind==="router"?"3 Gigabit Ethernet interfaces\n1 Serial interface":"8 FastEthernet interfaces\n2 Gigabit Ethernet interfaces","Configuration register is 0x2102"].join("\n").split("\n"))}
const JEREMY=["Jeremy's IT Lab: a free CCNA 200-301 course on YouTube, running since 2019.","Every day: a lecture video, a quiz, Anki flashcards and a Packet Tracer lab.","This little router lab is a tribute. Course site: jeremysitlab.com"];
const flash=()=>[`Anki: ${12+Math.floor(Math.random()*40)} flashcards due today.`,"Spaced repetition: review a little every day, thank yourself on exam day."];

/* ---------- ping and traceroute ---------- */
function ping(t,d){
  const tn=ip2n(t);if(tn==null)return o("% Unrecognized host or address, or protocol not running.");
  const r=d.kind==="router"?r1Reach(tn):swReach(tn);
  oo(["Type escape sequence to abort.",`Sending 5, 100-byte ICMP Echos to ${t}, timeout is 2 seconds:`]);
  if(!r){o(".....");return o("Success rate is 0 percent (0/5)")}
  if(r.res==="unreach"){o("U.U.U");return o("Success rate is 0 percent (0/5)")}
  const first=!r.self&&!arp[d.id].has(r.hop);arp[d.id].add(r.hop);
  o(first?".!!!!":"!!!!!");o(`Success rate is ${first?80:100} percent (${first?4:5}/5), round-trip min/avg/max = 1/1/${first?4:2} ms`);
  if(d.id==="R1"&&net(tn,R2MASK)===R2NET&&r.via==="ospf")FX.ach("ospf");
}
function trace(t,d){
  const tn=ip2n(t);if(tn==null)return o("% Unrecognized host or address, or protocol not running.");
  oo(["Type escape sequence to abort.",`Tracing the route to ${t}`,"VRF info: (vrf in name/id, vrf out name/id)"]);
  const r=d.kind==="router"?r1Reach(tn):swReach(tn);
  if(!r||r.res!=="ok"){for(let k=1;k<=3;k++)o(`  ${k}  *    *    * `);return}
  if(r.self||r.hop===tn)return o(`  1 ${t} 0 msec 0 msec 1 msec`);
  const hops=d.kind==="switch"?[D.SW1.gw]:[];hops.push(R2IP);
  hops.forEach((h,k)=>o(`  ${k+1} ${n2ip(h)} 1 msec 0 msec 1 msec`));o(`  ${hops.length+1} ${t} 1 msec 1 msec 0 msec`);
}

/* ---------- interfaces ---------- */
function resolveIf(d,txt,create){
  const m=/^([a-z]+)\s*([\d/]+)$/i.exec(txt.replace(/\s+/g,""));if(!m)return null;
  const t=IFTYPES.find(([full])=>full.startsWith(m[1].toLowerCase()));if(!t)return null;
  const name=t[1]+m[2];let i=ifc(d,name);
  if(!i&&create&&t[1]==="Loopback"&&d.kind==="router"&&/^\d+$/.test(m[2])){i=rif(name);d.ifs.push(i);o(`%LINK-5-CHANGED: Interface ${name}, changed state to up`);o(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to up`)}
  if(!i&&create&&t[1]==="Vlan"&&d.kind==="switch"&&/^\d+$/.test(m[2])){i={name,ip:null,mask:null,shut:true,desc:"",svi:true};d.ifs.push(i)}
  return i||null;
}
function setShut(d,i,shut){
  const before=linkUp(d,i);i.shut=shut;const after=linkUp(d,i);
  if(shut){o(`%LINK-5-CHANGED: Interface ${i.name}, changed state to administratively down`);if(before)o(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${i.name}, changed state to down`)}
  else{o(`%LINK-${after?5:3}-${after?"CHANGED":"UPDOWN"}: Interface ${i.name}, changed state to ${after?"up":"down"}`);if(after)o(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${i.name}, changed state to up`)}
  changed();
}

/* ---------- command tables ---------- */
const SHOW_USER=[["show version",d=>showVersion(d)],["show ip interface brief",d=>ipIntBrief(d)],["show ip route",d=>showRoute(d)],["show clock",()=>o("*"+new Date().toUTCString().replace("GMT","UTC"))],
  ["show cdp neighbors",d=>showCdp(d)],["show history",()=>oo(S.hist.slice(-10).map(h=>"  "+h))],["show jeremy",()=>{oo(JEREMY);egg()}],["show flashcards",()=>{oo(flash());egg()}]];
const SHOW_PRIV=[["show running-config",d=>oo(runCfg(d))],["show startup-config",d=>saved[d.id]?oo(runCfg(JSON.parse(saved[d.id]),true)):o("startup-config is not present")],
  ["show ip ospf neighbor",d=>showOspfNbr(d)]];
const SHOW_SW=[["show vlan brief",d=>showVlan(d)],["show interfaces status",d=>showStatus(d)],["show interfaces trunk",d=>showTrunk(d)],["show mac address-table",d=>showMac(d)]];
const EXEC=[["ping <ip>",(d,a)=>ping(a[0],d)],["traceroute <ip>",(d,a)=>trace(a[0],d)],["exit",()=>bye()],["logout",()=>bye()]];
const TABLE={
  user:d=>[["enable",()=>{if(S.d.secret){S.ask={type:"pw"};S.pwTries=0;o("Password:")}else S.mode="priv"}],...EXEC,...SHOW_USER,...(d.kind==="switch"?SHOW_SW:[])],
  priv:d=>[["disable",()=>{S.mode="user"}],["configure terminal",()=>{o("Enter configuration commands, one per line.  End with CNTL/Z.");S.mode="config"}],
    ["copy running-config startup-config",()=>{S.ask={type:"copy"};o("Destination filename [startup-config]? ")}],["write memory",()=>save()],["write",()=>save()],
    ["reload",()=>{if(saved[S.d.id]!==snap(S.d)){S.ask={type:"savefirst"};o("System configuration has been modified. Save? [yes/no]: ")}else{S.ask={type:"reload"};o("Proceed with reload? [confirm]")}}],
    ["erase startup-config",()=>{S.ask={type:"erase"};o("Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]")}],
    ...EXEC,...SHOW_USER,...SHOW_PRIV,...(d.kind==="switch"?SHOW_SW:[])],
  config:d=>[["hostname <word>",(dd,a)=>{dd.host=a[0];if(/jeremy|jitl/i.test(a[0])){o("! Nice hostname. Day 4 of Jeremy's free CCNA course is Intro to the CLI, which is where all of this starts.");egg()}}],
    ["interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0],true);if(!i)return o("% Invalid interface type and number");S.mode="if";S.iface=i.name}],
    ["enable secret <word>",(dd,a)=>{dd.secret=a[0]}],["no enable secret",dd=>{dd.secret=""}],
    ["no ip domain-lookup",dd=>{dd.lookup=false}],["ip domain-lookup",dd=>{dd.lookup=true}],
    ["service password-encryption",dd=>{dd.pwenc=true}],["no service password-encryption",dd=>{dd.pwenc=false}],
    ["banner motd <text...>",(dd,a)=>{const m=/^(\S)(.*)\1$/.exec(a[0]);dd.motd=m?m[2]:a[0]}],["no banner motd",dd=>{dd.motd=""}],
    ["line console <n>",()=>{S.mode="line";S.line="con"}],["line vty <n> <n>",()=>{S.mode="line";S.line="vty"}],
    ...(d.kind==="router"?[["router ospf <n>",(dd,a)=>{if(!dd.ospf)dd.ospf={pid:a[0],rid:"",nets:[]};S.mode="router";changed()}],["no router ospf <n>",dd=>{dd.ospf=null;changed()}],
      ["ip route <ip> <mask> <ip>",(dd,a)=>{const m=ip2n(a[1]);if(mlen(m)<0)return o("%Inconsistent address and mask");const n=ip2n(a[0]);if(net(n,m)!==n)return o("%Inconsistent address and mask");
        dd.routes=dd.routes.filter(r=>!(r.net===n&&r.mask===m));dd.routes.push({net:n,mask:m,nh:ip2n(a[2])})}],
      ["no ip route <ip> <mask> <ip>",(dd,a)=>{const n=ip2n(a[0]),m=ip2n(a[1]);dd.routes=dd.routes.filter(r=>!(r.net===n&&r.mask===m))}]]:
     [["vlan <n>",(dd,a)=>{const v=+a[0];if(v<1||v>4094)return o("% Bad VLAN list");if(v>=1002&&v<=1005)return o("Default VLAN "+v+" may not be modified.");if(!dd.vlans[v])dd.vlans[v]="VLAN"+String(v).padStart(4,"0");S.mode="vlan";S.vlan=v}],
      ["no vlan <n>",(dd,a)=>{const v=+a[0];if(v===1||v>=1002&&v<=1005)return o("%Default VLAN "+v+" may not be deleted.");delete dd.vlans[v];changed()}],
      ["ip default-gateway <ip>",(dd,a)=>{dd.gw=ip2n(a[0])}],["no ip default-gateway",dd=>{dd.gw=null}]]),
    ...CFGCOMMON],
  if:d=>[["description <text...>",(dd,a)=>{cur().desc=a[0]}],["no description",()=>{cur().desc=""}],
    ["shutdown",dd=>{const i=cur();if(!i.shut)setShut(dd,i,true)}],["no shutdown",dd=>{const i=cur();if(i.shut)setShut(dd,i,false)}],
    ["interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0],true);if(!i)return o("% Invalid interface type and number");S.iface=i.name}],
    ...(d.kind==="router"||(cur()&&cur().svi)?[["ip address <ip> <mask>",(dd,a)=>setIp(dd,a)],["no ip address",dd=>{cur().ip=null;cur().mask=null;changed()}]]:[]),
    ...(d.kind==="switch"&&cur()&&!cur().svi?[["switchport mode <word>",(dd,a)=>{const m=a[0].toLowerCase();const v=["access","trunk"].find(x=>x.startsWith(m));if(!v)return inval(2);cur().mode=v;changed()}],
      ["switchport access vlan <n>",(dd,a)=>{const v=+a[0];if(!dd.vlans[v]){o("% Access VLAN does not exist. Creating vlan "+v);dd.vlans[v]="VLAN"+String(v).padStart(4,"0")}cur().vlan=v;changed()}],
      ["no switchport access vlan",()=>{cur().vlan=1;changed()}]]:[]),
    ...CFGCOMMON],
  router:()=>[["network <ip> <ip> area <n>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.ospf.nets=dd.ospf.nets.filter(s=>!(s.net===net(n,~w>>>0)&&s.wild===w));dd.ospf.nets.push({net:net(n,~w>>>0),wild:w,area:a[2]});changed()}],
    ["no network <ip> <ip> area <n>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.ospf.nets=dd.ospf.nets.filter(s=>!(s.net===net(n,~w>>>0)&&s.wild===w));changed()}],
    ["router-id <ip>",(dd,a)=>{dd.ospf.rid=a[0];o("% OSPF: Reload or use \"clear ip ospf process\" command, for this to take effect")}],...CFGCOMMON],
  line:()=>[["password <word>",(dd,a)=>{dd.lines[S.line].pw=a[0]}],["login",dd=>{dd.lines[S.line].login=true}],["no login",dd=>{dd.lines[S.line].login=false}],
    ["transport input <word>",(dd,a)=>{if(S.line!=="vty")return inval(1);dd.lines.vty.transport=a[0].toLowerCase()}],["exec-timeout <n> <n>",()=>{}],...CFGCOMMON],
  vlan:()=>[["name <word>",(dd,a)=>{if(S.vlan===1)return o("Default VLAN 1 may not have its name changed.");dd.vlans[S.vlan]=a[0];checkLabs()}],...CFGCOMMON]
};
const CFGCOMMON=[["exit",()=>{if(S.mode==="config"){S.mode="priv";o("%SYS-5-CONFIG_I: Configured from console by console")}else S.mode="config"}],
  ["end",()=>{S.mode="priv";o("%SYS-5-CONFIG_I: Configured from console by console")}],["do <text...>",(dd,a)=>doCmd(a[0])]];
const cur=()=>S&&S.iface?ifc(S.d,S.iface):null;
function setIp(d,a){const i=cur(),n=ip2n(a[0]),m=ip2n(a[1]);
  if(mlen(m)<1||mlen(m)>32)return o(`% Bad mask 0x${m.toString(16).toUpperCase()} for address ${a[0]}`);
  if(n===net(n,m)&&mlen(m)<31)return o("% Bad mask /"+mlen(m)+" for address "+a[0]);
  const clash=d.ifs.find(x=>x!==i&&x.ip!=null&&(net(n,x.mask)===net(x.ip,x.mask)||net(x.ip,m)===net(n,m)));
  if(clash)return o(`% ${n2ip(net(n,m))} overlaps with ${clash.name}`);
  i.ip=n;i.mask=m;changed()}
function save(){o("Building configuration...");o("[OK]");saved[S.d.id]=snap(S.d)}
function bye(){const h=S.d.host;S=null;o(`[Connection to ${h} closed by foreign host]`)}
function inval(k){S._err=k}
function doCmd(txt){const m=S.mode,i=S.iface;S.mode="priv";exec(txt,true);if(S){S.mode=m;S.iface=i}}

/* ---------- executing a line ---------- */
function exec(raw,nested){
  const toks=tokenize(raw);if(!toks.length)return;
  const pats=TABLE[S.mode](S.d);let r=match(pats,toks);
  if(r.err&&["if","router","line","vlan"].includes(S.mode)){const g=match(TABLE.config(S.d),toks);if(!g.err){S.mode="config";S.iface=null;r=g}}
  if(r.err==="invalid"||r.err==="ambiguous"){
    if(r.err==="ambiguous")return o(`% Ambiguous command:  "${raw.trim()}"`);
    if((S.mode==="user"||S.mode==="priv")&&toks.length===1&&!nested){
      if(S.d.lookup){o(`Translating "${toks[0].t}"...domain server (255.255.255.255)`);return o("% Unknown command or computer name, or unable to find computer address")}
      return o("% Invalid input detected at '^' marker.")}
    o(" ".repeat(S.d.host.length+PROMPT[S.mode].length+toks[r.at].at)+"^");return o("% Invalid input detected at '^' marker.")}
  if(r.err==="incomplete")return o("% Incomplete command.");
  S._err=null;r.h(S.d,r.args);
  if(S&&S._err!=null){o(" ".repeat(S.d.host.length+PROMPT[S.mode].length+(toks[S._err]?toks[S._err].at:0))+"^");o("% Invalid input detected at '^' marker.");S._err=null}
}
function answer(raw){
  const a=S.ask,v=raw.trim().toLowerCase();S.ask=null;
  if(a.type==="login"){if(raw===S.d.lines.con.pw)return;S.pwTries++;if(S.pwTries>=3){o("% Bad passwords");S=null;return}S.ask=a;o("Password:");return}
  if(a.type==="pw"){if(raw===S.d.secret){S.mode="priv";return}S.pwTries++;if(S.pwTries>=3){o("% Bad secrets");return}S.ask=a;o("Password:");return}
  if(a.type==="copy"){if(v===""||"startup-config".startsWith(v))save();else o("%Error opening "+raw.trim()+" (Invalid argument)");return}
  if(a.type==="savefirst"){if(v.startsWith("y"))save();else if(!v.startsWith("n")){S.ask=a;o("% Please answer 'yes' or 'no'.");return o("System configuration has been modified. Save? [yes/no]: ")}S.ask={type:"reload"};return o("Proceed with reload? [confirm]")}
  if(a.type==="reload"){if(v===""||v.startsWith("y")){const id=S.d.id;D[id]=saved[id]?JSON.parse(saved[id]):factory(id);arp[id].clear();S.d=D[id];S.mode="user";S.iface=null;
    oo(["","System Bootstrap, Version 15.2 (simulated)","Reading flash:quest-image.bin ... [OK]","","Press RETURN to get started!",""]);if(S.d.motd)o(S.d.motd);S._ospf=ospfFull();return}
    return}
  if(a.type==="erase"){if(v===""||v.startsWith("y")){saved[S.d.id]=null;o("[OK]");o("Erase of nvram: complete")}return}
}

/* ---------- public interface for the terminal ---------- */
return{
  hosts:["R1","SW1"],
  connect(id){const d=D[id];S={d,mode:"user",iface:null,ask:null,hist:[],_ospf:ospfFull(),pwTries:0};say.length=0;
    oo([`Connected to the ${id} console (simulated lab, nothing here touches a real device).`,"Press RETURN to get started!",""]);if(d.motd)o(d.motd);
    if(d.lines.con.login&&d.lines.con.pw){oo(["","User Access Verification",""]);S.ask={type:"login"};o("Password:")}
    return say.splice(0)},
  active:()=>!!S,
  masked:()=>!!(S&&S.ask&&(S.ask.type==="pw"||S.ask.type==="login")),
  prompt:()=>S?(S.ask?"":prompt()):"",
  run(raw){say.length=0;if(!S)return[];
    if(S.ask){answer(raw);return say.splice(0)}
    if(raw.trim())S.hist.push(raw.trim());
    if(/^\s*(\^z|cntl\/z)\s*$/i.test(raw)&&S.mode!=="user"&&S.mode!=="priv"){S.mode="priv";return["%SYS-5-CONFIG_I: Configured from console by console"]}
    exec(raw);return say.splice(0)},
  help(raw){say.length=0;if(!S)return[];
    const body=raw,space=/\s$/.test(body)||body==="",toks=tokenize(body);
    const pats=TABLE[S.mode](S.d);
    if(space){const r=nextWords(pats,toks,null);if(!r.words.length&&!r.cr){o("% Unrecognized command");return say.splice(0)}
      r.words.sort().forEach(w=>o("  "+(PH[w]||w)));if(r.cr)o("  <cr>");}
    else{const last=toks.pop();const r=nextWords(pats,toks,last.t);if(!r.words.length){o("% Unrecognized command");return say.splice(0)}o(r.words.sort().join("  "))}
    return say.splice(0)},
  complete(raw){if(!S)return null;const toks=tokenize(raw);if(!toks.length||/\s$/.test(raw))return null;
    const last=toks.pop();const r=nextWords(TABLE[S.mode](S.d),toks,last.t);
    if(r.words.length===1)return raw.slice(0,last.at)+r.words[0]+" ";return null},
  reset(){D.R1=factory("R1");D.SW1=factory("SW1");saved.R1=saved.SW1=null;arp.R1.clear();arp.SW1.clear();S=null},
  jeremy:JEREMY,flash
};
})();
