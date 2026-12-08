/* Cisco IOS simulator for the terminal: a teaching lab that runs in the browser, not real IOS.
   Topology
     PC1  192.168.1.10/24, gateway .1 (static) ── SW1 Fa0/2
     PC2  DHCP client                          ── SW1 Fa0/3
     SW1 Fa0/1 ── Gi0/0 R1 Gi0/1 ── Gi0/0 R2
   R2 is already built: 10.0.0.2/30 and 2001:db8:12::2/64 on the link, OSPF area 0 (router ID 2.2.2.2) and
   EIGRP AS 100 on the link, owns 172.16.0.0/16 and 2001:db8:172::/48, answers NTP, and has no other routes.
   Packets really are walked through the model: VLANs, trunks, port security, ACLs, NAT, DHCP, routing tables. */
"use strict";
const IOS=(()=>{
/* ---------------- addresses ---------------- */
const ip2n=s=>{const p=String(s).split(".");if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return((+p[0]<<24)|(+p[1]<<16)|(+p[2]<<8)|+p[3])>>>0};
const n2ip=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join(".");
const mlen=m=>{let c=0,z=false;for(let i=31;i>=0;i--){if((m>>>i)&1){if(z)return -1;c++}else z=true}return c};
const m2n=l=>l<=0?0:(0xffffffff<<(32-l))>>>0;
const net=(a,m)=>(a&m)>>>0;
const inNet=(a,n,m)=>net(a,m)===net(n,m);
const classful=a=>{const f=a>>>24;return f<128?m2n(8):f<192?m2n(16):m2n(24)};
const pad=(s,n)=>String(s).padEnd(n);
const lpad=(s,n)=>String(s).padStart(n);
const short=n=>n.replace("GigabitEthernet","Gi").replace("FastEthernet","Fa").replace("Serial","Se").replace("Loopback","Lo");
function v6(s){s=String(s).toLowerCase();if(!/^[0-9a-f:]+$/.test(s)||s.split("::").length>2)return null;
  const dbl=s.includes("::"),[a,b]=dbl?s.split("::"):[s,""],A=a?a.split(":"):[],B=dbl&&b?b.split(":"):[];
  if(!dbl&&A.length!==8||dbl&&A.length+B.length>7)return null;
  const parts=[...A,...Array(8-A.length-B.length).fill("0"),...B];if(parts.some(p=>!/^[0-9a-f]{1,4}$/.test(p)))return null;
  return parts.reduce((x,p)=>(x<<16n)|BigInt(parseInt(p,16)),0n)}
function v6s(n){const h=[];for(let i=7;i>=0;i--)h.push(Number((n>>BigInt(i*16))&0xffffn).toString(16));
  let best=-1,bl=1;for(let i=0;i<8;){if(h[i]==="0"){let j=i;while(j<8&&h[j]==="0")j++;if(j-i>bl){best=i;bl=j-i}i=j}else i++}
  return(best<0?h.join(":"):h.slice(0,best).join(":")+"::"+h.slice(best+bl).join(":")).toUpperCase()}
const v6net=(a,l)=>l<=0?0n:(a>>BigInt(128-l))<<BigInt(128-l);
const pfx6=s=>{const m=/^([0-9a-f:]+)\/(\d{1,3})$/i.exec(s);if(!m||+m[2]>128)return null;const a=v6(m[1]);return a==null?null:{a,len:+m[2]}};
const MAC={R1:"0060.5c1a.2b01",R1b:"0060.5c1a.2b02",R2:"00e0.f7aa.0202",SW1:"0001.c7aa.3a00",PC1:"00d0.97aa.1010",PC2:"00d0.97aa.1111",ROGUE:"dead.beef.0bad"};
const R2={ip:ip2n("10.0.0.2"),link:ip2n("10.0.0.0"),linkMask:ip2n("255.255.255.252"),lan:ip2n("172.16.0.0"),lanMask:ip2n("255.255.0.0"),rid:"2.2.2.2",
  v6:v6("2001:db8:12::2"),v6link:v6("2001:db8:12::"),v6lan:v6("2001:db8:172::")};
const PC1={ip:ip2n("192.168.1.10"),mask:ip2n("255.255.255.0"),gw:ip2n("192.168.1.1")},ROGUEIP=ip2n("192.168.1.66");
const T0=Date.now();let rogue=false;
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DAY=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

/* Cisco "type 7" is a reversible scramble, done here the same way; "type 5" secrets get a stable look-alike hash */
const XL="dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87";
const t7=pw=>{const s=pw.length%16;let out=String(s).padStart(2,"0");[...pw].forEach((c,i)=>{out+=(c.charCodeAt(0)^XL.charCodeAt((s+i)%XL.length)).toString(16).toUpperCase().padStart(2,"0")});return out};
const t5=pw=>{let h=2166136261;const al="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";let s="";for(let i=0;i<22;i++){for(const c of pw+i)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;s+=al[h%64]}return"$1$mERr$"+s};

/* ---------------- devices ---------------- */
const rif=name=>({name,ip:null,mask:null,shut:!/^Loopback/.test(name),desc:"",acl:{in:null,out:null},nat:null,helper:null,
  ospf:{hello:10,dead:null,cost:null,pri:1,area:null},cdp:true,v6:[],v6ll:null,v6on:false,enc:null,speed:"auto",duplex:"auto",bw:null});
const sport=name=>({name,shut:false,mode:"dynamic auto",vlan:1,native:1,allowed:null,nonego:false,desc:"",portfast:false,bpduguard:false,
  ps:{on:false,max:1,sticky:false,violation:"shutdown",macs:[],count:0},errdis:false,cdp:true,speed:"auto",duplex:"auto",voice:null});
const base=(id,host)=>({id,host,secret:"",epw:"",motd:"",lookup:true,pwenc:false,domain:"",users:{},rsa:0,sshv:"1.99",cdp:true,lldp:false,
  acls:{},ntp:[],logHosts:[],stamps:false,tz:null,clockOff:0,clockSet:false,
  lines:{con:{pw:"",login:"",timeout:null,sync:false},vty:{pw:"",login:"",transport:"",acl:null,timeout:null,sync:false}}});
function factory(id){
  if(id==="R1")return{...base(id,"R1"),kind:"router",ifs:["GigabitEthernet0/0","GigabitEthernet0/1","GigabitEthernet0/2","Serial0/0/0"].map(rif),
    ospf:null,eigrp:null,routes:[],v6routes:[],v6routing:false,natRule:null,dhcp:{pools:{},excl:[]}};
  const ifs=[];for(let i=1;i<=8;i++)ifs.push(sport("FastEthernet0/"+i));ifs.push(sport("GigabitEthernet0/1"),sport("GigabitEthernet0/2"));
  const v1=rif("Vlan1");v1.svi=true;ifs.push(v1);
  return{...base(id,"SW1"),kind:"switch",ifs,vlans:{1:"default"},gw:null,stp:{mode:"pvst",pri:{},pfDefault:false,bpduDefault:false}};
}
let D={R1:factory("R1"),SW1:factory("SW1")};
const saved={R1:null,SW1:null};
const RT={arp:{R1:new Map(),SW1:new Map(),PC1:new Map(),PC2:new Map(),ROGUE:new Map()},nat:[],natHits:0,natMiss:0,ctr:new Map(),logs:{R1:[],SW1:[]},
  debug:{R1:{icmp:false,ospf:false},SW1:{icmp:false,ospf:false}},adj:{ospf:false,eigrp:false},labs:{}};
const snap=d=>JSON.stringify(d,(k,v)=>typeof v==="bigint"?{$b:v.toString()}:v);
const unsnap=t=>JSON.parse(t,(k,v)=>v&&typeof v==="object"&&typeof v.$b==="string"?BigInt(v.$b):v);
const ifc=(d,n)=>d.ifs.find(i=>i.name===n);
const g0=()=>ifc(D.R1,"GigabitEthernet0/0"),g1=()=>ifc(D.R1,"GigabitEthernet0/1");
const isSub=i=>i.name.includes(".");
const facesLan=i=>i.name==="GigabitEthernet0/0"||i.name.startsWith("GigabitEthernet0/0.");
const ctr=(dev,name,k,n)=>{const key=dev+"/"+name,c=RT.ctr.get(key)||{in:0,out:0};c[k]+=n;RT.ctr.set(key,c)};

/* ---------------- layer 1 and 2 ---------------- */
const attached={"FastEthernet0/1":"R1","FastEthernet0/2":"PC1","FastEthernet0/3":"PC2"};
const portMac=p=>({R1:MAC.R1,PC1:rogue?MAC.ROGUE:MAC.PC1,PC2:MAC.PC2})[attached[p.name]]||null;
function portPhys(p){if(p.shut||p.errdis)return false;const a=attached[p.name];if(!a)return false;if(a==="R1")return !g0().shut;return true}
/* port security: learn up to the maximum, then act on the violation mode */
function psEval(p,quiet){
  const ps=p.ps;ps.block=false;if(!ps.on||!portPhys(p))return;const mac=portMac(p);if(!mac)return;
  if(ps.macs.some(m=>m.mac===mac))return;
  if(ps.macs.length<ps.max){ps.macs.push({mac,sticky:ps.sticky,dyn:!ps.sticky});return}
  ps.count++;if(quiet)return;
  sys(D.SW1,`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${mac} on port ${p.name}.`);
  if(ps.violation==="shutdown"){p.errdis=true;sys(D.SW1,`%PM-4-ERR_DISABLE: psecure-violation error detected on ${short(p.name)}, putting ${short(p.name)} in err-disable state`)}else ps.block=true;
  lab("portsec");
}
const portFwd=p=>portPhys(p)&&!(p.ps.on&&p.ps.block);
const vlanList=spec=>{const s=new Set();if(spec==null)return null;String(spec).split(",").forEach(x=>{const m=/^(\d+)(?:-(\d+))?$/.exec(x.trim());if(m){for(let v=+m[1];v<=+(m[2]||m[1]);v++)s.add(v)}});return s};
const isTrunk=p=>p.mode==="trunk";
const trunkAllows=(p,v)=>{const s=vlanList(p.allowed);return !s||s.has(v)};
const vlanOn=v=>!!D.SW1.vlans[v];
/* the VLAN that untagged frames arriving on port p belong to */
function hostVlan(p){if(!portFwd(p))return null;const v=isTrunk(p)?p.native:p.vlan;return vlanOn(v)&&(!isTrunk(p)||trunkAllows(p,v))?v:null}
/* the VLAN a router interface facing SW1 sits in */
function segVlan(i){
  if(!facesLan(i)||!linkUp(D.R1,i))return null;const f1=ifc(D.SW1,"FastEthernet0/1");if(!portFwd(f1))return null;
  if(!isSub(i))return hostVlan(f1);
  const e=i.enc;if(!e)return null;
  if(isTrunk(f1))return vlanOn(e.vlan)&&trunkAllows(f1,e.vlan)&&(!e.native||e.vlan===f1.native)?e.vlan:null;
  return e.native&&e.vlan===f1.vlan&&vlanOn(e.vlan)?e.vlan:null;
}
function sviUp(i){const v=+i.name.slice(4);if(i.shut||!vlanOn(v))return false;
  return D.SW1.ifs.some(p=>!p.svi&&portFwd(p)&&(isTrunk(p)?trunkAllows(p,v):p.vlan===v))}
function linkUp(d,i){
  if(i.shut)return false;
  if(d.kind==="switch")return i.svi?sviUp(i):portFwd(i);
  if(i.name.startsWith("Loopback"))return true;
  if(isSub(i)){const p=ifc(d,i.name.split(".")[0]);return !!p&&linkUp(d,p)}
  if(i.name==="GigabitEthernet0/0"){const f1=ifc(D.SW1,"FastEthernet0/1");return !f1.shut&&!f1.errdis}
  return i.name==="GigabitEthernet0/1";
}
const opState=(d,i)=>i.shut?"admin":(d.kind==="switch"&&!i.svi&&i.errdis)?"err":linkUp(d,i)?"up":"down";

/* ---------------- DHCP and hosts ---------------- */
function pc2Lease(){
  const p=ifc(D.SW1,"FastEthernet0/3"),v=hostVlan(p);if(v==null)return null;
  const ri=D.R1.ifs.find(i=>i.ip!=null&&segVlan(i)===v);if(!ri)return null;
  if(!aclCheck(D.R1,ri.acl.in,{src:0,dst:0xffffffff,proto:"udp",port:67,n:0}))return null;
  const pool=Object.entries(D.R1.dhcp.pools).find(([,pl])=>pl.net!=null&&pl.net===net(ri.ip,ri.mask)&&pl.mask===ri.mask);if(!pool)return null;
  const [name,pl]=pool,used=new Set(D.R1.ifs.filter(i=>i.ip!=null).map(i=>i.ip));
  D.SW1.ifs.forEach(i=>{if(i.svi&&i.ip!=null)used.add(i.ip)});used.add(PC1.ip);
  const excl=a=>D.R1.dhcp.excl.some(([lo,hi])=>a>=lo&&a<=hi),bc=(pl.net|(~pl.mask>>>0))>>>0;
  for(let a=pl.net+1;a<bc;a++)if(!excl(a)&&!used.has(a))return{ip:a,mask:pl.mask,gw:pl.gw,dns:pl.dns,pool:name,vlan:v};
  return null;
}
function hosts(){
  const H=[],p1=ifc(D.SW1,"FastEthernet0/2"),v1=hostVlan(p1);
  if(v1!=null)H.push(rogue?{node:"ROGUE",ip:ROGUEIP,mask:PC1.mask,gw:PC1.gw,vlan:v1,mac:MAC.ROGUE,port:p1}:{node:"PC1",...PC1,vlan:v1,mac:MAC.PC1,port:p1});
  const l=pc2Lease();if(l)H.push({node:"PC2",ip:l.ip,mask:l.mask,gw:l.gw,vlan:l.vlan,mac:MAC.PC2,port:ifc(D.SW1,"FastEthernet0/3")});
  D.SW1.ifs.forEach(i=>{if(i.svi&&i.ip!=null&&sviUp(i))H.push({node:"SW1",ip:i.ip,mask:i.mask,gw:D.SW1.gw,vlan:+i.name.slice(4),mac:MAC.SW1,svi:i})});
  D.R1.ifs.forEach(i=>{if(i.ip==null)return;const v=segVlan(i);if(v!=null)H.push({node:"R1",ip:i.ip,mask:i.mask,vlan:v,mac:MAC.R1,iface:i})});
  return H;
}

/* ---------------- access lists ---------------- */
const PORTS={ftp:21,ssh:22,telnet:23,smtp:25,domain:53,bootps:67,bootpc:68,tftp:69,www:80,pop3:110,ntp:123,snmp:161,https:443};
function aclParse(type,toks){/* returns entry or an error index */
  let k=0;const act=(toks[k++]||"").toLowerCase();if(!["permit","deny"].includes(act))return{err:0};
  const addr=()=>{const t=(toks[k]||"").toLowerCase();if(t==="any"){k++;return{a:0,w:0xffffffff}}
    if(t==="host"){const a=ip2n(toks[k+1]);if(a==null)return null;k+=2;return{a,w:0}}
    const a=ip2n(toks[k]);if(a==null)return null;k++;const w=ip2n(toks[k]);if(w!=null&&(type==="ext"||true)){if(w!=null&&/^\d+\.\d+\.\d+\.\d+$/.test(toks[k]||"")){k++;return{a:net(a,~w>>>0),w}}}return{a,w:0}};
  if(type==="std"){const s=addr();if(!s)return{err:k};return k<toks.length&&toks[k].toLowerCase()!=="log"?{err:k}:{act,proto:"ip",src:s,dst:{a:0,w:0xffffffff},hits:0}}
  const proto=(toks[k++]||"").toLowerCase();if(!["ip","icmp","tcp","udp"].includes(proto))return{err:k-1};
  const src=addr();if(!src)return{err:k};let sport=null;
  if((proto==="tcp"||proto==="udp")&&(toks[k]||"").toLowerCase()==="eq"){const p=+toks[k+1]||PORTS[(toks[k+1]||"").toLowerCase()];if(!p)return{err:k+1};sport=p;k+=2}
  const dst=addr();if(!dst)return{err:k};let port=null,icmp=null;
  const t=(toks[k]||"").toLowerCase();
  if((proto==="tcp"||proto==="udp")&&t==="eq"){const p=+toks[k+1]||PORTS[(toks[k+1]||"").toLowerCase()];if(!p)return{err:k+1};port=p;k+=2}
  else if(proto==="icmp"&&["echo","echo-reply","unreachable"].includes(t)){icmp=t;k++}
  if(k<toks.length&&!["log","established"].includes(toks[k].toLowerCase()))return{err:k};
  return{act,proto,src,dst,port,sport,icmp,hits:0};
}
const amatch=(r,a)=>((a^r.a)&~r.w)>>>0===0;
function aclCheck(d,name,pkt){
  if(name==null)return true;const acl=d.acls[name];if(!acl||!acl.entries.length)return true;/* an empty or missing list permits */
  for(const e of acl.entries){if(e.remark)continue;
    if(e.proto!=="ip"&&e.proto!==pkt.proto)continue;
    if(!amatch(e.src,pkt.src)||!amatch(e.dst,pkt.dst))continue;
    if(e.port!=null&&e.port!==pkt.port)continue;
    if(e.icmp&&e.icmp!==(pkt.type==="reply"?"echo-reply":pkt.type==="unreach"?"unreachable":"echo"))continue;
    e.hits+=pkt.n||0;if(e.act==="deny"&&pkt.n)RT.lastDeny=name;return e.act==="permit"}
  if(pkt.n)RT.lastDeny=name;return false;
}
const aclText=(e,type)=>{if(e.remark)return"remark "+e.remark;const ad=x=>x.w===0xffffffff?"any":x.w===0?"host "+n2ip(x.a):`${n2ip(x.a)} ${n2ip(x.w)}`;
  if(type==="std")return`${e.act} ${e.src.w===0?n2ip(e.src.a):e.src.w===0xffffffff?"any":`${n2ip(e.src.a)}, wildcard bits ${n2ip(e.src.w)}`}`;
  return`${e.act} ${e.proto} ${ad(e.src)}${e.sport?" eq "+e.sport:""} ${ad(e.dst)}${e.port?" eq "+e.port:""}${e.icmp?" "+e.icmp:""}`};
const aclCfg=(e,type)=>e.remark?" remark "+e.remark:type==="std"?` ${e.act} ${e.src.w===0xffffffff?"any":e.src.w===0?"host "+n2ip(e.src.a):`${n2ip(e.src.a)} ${n2ip(e.src.w)}`}`:" "+aclText(e,type);

/* ---------------- routing ---------------- */
function rid(){const o=D.R1.ospf;if(o&&o.rid)return o.rid;const lo=D.R1.ifs.filter(i=>i.name.startsWith("Loopback")&&i.ip!=null&&!i.shut);
  const pool=lo.length?lo:D.R1.ifs.filter(i=>i.ip!=null&&linkUp(D.R1,i));if(!pool.length)return null;return n2ip(Math.max(...pool.map(i=>i.ip)))}
const ospfCovers=i=>{const o=D.R1.ospf;if(!o||i.ip==null)return null;if(i.ospf.area!=null)return i.ospf.area;const s=o.nets.find(s=>inNet(i.ip,s.net,~s.wild>>>0));return s?s.area:null};
const passive=(proc,i)=>proc.passiveDefault?!proc.active.includes(i.name):proc.passive.includes(i.name);
function ospfWhy(){const o=D.R1.ospf,g=g1();
  if(!o)return"off";if(!linkUp(D.R1,g)||g.ip==null||!inNet(g.ip,R2.link,R2.linkMask)||g.ip===R2.ip||g.mask!==R2.linkMask)return"link";
  const a=ospfCovers(g);if(a==null)return"nonet";if(String(a)!=="0")return"area";if(passive(o,g))return"passive";
  const dead=g.ospf.dead||g.ospf.hello*4;if(g.ospf.hello!==10||dead!==40)return"timers";if(rid()===R2.rid)return"rid";if(!rid())return"norid";return"ok"}
const ospfUp=()=>ospfWhy()==="ok";
const eigrpCovers=i=>{const e=D.R1.eigrp;if(!e||i.ip==null)return false;return e.nets.some(s=>inNet(i.ip,s.net,s.wild==null?classful(s.net):~s.wild>>>0))};
const eigrpUp=()=>{const e=D.R1.eigrp,g=g1();return !!e&&e.asn==="100"&&linkUp(D.R1,g)&&g.ip!=null&&inNet(g.ip,R2.link,R2.linkMask)&&g.ip!==R2.ip&&eigrpCovers(g)&&!passive(e,g)};
function nhIface(nh){return D.R1.ifs.find(i=>i.ip!=null&&linkUp(D.R1,i)&&inNet(nh,i.ip,i.mask))}
function r1Routes(){const d=D.R1,R=[];
  d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)){R.push({code:"C",net:net(i.ip,i.mask),mask:i.mask,ad:0,iface:i});if(mlen(i.mask)<32)R.push({code:"L",net:i.ip,mask:0xffffffff,ad:0,iface:i})}});
  d.routes.forEach(r=>{const via=r.nh!=null?nhIface(r.nh):(ifc(d,r.ifn)&&linkUp(d,ifc(d,r.ifn))?ifc(d,r.ifn):null);if(via)R.push({code:r.mask===0?"S*":"S",net:r.net,mask:r.mask,ad:r.ad,nh:r.nh,iface:via,metric:0})});
  const g=g1();
  if(ospfUp())R.push({code:"O",net:R2.lan,mask:R2.lanMask,ad:110,nh:R2.ip,iface:g,metric:(g.ospf.cost||1)+1});
  if(eigrpUp())R.push({code:"D",net:R2.lan,mask:R2.lanMask,ad:90,nh:R2.ip,iface:g,metric:3072});
  return R}
function bestFor(dst,R=r1Routes()){let b=null;for(const r of R){if(net(dst,r.mask)!==r.net)continue;const l=mlen(r.mask);if(!b||l>mlen(b.mask)||(l===mlen(b.mask)&&r.ad<b.ad))b=r}return b}
/* what R2 has learned from R1 */
function r2Learned(){const out=[];const d=D.R1;
  if(ospfUp()){d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)&&ospfCovers(i)!=null)out.push({net:net(i.ip,i.mask),mask:i.mask,via:"O"})});
    const o=d.ospf;if(o.defOrig&&(o.defAlways||d.routes.some(r=>r.mask===0)))out.push({net:0,mask:0,via:"O*E2"})}
  if(eigrpUp())d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)&&eigrpCovers(i))out.push({net:net(i.ip,i.mask),mask:i.mask,via:"D"})});
  return out}
const r2Knows=ip=>inNet(ip,R2.link,R2.linkMask)||r2Learned().some(r=>inNet(ip,r.net,r.mask));

/* ---------------- packet walk ---------------- */
let PROBE=null;/* {arpMiss, nat, acl} for the probe in progress */
function arpNote(node,ip){const m=RT.arp[node];if(!m)return;if(!m.has(ip)){m.set(ip,Date.now());if(PROBE)PROBE.arpMiss=true}}
const owns=(node,ip)=>node==="R1"?D.R1.ifs.some(i=>i.ip===ip&&linkUp(D.R1,i)):node==="R2"?(ip===R2.ip||inNet(ip,R2.lan,R2.lanMask)):hosts().some(h=>h.node===node&&h.ip===ip);
function hostSend(h,pkt,tr,depth){
  ctr("SW1",h.port?h.port.name:"",'in',pkt.n);
  if(inNet(pkt.dst,h.ip,h.mask)){const t=hosts().find(x=>x.vlan===h.vlan&&x.ip===pkt.dst&&x.node!==h.node);if(!t)return{r:"drop"};arpNote(h.node,pkt.dst);
    return t.node==="R1"?r1In(pkt,t.iface,tr,depth+1):{r:"ok",node:t.node}}
  if(h.gw==null)return{r:"drop"};const g=hosts().find(x=>x.vlan===h.vlan&&x.ip===h.gw&&x.node==="R1");if(!g)return{r:"drop"};
  arpNote(h.node,h.gw);tr.push(h.gw);return r1In(pkt,g.iface,tr,depth+1);
}
function r1In(pkt,inIf,tr,depth){
  const d=D.R1;if(depth>12)return{r:"drop"};
  if(inIf){ctr("R1",inIf.name,"in",pkt.n);
    if(inIf.nat==="outside"){const e=RT.nat.find(x=>x.out===pkt.dst&&x.peer===pkt.src);if(e){pkt.dst=e.ins;RT.natHits+=pkt.n?1:0}}
    if(!aclCheck(d,inIf.acl.in,pkt)){if(PROBE)PROBE.acl=true;return{r:"U",by:"R1"}}}
  if(owns("R1",pkt.dst))return{r:"ok",node:"R1"};
  const rt=bestFor(pkt.dst);if(!rt)return inIf?{r:"U",by:"R1"}:{r:"drop"};
  const out=rt.iface;
  if(inIf&&inIf.nat==="inside"&&out.nat==="outside"&&d.natRule&&ifc(d,d.natRule.ifn)===out&&out.ip!=null&&aclCheck(d,d.natRule.acl,{...pkt,n:0})){
    let e=RT.nat.find(x=>x.ins===pkt.src&&x.peer===pkt.dst);if(!e){e={ins:pkt.src,out:out.ip,peer:pkt.dst,proto:pkt.proto,port:pkt.proto==="icmp"?1024+RT.nat.length:pkt.port,t:Date.now()};RT.nat.push(e);RT.natMiss++}
    else RT.natHits++;pkt.src=e.out;if(PROBE)PROBE.nat=true}
  if(inIf&&!aclCheck(d,out.acl.out,pkt)){if(PROBE)PROBE.acl=true;return{r:"U",by:"R1"}}
  ctr("R1",out.name,"out",pkt.n);
  const nh=rt.nh!=null?rt.nh:pkt.dst;
  if(out===g1()){arpNote("R1",R2.ip);if(pkt.dst!==R2.ip)tr.push(R2.ip);return r2In(pkt,tr,depth+1)}
  if(!facesLan(out))return{r:"drop"};
  const v=segVlan(out);if(v==null)return{r:"drop"};
  const t=hosts().find(x=>x.vlan===v&&x.ip===nh&&x.node!=="R1");if(!t)return{r:"drop"};arpNote("R1",nh);
  return nh===pkt.dst?{r:"ok",node:t.node}:{r:"drop"};
}
function r2In(pkt,tr,depth){if(owns("R2",pkt.dst))return{r:"ok",node:"R2"};if(r2Knows(pkt.dst))return r1In(pkt,g1(),tr,depth+1);return{r:"U",by:"R2"}}
function sendFrom(node,pkt,tr){
  if(node==="R1")return owns("R1",pkt.dst)?{r:"ok",node:"R1"}:r1In(pkt,null,tr,0);
  if(node==="R2"){if(owns("R2",pkt.dst))return{r:"ok",node:"R2"};return r2Knows(pkt.dst)?r1In(pkt,g1(),tr,1):{r:"drop"}}
  const h=hosts().find(x=>x.node===node&&(pkt.src==null||x.ip===pkt.src));if(!h)return{r:"drop"};pkt.src=h.ip;return hostSend(h,pkt,tr,0);
}
/* one round trip; code is ! (reply), U (unreachable came back) or . (silence) */
function probe(from,src,dst,opt={}){
  PROBE={arpMiss:false,nat:false,acl:false};const tr=[],n=opt.n||5;
  const pkt={src,dst,proto:opt.proto||"icmp",port:opt.port||0,type:"echo",n};
  const f=sendFrom(from,pkt,tr);let res;
  if(f.r==="ok"){const rep={src:dst,dst:pkt.src,proto:pkt.proto,port:pkt.port,type:"reply",n};const b=sendFrom(f.node,rep,[]);res=b.r==="ok"?"!":b.r==="U"?"U":"."}
  else if(f.r==="U")res=(f.by==="R2"&&!r2Knows(pkt.src))?".":"U";else res=".";
  const out={code:res,tr,to:f.node,...PROBE};PROBE=null;return out;
}
function srcFor(dev,dst,srcOpt){
  if(dev.id==="R1"){if(srcOpt!=null)return srcOpt;const r=bestFor(dst);return r?r.iface.ip:null}
  const s=D.SW1.ifs.find(i=>i.svi&&i.ip!=null&&sviUp(i));return s?s.ip:null;
}

/* ---------------- session and output ---------------- */
let S=null;
const PROMPT={user:">",priv:"#",config:"(config)#",if:"(config-if)#",router:"(config-router)#",line:"(config-line)#",vlan:"(config-vlan)#",dhcp:"(dhcp-config)#",std:"(config-std-nacl)#",ext:"(config-ext-nacl)#"};
const prompt=()=>S?S.d.host+(S.mode==="if"?(S.range?"(config-if-range)#":S.iface&&S.iface.includes(".")?"(config-subif)#":"(config-if)#"):PROMPT[S.mode]):"";
const say=[];const o=t=>{String(t).split("\n").forEach(l=>say.push(l))};const oo=a=>a.forEach(o);
const clock=d=>new Date(Date.now()+(d.clockOff||0)+((d.tz&&d.tz.off)||0)*36e5);
const stamp=d=>{const t=clock(d);return`*${MON[t.getUTCMonth()]} ${lpad(t.getUTCDate(),2)} ${t.toISOString().slice(11,23)}: `};
function sys(d,msg){const line=(d.stamps?stamp(d):"")+msg;RT.logs[d.id].push(line);if(RT.logs[d.id].length>60)RT.logs[d.id].shift();
  if(S&&S.d===d&&(!S.remote||S.monitor))o(line)}
const lab=id=>{if(RT.labs[id])return;RT.labs[id]=1;if(typeof FX!=="undefined")FX.ach(id)};
function states(){const m={};["R1","SW1"].forEach(k=>D[k].ifs.forEach(i=>{m[k+"|"+i.name]=opState(D[k],i)}));return m}
function diff(before){
  ifc(D.SW1,"FastEthernet0/1");D.SW1.ifs.forEach(p=>{if(!p.svi)psEval(p)});
  const after=states();
  Object.keys(after).forEach(k=>{const[dev,name]=k.split("|"),a=after[k],b=before[k];if(a===b||b===undefined)return;const d=D[dev];
    if(a==="admin"){sys(d,`%LINK-5-CHANGED: Interface ${name}, changed state to administratively down`);if(b==="up")sys(d,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to down`)}
    else if(a==="up"){sys(d,`%LINK-${b==="admin"?"5-CHANGED":"3-UPDOWN"}: Interface ${name}, changed state to up`);sys(d,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to up`)}
    else if(b==="up"){sys(d,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to down`);sys(d,`%LINK-3-UPDOWN: Interface ${name}, changed state to down`)}
    else if(b==="admin"&&a==="down")sys(d,`%LINK-3-UPDOWN: Interface ${name}, changed state to down`)});
  const ou=ospfUp(),eu=eigrpUp(),pid=D.R1.ospf?D.R1.ospf.pid:1;
  if(ou!==RT.adj.ospf)sys(D.R1,ou?`%OSPF-5-ADJCHG: Process ${pid}, Nbr 2.2.2.2 on GigabitEthernet0/1 from LOADING to FULL, Loading Done`:`%OSPF-5-ADJCHG: Process ${pid}, Nbr 2.2.2.2 on GigabitEthernet0/1 from FULL to DOWN, Neighbor Down: Interface down or detached`);
  if(eu!==RT.adj.eigrp)sys(D.R1,`%DUAL-5-NBRCHANGE: EIGRP-IPv4 100: Neighbor 10.0.0.2 (GigabitEthernet0/1) is ${eu?"up: new adjacency":"down: interface down"}`);
  RT.adj.ospf=ou;RT.adj.eigrp=eu;if(eu)lab("eigrp");
  const sw=D.SW1,f2=ifc(sw,"FastEthernet0/2");if(sw.vlans[10]&&/^users$/i.test(sw.vlans[10])&&f2.mode==="access"&&f2.vlan===10)lab("vlan");
}

/* ---------------- show commands ---------------- */
function ipIntBrief(d){o("Interface              IP-Address      OK? Method Status                Protocol");
  d.ifs.forEach(i=>{const s=opState(d,i),up=s==="up",st=s==="admin"?"administratively down":up?"up":"down";
    o(pad(i.name,23)+pad(i.ip!=null?n2ip(i.ip):"unassigned",16)+"YES "+pad(i.ip!=null?(i.dhcp?"DHCP":"manual"):"unset",7)+pad(st,22)+(up?"up":"down"))})}
function v6Brief(d){d.ifs.forEach(i=>{const s=opState(d,i);o(pad(i.name,23)+`[${s==="admin"?"administratively down":s}/${s==="up"?"up":"down"}]`);
  if(i.v6on||i.v6.length){o("    "+v6s(i.v6ll!=null?i.v6ll:llFor(d,i)));i.v6.forEach(x=>o("    "+v6s(x.a)))}else o("    unassigned")})}
const llFor=(d,i)=>{const mac=(d.id==="R1"?MAC.R1:MAC.SW1).replace(/\./g,"");const b=BigInt("0x"+mac),e=((b>>24n)<<40n)|(0xfffen<<24n)|(b&0xffffffn);return(0xfe80n<<112n)|(e^(2n<<56n))};
function cfg(d,startup){
  const L=["!","version 15.2",(d.stamps?"":"no ")+"service timestamps log datetime msec",(d.stamps?"":"no ")+"service timestamps debug datetime msec",(d.pwenc?"":"no ")+"service password-encryption","!","hostname "+d.host,"!"];
  if(d.secret)L.push("enable secret 5 "+t5(d.secret));if(d.epw)L.push("enable password "+(d.pwenc?"7 "+t7(d.epw):d.epw));if(d.secret||d.epw)L.push("!");
  if(d.kind==="router"){d.dhcp.excl.forEach(([a,b])=>L.push(`ip dhcp excluded-address ${n2ip(a)}${b!==a?" "+n2ip(b):""}`));if(d.dhcp.excl.length)L.push("!");
    Object.entries(d.dhcp.pools).forEach(([n,p])=>{L.push("ip dhcp pool "+n);if(p.net!=null)L.push(` network ${n2ip(p.net)} ${n2ip(p.mask)}`);if(p.gw!=null)L.push(" default-router "+n2ip(p.gw));
      if(p.dns!=null)L.push(" dns-server "+n2ip(p.dns));if(p.domain)L.push(" domain-name "+p.domain);if(p.lease!=null)L.push(" lease "+p.lease);L.push("!")})}
  if(d.tz)L.push(`clock timezone ${d.tz.name} ${d.tz.off}`);
  if(!d.lookup)L.push("no ip domain-lookup");if(d.domain)L.push("ip domain-name "+d.domain);if(d.kind==="router"&&d.v6routing)L.push("ipv6 unicast-routing");L.push("!");
  Object.entries(d.users).forEach(([u,x])=>L.push(`username ${u}${x.priv!=null?" privilege "+x.priv:""} ${x.secret?"secret 5 "+t5(x.pw):"password "+(d.pwenc?"7 "+t7(x.pw):x.pw)}`));if(Object.keys(d.users).length)L.push("!");
  if(d.sshv==="2.0")L.push("ip ssh version 2","!");
  if(!d.cdp)L.push("no cdp run");if(d.lldp)L.push("lldp run");
  if(d.kind==="switch"){L.push("spanning-tree mode "+d.stp.mode);if(d.stp.pfDefault)L.push("spanning-tree portfast default");if(d.stp.bpduDefault)L.push("spanning-tree portfast bpduguard default");
    Object.entries(d.stp.pri).forEach(([v,p])=>L.push(`spanning-tree vlan ${v} priority ${p}`));L.push("!")}
  d.ifs.forEach(i=>{L.push("interface "+i.name);if(i.desc)L.push(" description "+i.desc);
    if(d.kind==="switch"&&!i.svi){
      if(i.mode==="trunk"){if(i.native!==1)L.push(" switchport trunk native vlan "+i.native);if(i.allowed!=null)L.push(" switchport trunk allowed vlan "+(i.allowed||"none"));L.push(" switchport mode trunk")}
      else{if(i.vlan!==1)L.push(" switchport access vlan "+i.vlan);if(i.mode!=="dynamic auto")L.push(" switchport mode "+i.mode)}
      if(i.nonego)L.push(" switchport nonegotiate");if(i.voice!=null)L.push(" switchport voice vlan "+i.voice);
      const ps=i.ps;if(ps.on){L.push(" switchport port-security");if(ps.max!==1)L.push(" switchport port-security maximum "+ps.max);if(ps.violation!=="shutdown")L.push(" switchport port-security violation "+ps.violation);
        if(ps.sticky)L.push(" switchport port-security mac-address sticky");ps.macs.forEach(m=>{if(m.sticky)L.push(" switchport port-security mac-address sticky "+m.mac);else if(!m.dyn)L.push(" switchport port-security mac-address "+m.mac)})}
      if(i.portfast)L.push(" spanning-tree portfast");if(i.bpduguard)L.push(" spanning-tree bpduguard enable")}
    else{if(i.enc)L.push(` encapsulation dot1Q ${i.enc.vlan}${i.enc.native?" native":""}`);
      L.push(i.ip!=null?` ip address ${n2ip(i.ip)} ${n2ip(i.mask)}`:" no ip address");
      if(i.helper!=null)L.push(" ip helper-address "+n2ip(i.helper));if(i.acl.in!=null)L.push(` ip access-group ${i.acl.in} in`);if(i.acl.out!=null)L.push(` ip access-group ${i.acl.out} out`);
      if(i.nat)L.push(" ip nat "+i.nat);if(i.ospf.hello!==10)L.push(" ip ospf hello-interval "+i.ospf.hello);if(i.ospf.dead)L.push(" ip ospf dead-interval "+i.ospf.dead);
      if(i.ospf.cost!=null)L.push(" ip ospf cost "+i.ospf.cost);if(i.ospf.pri!==1)L.push(" ip ospf priority "+i.ospf.pri);if(i.ospf.area!=null)L.push(` ip ospf ${d.ospf?d.ospf.pid:1} area ${i.ospf.area}`);
      if(i.v6on)L.push(" ipv6 enable");if(i.v6ll!=null)L.push(` ipv6 address ${v6s(i.v6ll)} link-local`);i.v6.forEach(x=>L.push(` ipv6 address ${v6s(x.a)}/${x.len}`))}
    if(!i.cdp)L.push(" no cdp enable");if(i.bw)L.push(" bandwidth "+i.bw);if(i.duplex&&i.duplex!=="auto")L.push(" duplex "+i.duplex);if(i.speed&&i.speed!=="auto")L.push(" speed "+i.speed);
    if(i.shut)L.push(" shutdown");L.push("!")});
  if(d.kind==="router"){const o2=d.ospf;if(o2){L.push("router ospf "+o2.pid);if(o2.rid)L.push(" router-id "+o2.rid);if(o2.passiveDefault){L.push(" passive-interface default");o2.active.forEach(n=>L.push(" no passive-interface "+n))}else o2.passive.forEach(n=>L.push(" passive-interface "+n));
      o2.nets.forEach(s=>L.push(` network ${n2ip(s.net)} ${n2ip(s.wild)} area ${s.area}`));if(o2.defOrig)L.push(" default-information originate"+(o2.defAlways?" always":""));L.push("!")}
    const e=d.eigrp;if(e){L.push("router eigrp "+e.asn);if(e.rid)L.push(" eigrp router-id "+e.rid);e.passive.forEach(n=>L.push(" passive-interface "+n));e.nets.forEach(s=>L.push(` network ${n2ip(s.net)}${s.wild!=null?" "+n2ip(s.wild):""}`));if(!e.autosum)L.push(" no auto-summary");L.push("!")}
    if(d.natRule)L.push(`ip nat inside source list ${d.natRule.acl} interface ${d.natRule.ifn} overload`);
    L.push("ip classless");d.routes.forEach(r=>L.push(`ip route ${n2ip(r.net)} ${n2ip(r.mask)} ${r.nh!=null?n2ip(r.nh):r.ifn}${r.ad!==1?" "+r.ad:""}`));L.push("!")}
  else{if(d.gw!=null)L.push("ip default-gateway "+n2ip(d.gw));L.push("!")}
  Object.entries(d.acls).forEach(([n,a])=>{if(/^\d+$/.test(n))a.entries.forEach(e=>L.push(`access-list ${n}${aclCfg(e,a.type)}`));else{L.push(`ip access-list ${a.type==="std"?"standard":"extended"} ${n}`);a.entries.forEach(e=>L.push(aclCfg(e,a.type)))}});
  if(Object.keys(d.acls).length)L.push("!");
  if(d.kind==="router"){d.v6routes.forEach(r=>L.push(`ipv6 route ${v6s(r.a)}/${r.len} ${v6s(r.nh)}`));if(d.v6routes.length)L.push("!")}
  if(d.motd)L.push("banner motd ^C"+d.motd+"^C","!");
  d.logHosts.forEach(h=>L.push("logging "+n2ip(h)));d.ntp.forEach(n=>L.push("ntp server "+n2ip(n)));if(d.logHosts.length||d.ntp.length)L.push("!");
  const pw=p=>" password "+(d.pwenc?"7 "+t7(p):p),line=(name,x)=>{L.push(name);if(x.timeout)L.push(" exec-timeout "+x.timeout);if(x.acl!=null&&x.acl!==undefined)L.push(` access-class ${x.acl} in`);
    if(x.pw)L.push(pw(x.pw));if(x.sync)L.push(" logging synchronous");if(x.login==="line")L.push(" login");if(x.login==="local")L.push(" login local");if(x.transport)L.push(" transport input "+x.transport)};
  line("line con 0",d.lines.con);line("line vty 0 4",d.lines.vty);L.push("!","end");
  const body=L.join("\n");return startup?["Using "+body.length+" out of 262136 bytes",...L]:["Building configuration...","","Current configuration : "+body.length+" bytes",...L];
}
function ifSection(lines,name){const out=[];let on=false;for(const l of lines){if(/^interface /.test(l))on=l==="interface "+name;if(on){out.push(l);if(l==="!")break}}return out}
function showRoute(d,filter){
  if(d.kind==="switch"){o(d.gw!=null?"Default gateway is "+n2ip(d.gw):"Default gateway is not set");o("");o("Host               Gateway           Last Use    Total Uses  Interface");o("ICMP redirect cache is empty");return}
  oo(["Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP","       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area","       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2","       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP","       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area","       * - candidate default, U - per-user static route, o - ODR","       P - periodic downloaded static route",""]);
  const R=r1Routes(),best=new Map();R.forEach(r=>{const k=r.net+"/"+r.mask;if(!best.has(k)||r.ad<best.get(k).ad)best.set(k,r)});
  const dflt=best.get("0/0");o(dflt?`Gateway of last resort is ${dflt.nh!=null?n2ip(dflt.nh):"0.0.0.0"} to network 0.0.0.0`:"Gateway of last resort is not set");o("");
  const up=Math.floor((Date.now()-T0)/1000),age=`${lpad(Math.floor(up/3600),2).replace(" ","0")}:${String(Math.floor(up/60)%60).padStart(2,"0")}:${String(up%60).padStart(2,"0")}`;
  const want={connected:["C","L"],static:["S","S*"],ospf:["O"],eigrp:["D"]}[filter];
  [...best.values()].filter(r=>!want||want.includes(r.code)).sort((a,b)=>a.net-b.net||mlen(a.mask)-mlen(b.mask)).forEach(r=>{
    const p=`${n2ip(r.net)}/${mlen(r.mask)}`;
    if(r.code==="C"||r.code==="L")o(`${pad(r.code,9)}${p} is directly connected, ${r.iface.name}`);
    else if(r.code.startsWith("S"))o(`${pad(r.code,9)}${p} [${r.ad}/0] ${r.nh!=null?"via "+n2ip(r.nh):"is directly connected, "+r.iface.name}`);
    else o(`${pad(r.code,9)}${p} [${r.ad}/${r.metric}] via ${n2ip(r.nh)}, ${age}, ${r.iface.name}`)});
}
function routeDetail(d,ip){if(d.kind!=="router")return showRoute(d);const R=r1Routes(),b=bestFor(ip,R);if(!b)return o("% Network not in table");
  const src={C:"connected",L:"connected",S:"static","S*":"static",O:`"ospf ${d.ospf?d.ospf.pid:1}"`,D:`"eigrp ${d.eigrp?d.eigrp.asn:100}"`}[b.code];
  oo([`Routing entry for ${n2ip(b.net)}/${mlen(b.mask)}`,`  Known via ${src}, distance ${b.ad}, metric ${b.metric||0}${b.code==="C"||b.code==="L"?" (connected, via interface)":""}`,"  Routing Descriptor Blocks:",
    `  * ${b.nh!=null?n2ip(b.nh)+", from "+(b.code==="O"?"2.2.2.2":n2ip(b.nh))+", via "+b.iface.name:"directly connected, via "+b.iface.name}`,`      Route metric is ${b.metric||0}, traffic share count is 1`]);
  const lose=R.filter(r=>r!==b&&r.net===b.net&&r.mask===b.mask);if(lose.length)o(`  Also learned, not installed: ${lose.map(r=>r.code+" (distance "+r.ad+")").join(", ")}`)}
function showV6Route(d){oo(["IPv6 Routing Table - default - "+(1+d.ifs.reduce((n,i)=>n+i.v6.length*2,0)+d.v6routes.length)+" entries","Codes: C - Connected, L - Local, S - Static, U - Per-user Static route","       O - OSPF Intra, OI - OSPF Inter, D - EIGRP, ND - ND Default","",]);
  d.ifs.forEach(i=>{if(!linkUp(d,i))return;i.v6.forEach(x=>{o(`C   ${v6s(v6net(x.a,x.len))}/${x.len} [0/0]`);o(`     via ${i.name}, directly connected`);o(`L   ${v6s(x.a)}/128 [0/0]`);o(`     via ${i.name}, receive`)})});
  d.v6routes.forEach(r=>{o(`S   ${v6s(r.a)}/${r.len} [1/0]`);o(`     via ${v6s(r.nh)}`)});o("L   FF00::/8 [0/0]");o("     via Null0, receive")}
function showVlan(d,only){o("VLAN Name                             Status    Ports");o("---- -------------------------------- --------- -------------------------------");
  Object.keys(d.vlans).map(Number).sort((a,b)=>a-b).filter(v=>only==null||v===only).forEach(v=>{const ports=d.ifs.filter(p=>!p.svi&&!isTrunk(p)&&p.vlan===v).map(p=>short(p.name));
    const ch=[];for(let k=0;k<ports.length;k+=4)ch.push(ports.slice(k,k+4).join(", "));o(pad(v,5)+pad(d.vlans[v],33)+pad("active",10)+(ch[0]||""));ch.slice(1).forEach(c=>o(" ".repeat(48)+c))});
  if(only==null)[["1002","fddi-default"],["1003","token-ring-default"],["1004","fddinet-default"],["1005","trnet-default"]].forEach(([v,n])=>o(pad(v,5)+pad(n,33)+"active"));
  else if(!d.vlans[only]){say.length-=2;o(`VLAN id ${only} not found in current VLAN database`)}}
function portStatus(p){return p.shut?"disabled":p.errdis?"err-disabled":portPhys(p)?"connected":"notconnect"}
function showStatus(d){o("Port      Name               Status       Vlan       Duplex  Speed Type");
  d.ifs.filter(p=>!p.svi).forEach(p=>{const st=portStatus(p),u=st==="connected";
    o(pad(short(p.name),10)+pad(p.desc.slice(0,18),19)+pad(st,13)+pad(isTrunk(p)?"trunk":p.vlan,11)+pad(p.duplex!=="auto"?p.duplex:u?"a-full":"auto",8)+pad(p.speed!=="auto"?p.speed:u?(p.name.startsWith("Fast")?"a-100":"a-1000"):"auto",6)+(p.name.startsWith("Fast")?"10/100BaseTX":"10/100/1000BaseTX"))})}
function showTrunk(d){const t=d.ifs.filter(p=>!p.svi&&isTrunk(p));if(!t.length)return;
  o("Port        Mode             Encapsulation  Status        Native vlan");t.forEach(p=>o(pad(short(p.name),12)+pad(p.nonego?"on":"on",17)+pad("802.1q",15)+pad(portFwd(p)?"trunking":"not-trunking",14)+p.native));
  const allowed=p=>p.allowed==null?"1-4094":p.allowed||"none",act=p=>{const s=vlanList(p.allowed);return Object.keys(d.vlans).map(Number).filter(v=>!s||s.has(v)).join(",")||"none"};
  o("");o("Port        Vlans allowed on trunk");t.forEach(p=>o(pad(short(p.name),12)+allowed(p)));
  o("");o("Port        Vlans allowed and active in management domain");t.forEach(p=>o(pad(short(p.name),12)+act(p)));
  o("");o("Port        Vlans in spanning tree forwarding state and not pruned");t.forEach(p=>o(pad(short(p.name),12)+(portFwd(p)?act(p):"none")))}
function macRows(d){const rows=[];d.ifs.forEach(p=>{if(p.svi||!portFwd(p))return;const m=portMac(p);
  if(p.name==="FastEthernet0/1"){const vs=new Set();D.R1.ifs.forEach(i=>{const v=segVlan(i);if(v!=null)vs.add(v)});const hv=hostVlan(p);if(hv!=null)vs.add(hv);vs.forEach(v=>rows.push([v,m,"DYNAMIC",p]))}
  else{const v=hostVlan(p);if(v!=null)rows.push([v,m,p.ps.on&&p.ps.macs.some(x=>x.mac===m&&!x.dyn)?"STATIC":"DYNAMIC",p])}});return rows.sort((a,b)=>a[0]-b[0])}
function showMac(d,arg){oo(["          Mac Address Table","-------------------------------------------","","Vlan    Mac Address       Type        Ports","----    -----------       --------    -----"]);
  let rows=macRows(d);if(arg){const p=resolveIf(d,arg.replace(/^interface\s*/i,""));if(arg.toLowerCase().startsWith("int")&&p)rows=rows.filter(r=>r[3]===p);if(/^dyn/i.test(arg))rows=rows.filter(r=>r[2]==="DYNAMIC");if(/^static/i.test(arg))rows=rows.filter(r=>r[2]==="STATIC")}
  rows.forEach(r=>o(pad(lpad(r[0],4),8)+pad(r[1],18)+pad(r[2],12)+short(r[3].name)));o(`Total Mac Addresses for this criterion: ${rows.length}`)}
function cdpRows(d){const rows=[];if(!d.cdp)return rows;
  if(d.kind==="router"){const a=g0(),f1=ifc(D.SW1,"FastEthernet0/1");if(linkUp(d,a)&&a.cdp&&D.SW1.cdp&&f1.cdp&&portFwd(f1))rows.push({id:D.SW1.host,local:a.name,cap:"S I",plat:"WS-C2960",port:"FastEthernet0/1",ip:(D.SW1.ifs.find(i=>i.svi&&i.ip!=null)||{}).ip});
    const b=g1();if(linkUp(d,b)&&b.cdp)rows.push({id:"R2",local:b.name,cap:"R S I",plat:"ISR4331",port:"GigabitEthernet0/0",ip:R2.ip})}
  else{const f1=ifc(d,"FastEthernet0/1"),a=g0();if(portFwd(f1)&&f1.cdp&&D.R1.cdp&&a.cdp)rows.push({id:D.R1.host,local:f1.name,cap:"R S I",plat:"C2911",port:"GigabitEthernet0/0",ip:a.ip})}
  return rows}
const cdpName=n=>n.replace("GigabitEthernet","Gig ").replace("FastEthernet","Fas ");
function showCdp(d,detail){if(!d.cdp)return o("% CDP is not enabled");const rows=cdpRows(d);
  if(detail){rows.forEach(r=>oo(["-------------------------",`Device ID: ${r.id}`,"Entry address(es): ",r.ip!=null?`  IP address: ${n2ip(r.ip)}`:"",`Platform: cisco ${r.plat},  Capabilities: ${r.cap==="S I"?"Switch IGMP":"Router Source-Route-Bridge Switch IGMP"}`,
    `Interface: ${r.local},  Port ID (outgoing port): ${r.port}`,"Holdtime : 151 sec","","Version :","Cisco IOS Software, Version 15.2 (simulated)",""].filter(x=>x!==""||true)));return}
  oo(["Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge","                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone","","Device ID        Local Intrfce   Holdtme    Capability   Platform    Port ID"]);
  rows.forEach(r=>o(pad(r.id,17)+pad(cdpName(r.local).replace(/(\d)\/(\d)$/,"$1/$2"),16)+pad("151",11)+pad(r.cap,13)+pad(r.plat.replace("WS-C",""),12)+cdpName(r.port)));
  o("");o(`Total cdp entries displayed : ${rows.length}`)}
function showLldp(d){if(!d.lldp)return o("% LLDP is not enabled");oo(["Capability codes:","    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device","    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other","","Device ID           Local Intf     Hold-time  Capability      Port ID"]);
  let n=0;const other=d.id==="R1"?D.SW1:D.R1;
  if(other.lldp&&(d.id==="R1"?linkUp(d,g0())&&portFwd(ifc(D.SW1,"FastEthernet0/1")):portFwd(ifc(d,"FastEthernet0/1"))&&linkUp(D.R1,g0()))){o(pad(other.host,20)+pad(d.id==="R1"?"Gi0/0":"Fa0/1",15)+pad("120",11)+pad(d.id==="R1"?"B":"R",16)+(d.id==="R1"?"Fa0/1":"Gi0/0"));n++}
  if(d.id==="R1"&&linkUp(d,g1())){o(pad("R2",20)+pad("Gi0/1",15)+pad("120",11)+pad("R",16)+"Gi0/0");n++}
  o("");o(`Total entries displayed: ${n}`)}
function showOspfNbr(d){if(d.kind!=="router"||!d.ospf)return;if(!ospfUp())return;
  o("Neighbor ID     Pri   State           Dead Time   Address         Interface");o("2.2.2.2           1   FULL/DR         00:00:3"+(1+Math.floor(Math.random()*9))+"    10.0.0.2        GigabitEthernet0/1")}
function showOspfIf(d,brief,which){const o2=d.ospf;if(!o2)return;
  const list=d.ifs.filter(i=>i.ip!=null&&ospfCovers(i)!=null&&(!which||i===which));
  if(brief){o("Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C");
    list.forEach(i=>{const nb=i===g1()&&ospfUp();o(pad(short(i.name),13)+pad(o2.pid,6)+pad(ospfCovers(i),16)+pad(`${n2ip(i.ip)}/${mlen(i.mask)}`,19)+pad(i.ospf.cost||1,6)+pad(!linkUp(d,i)?"DOWN":i.name.startsWith("Loop")?"LOOP":i===g1()?(nb?"BDR":"DR"):"DR",6)+(nb?"1/1":"0/0"))});return}
  list.forEach(i=>{const nb=i===g1()&&ospfUp(),dead=i.ospf.dead||i.ospf.hello*4;oo([`${i.name} is ${linkUp(d,i)?"up":"down"}, line protocol is ${linkUp(d,i)?"up":"down"}`,`  Internet Address ${n2ip(i.ip)}/${mlen(i.mask)}, Area ${ospfCovers(i)}, Attached via Network Statement`,
    `  Process ID ${o2.pid}, Router ID ${rid()}, Network Type ${i.name.startsWith("Loop")?"LOOPBACK":"BROADCAST"}, Cost: ${i.ospf.cost||1}`,`  Transmit Delay is 1 sec, State ${nb?"BDR":"DR"}, Priority ${i.ospf.pri}`,
    nb?"  Designated Router (ID) 2.2.2.2, Interface address 10.0.0.2":`  Designated Router (ID) ${rid()}, Interface address ${n2ip(i.ip)}`,
    `  Timer intervals configured, Hello ${i.ospf.hello}, Dead ${dead}, Wait ${dead}, Retransmit 5`,passive(o2,i)?"  No Hellos (Passive interface)":`    Hello due in 00:00:0${1+Math.floor(Math.random()*8)}`,`  Neighbor Count is ${nb?1:0}, Adjacent neighbor count is ${nb?1:0}`,nb?"    Adjacent with neighbor 2.2.2.2  (Designated Router)":""].filter(Boolean))})}
function showProtocols(d){if(d.kind!=="router")return o("*** IP Routing is NLRI-unaware (switch) ***");const o2=d.ospf,e=d.eigrp;
  if(o2){oo([`Routing Protocol is "ospf ${o2.pid}"`,"  Outgoing update filter list for all interfaces is not set","  Incoming update filter list for all interfaces is not set",`  Router ID ${rid()||"0.0.0.0"}`,"  Number of areas in this router is 1. 1 normal 0 stub 0 nssa","  Maximum path: 4","  Routing for Networks:"]);
    o2.nets.forEach(s=>o(`    ${n2ip(s.net)} ${n2ip(s.wild)} area ${s.area}`));const ps=d.ifs.filter(i=>passive(o2,i)).map(i=>i.name);if(ps.length){o("  Passive Interface(s):");ps.forEach(n=>o("    "+n))}
    o("  Routing Information Sources:");o("    Gateway         Distance      Last Update");if(ospfUp())o("    2.2.2.2              110      00:00:12");o("  Distance: (default is 110)");o("")}
  if(e){oo([`Routing Protocol is "eigrp ${e.asn}"`,"  Outgoing update filter list for all interfaces is not set","  Default networks flagged in outgoing updates","  EIGRP-IPv4 Protocol for AS("+e.asn+")","    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0",`    Router-ID: ${e.rid||rid()||"0.0.0.0"}`,"  Automatic Summarization: "+(e.autosum?"enabled":"disabled"),"  Maximum path: 4","  Routing for Networks:"]);
    e.nets.forEach(s=>o(`    ${n2ip(s.net)}${s.wild!=null?"/"+mlen(~s.wild>>>0):""}`));o("  Routing Information Sources:");o("    Gateway         Distance      Last Update");if(eigrpUp())o("    10.0.0.2              90      00:00:08");o("  Distance: internal 90 external 170")}
  if(!o2&&!e)o("*** IP Routing is NSF aware ***")}
function showIntf(d,i){const s=opState(d,i),up=s==="up",isSw=d.kind==="switch"&&!i.svi,c=RT.ctr.get(d.id+"/"+i.name)||{in:0,out:0};
  const mac=i.svi?MAC.SW1:isSw?MAC.SW1.replace(/..$/,(+(i.name.match(/(\d+)$/)||[0,1])[1]).toString(16).padStart(2,"0")):i===g1()?MAC.R1b:MAC.R1;
  oo([`${i.name} is ${s==="admin"?"administratively down":up?"up":"down"}, line protocol is ${up?"up":"down"}${isSw?` (${portStatus(i)})`:""}`,
    `  Hardware is ${i.svi?"EtherSVI":i.name.startsWith("Loop")?"Loopback":i.name.startsWith("Fast")?"Lance":"CN Gigabit Ethernet"}, address is ${mac} (bia ${mac})`]);
  if(i.desc)o("  Description: "+i.desc);if(!isSw&&i.ip!=null)o(`  Internet address is ${n2ip(i.ip)}/${mlen(i.mask)}`);
  const fast=i.name.startsWith("Fast"),bw=i.bw||(i.svi?100000:fast?100000:i.name.startsWith("Loop")?8000000:1000000);
  oo([`  MTU 1500 bytes, BW ${bw} Kbit/sec, DLY ${fast?100:10} usec,`,"     reliability 255/255, txload 1/255, rxload 1/255",i.enc?`  Encapsulation 802.1Q Virtual LAN, Vlan ID  ${i.enc.vlan}.`:"  Encapsulation ARPA, loopback not set","  Keepalive set (10 sec)"]);
  if(!i.svi&&!i.name.startsWith("Loop")&&!isSub(i))o(`  ${up?(i.duplex!=="auto"?i.duplex[0].toUpperCase()+i.duplex.slice(1):"Full")+"-duplex, "+(i.speed!=="auto"?i.speed:fast?"100":"1000")+"Mb/s":"Auto-duplex, Auto Speed"}, media type is RJ45`);
  oo(["  ARP type: ARPA, ARP Timeout 04:00:00",`  Last input 00:00:0${up?1:9}, output 00:00:0${up?2:9}, output hang never`,"  Last clearing of \"show interface\" counters never","  Input queue: 0/75/0/0 (size/max/drops/flushes); Total output drops: 0",
    "  5 minute input rate 0 bits/sec, 0 packets/sec","  5 minute output rate 0 bits/sec, 0 packets/sec",`     ${c.in} packets input, ${c.in*114} bytes, 0 no buffer`,"     Received 0 broadcasts, 0 runts, 0 giants, 0 throttles","     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored",
    `     ${c.out} packets output, ${c.out*114} bytes, 0 underruns`,"     0 output errors, 0 collisions, 1 interface resets"])}
function showSwitchport(d,p){const st=v=>`${v} (${d.vlans[v]||"Inactive"})`;
  oo([`Name: ${short(p.name)}`,"Switchport: Enabled",`Administrative Mode: ${p.mode==="access"?"static access":p.mode}`,`Operational Mode: ${isTrunk(p)?"trunk":p.mode==="access"?"static access":portFwd(p)?"static access":"down"}`,
    "Administrative Trunking Encapsulation: dot1q",`Operational Trunking Encapsulation: ${isTrunk(p)?"dot1q":"native"}`,`Negotiation of Trunking: ${p.nonego||p.mode==="access"?"Off":"On"}`,
    `Access Mode VLAN: ${st(p.vlan)}`,`Trunking Native Mode VLAN: ${st(p.native)}`,`Voice VLAN: ${p.voice!=null?p.voice:"none"}`,"Administrative private-vlan host-association: none","Operational private-vlan: none",
    `Trunking VLANs Enabled: ${p.allowed==null?"ALL":p.allowed||"NONE"}`,"Pruning VLANs Enabled: 2-1001","Capture Mode Disabled","Capture VLANs Allowed: ALL","Protected: false","Unknown unicast blocked: disabled","Unknown multicast blocked: disabled","Appliance trust: none"])}
function showPortSec(d,p,addr){
  if(addr){oo(["               Secure Mac Address Table","-----------------------------------------------------------------------------","Vlan    Mac Address       Type                          Ports   Remaining Age","                                                                   (mins)","----    -----------       ----                          -----   -------------"]);
    let n=0;d.ifs.forEach(x=>{if(x.svi||!x.ps.on)return;x.ps.macs.forEach(m=>{o(pad(lpad(x.vlan,4),8)+pad(m.mac,18)+pad(m.sticky?"SecureSticky":m.dyn?"SecureDynamic":"SecureConfigured",30)+pad(short(x.name),8)+"  -");n++})});
    o("-----------------------------------------------------------------------------");o(`Total Addresses in System (excluding one mac per port)     : ${Math.max(0,n-1)}`);o("Max Addresses limit in System (excluding one mac per port) : 8192");return}
  if(p){const ps=p.ps,last=ps.macs.length?ps.macs[ps.macs.length-1].mac:"0000.0000.0000";
    oo([`Port Security              : ${ps.on?"Enabled":"Disabled"}`,`Port Status                : ${!ps.on?"Secure-down":p.errdis?"Secure-shutdown":portPhys(p)?"Secure-up":"Secure-down"}`,`Violation Mode             : ${ps.violation[0].toUpperCase()+ps.violation.slice(1)}`,"Aging Time                 : 0 mins","Aging Type                 : Absolute","SecureStatic Address Aging : Disabled",
      `Maximum MAC Addresses      : ${ps.max}`,`Total MAC Addresses        : ${ps.macs.length}`,`Configured MAC Addresses   : ${ps.macs.filter(m=>!m.dyn&&!m.sticky).length}`,`Sticky MAC Addresses       : ${ps.macs.filter(m=>m.sticky).length}`,`Last Source Address:Vlan   : ${last}:${p.vlan}`,`Security Violation Count   : ${ps.count}`]);return}
  oo(["Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action","                (Count)       (Count)          (Count)","---------------------------------------------------------------------------"]);
  d.ifs.forEach(x=>{if(!x.svi&&x.ps.on)o(lpad(short(x.name),11)+lpad(x.ps.max,15)+lpad(x.ps.macs.length,13)+lpad(x.ps.count,19)+"         "+x.ps.violation[0].toUpperCase()+x.ps.violation.slice(1))});
  o("---------------------------------------------------------------------------")}
function showStp(d,only){const rapid=d.stp.mode==="rapid-pvst";let any=false;
  Object.keys(d.vlans).map(Number).sort((a,b)=>a-b).filter(v=>only==null||v===only).forEach(v=>{
    const ports=d.ifs.filter(p=>!p.svi&&portFwd(p)&&(isTrunk(p)?trunkAllows(p,v):p.vlan===v));if(!ports.length)return;any=true;
    const pri=(d.stp.pri[v]!=null?+d.stp.pri[v]:32768)+v;
    oo([`VLAN${String(v).padStart(4,"0")}`,`  Spanning tree enabled protocol ${rapid?"rstp":"ieee"}`,`  Root ID    Priority    ${pri}`,`             Address     ${MAC.SW1.toUpperCase()}`,"             This bridge is the root","             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec","",
      `  Bridge ID  Priority    ${pri}  (priority ${pri-v} sys-id-ext ${v})`,`             Address     ${MAC.SW1.toUpperCase()}`,"             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec","             Aging Time  20","",
      "Interface        Role Sts Cost      Prio.Nbr Type","---------------- ---- --- --------- -------- --------------------------------"]);
    ports.forEach(p=>{const n=+(p.name.match(/(\d+)$/)||[0,1])[1]+(p.name.startsWith("Gig")?24:0);o(pad(short(p.name),17)+"Desg FWD "+pad(p.name.startsWith("Fast")?19:4,10)+pad("128."+n,9)+"P2p"+((p.portfast||d.stp.pfDefault&&!isTrunk(p))?" Edge":""))});o("")});
  if(!any)o(only!=null?`No spanning tree instance exists for VLAN ${only}.`:"No spanning tree instances exist.")}
function showDhcp(d,what){if(d.kind!=="router")return o("% DHCP server is not supported on this switch");const l=pc2Lease();
  if(what==="binding"){oo(["Bindings from all pools not associated with VRF:","IP address          Client-ID/              Lease expiration        Type","                    Hardware address/","                    User name"]);
    if(l){const exp=new Date(Date.now()+864e5),pl=d.dhcp.pools[l.pool];const lease=pl&&pl.lease!=null?+pl.lease:1;exp.setTime(Date.now()+lease*864e5);
      o(pad(n2ip(l.ip),20)+pad("0100."+MAC.PC2.replace(/\./g,"").replace(/(....)(....)(....)/,"$1.$2.$3").slice(0,14),24)+pad(`${MON[exp.getUTCMonth()]} ${String(exp.getUTCDate()).padStart(2,"0")} ${exp.getUTCFullYear()} 12:00 AM`,24)+"Automatic")}return}
  Object.entries(d.dhcp.pools).forEach(([n,p])=>{const size=p.mask!=null?Math.max(0,(2**(32-mlen(p.mask)))-2):0,leased=l&&l.pool===n?1:0;
    oo(["",`Pool ${n} :`," Utilization mark (high/low)    : 100 / 0",` Subnet size (first/next)       : 0 / 0`,` Total addresses                : ${size}`,` Leased addresses               : ${leased}`," Pending event                  : none",` ${p.net!=null?1:0} subnet is currently in the pool :`," Current index        IP address range                    Leased addresses"]);
    if(p.net!=null)o(` ${pad(n2ip(p.net+1+leased),21)}${pad(n2ip(p.net+1)+"     - "+n2ip((p.net|(~p.mask>>>0))-1>>>0),36)}${leased}`)})}
function showNat(d,stats){if(d.kind!=="router")return;
  if(stats){const ins=d.ifs.filter(i=>i.nat==="inside").map(i=>i.name),out=d.ifs.filter(i=>i.nat==="outside").map(i=>i.name);
    oo([`Total active translations: ${RT.nat.length} (0 static, ${RT.nat.length} dynamic; ${RT.nat.length} extended)`,"Outside interfaces:",...out.map(n=>"  "+n),"Inside interfaces:",...ins.map(n=>"  "+n),`Hits: ${RT.natHits}  Misses: ${RT.natMiss}`,"CEF Translated packets: 0, CEF Punted packets: 0","Expired translations: 0","Dynamic mappings:"]);
    if(d.natRule)oo(["-- Inside Source",`[Id: 1] access-list ${d.natRule.acl} interface ${d.natRule.ifn} refcount ${RT.nat.length}`]);return}
  o("Pro  Inside global         Inside local          Outside local         Outside global");
  RT.nat.forEach(e=>{const p=e.port,a=`${n2ip(e.out)}:${p}`,b=`${n2ip(e.ins)}:${p}`,c=`${n2ip(e.peer)}:${p}`;o(pad(e.proto,5)+pad(a,22)+pad(b,22)+pad(c,22)+c)})}
function showAcl(d,which){Object.entries(d.acls).filter(([n])=>which==null||n===which).forEach(([n,a])=>{o(`${a.type==="std"?"Standard":"Extended"} IP access list ${n}`);
  let seq=0;a.entries.forEach(e=>{seq+=10;if(e.remark)return;o(`    ${e.seq||seq} ${aclText(e,a.type)}${e.hits?` (${e.hits} match${e.hits===1?"":"es"})`:""}`)})})}
function showIpIf(d,i){if(d.kind==="switch"&&!i.svi)return showIntf(d,i);const s=opState(d,i);
  oo([`${i.name} is ${s==="admin"?"administratively down":s}, line protocol is ${s==="up"?"up":"down"}`,i.ip!=null?`  Internet address is ${n2ip(i.ip)}/${mlen(i.mask)}`:"  Internet protocol processing disabled"]);
  if(i.ip==null)return;oo(["  Broadcast address is 255.255.255.255","  MTU is 1500 bytes",`  Helper address is ${i.helper!=null?n2ip(i.helper):"not set"}`,"  Directed broadcast forwarding is disabled",
    `  Outgoing access list is ${i.acl.out!=null?i.acl.out:"not set"}`,`  Inbound  access list is ${i.acl.in!=null?i.acl.in:"not set"}`,"  Proxy ARP is enabled","  Security level is default","  Split horizon is enabled","  ICMP redirects are always sent","  ICMP unreachables are always sent",
    `  IP fast switching is enabled`,`  Network address translation is ${i.nat?"enabled, interface in domain "+i.nat:"disabled"}`])}
function showArp(d){o("Protocol  Address          Age (min)  Hardware Addr   Type   Interface");
  const H=hosts(),rows=[];
  if(d.id==="R1"){d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)&&!i.name.startsWith("Loop"))rows.push([i.ip,"-",i===g1()?MAC.R1b:MAC.R1,i.name])});
    RT.arp.R1.forEach((t,ip)=>{const h=H.find(x=>x.ip===ip&&x.node!=="R1");const mac=ip===R2.ip?MAC.R2:h?h.mac:null;if(!mac)return;const out=ip===R2.ip?g1():D.R1.ifs.find(i=>i.ip!=null&&segVlan(i)===h.vlan&&inNet(ip,i.ip,i.mask));if(out)rows.push([ip,String(Math.floor((Date.now()-t)/60000)),mac,out.name])})}
  else{D.SW1.ifs.forEach(i=>{if(i.svi&&i.ip!=null&&sviUp(i))rows.push([i.ip,"-",MAC.SW1,i.name])});RT.arp.SW1.forEach((t,ip)=>{const h=H.find(x=>x.ip===ip&&x.node!=="SW1");if(h)rows.push([ip,String(Math.floor((Date.now()-t)/60000)),h.mac,"Vlan"+h.vlan])})}
  rows.sort((a,b)=>a[0]-b[0]).forEach(r=>o("Internet  "+pad(n2ip(r[0]),17)+lpad(r[1],9)+"   "+pad(r[2],16)+"ARPA   "+r[3]))}
const ntpSynced=d=>d.ntp.some(n=>probe(d.id,srcFor(d,n),n,{n:0,proto:"udp",port:123}).code==="!"&&(n===R2.ip||inNet(n,R2.lan,R2.lanMask)));
function showClock(d,detail){const t=clock(d),sync=d.kind==="router"&&ntpSynced(d);
  o(`${sync||d.clockSet?"":"*"}${t.toISOString().slice(11,23)} ${d.tz?d.tz.name:"UTC"} ${DAY[t.getUTCDay()]} ${MON[t.getUTCMonth()]} ${t.getUTCDate()} ${t.getUTCFullYear()}`);if(detail)o(sync?"Time source is NTP":d.clockSet?"Time source is user configuration":"No time source")}
function showNtp(d,assoc){const peer=d.ntp[0],sync=peer!=null&&d.kind==="router"&&ntpSynced(d);
  if(assoc){o("  address         ref clock       st   when   poll reach  delay  offset   disp");d.ntp.forEach(n=>o(`${sync&&n===peer?"*~":" ~"}${pad(n2ip(n),16)}${pad(sync?"127.127.1.1":".INIT.",16)}${lpad(sync?2:16,3)}${lpad(sync?17:"-",7)}${lpad(64,7)}${lpad(sync?377:0,6)}  1.204  -0.433  0.189`));o(" * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured");return}
  o(sync?`Clock is synchronized, stratum 3, reference is ${n2ip(peer)}`:"Clock is unsynchronized, stratum 16, no reference clock");o("nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**24");o(`reference time is ${sync?"E5A1C2F1.3B1A2C00":"00000000.00000000"} (${sync?"synchronised":"00:00:00.000 UTC Mon Jan 1 1900"})`)}
function showVersion(d){const up=Math.max(1,Math.round((Date.now()-T0)/60000));
  oo([`Cisco IOS Software, ${d.kind==="router"?"C2900 Software (C2900-UNIVERSALK9-M)":"C2960 Software (C2960-LANBASEK9-M)"}, Version 15.2(4)M, RELEASE SOFTWARE (simulated)`,"This is a teaching simulator in Joel's Quest Log, not a real Cisco device.","",
    "ROM: System Bootstrap, Version 15.2 (simulated)",`${d.host} uptime is ${up} minute${up>1?"s":""}`,"System returned to ROM by power-on",`System image file is "flash:${d.kind==="router"?"c2900-universalk9-mz.SPA.152-4.M4.bin":"c2960-lanbasek9-mz.152-2.E6.bin"}"`,"",
    d.kind==="router"?"Cisco CISCO2911/K9 (revision 1.0) with 491520K/32768K bytes of memory.":"cisco WS-C2960-24TT-L (PowerPC405) processor (revision B0) with 65536K bytes of memory.",
    ...(d.kind==="router"?["3 Gigabit Ethernet interfaces","1 Serial interface","DRAM configuration is 64 bits wide with parity disabled.","255K bytes of non-volatile configuration memory.","249856K bytes of ATA System CompactFlash 0 (Read/Write)"]:["24 FastEthernet interfaces","2 Gigabit Ethernet interfaces","64K bytes of flash-simulated non-volatile configuration memory.",`Base ethernet MAC Address       : ${MAC.SW1.replace(/\./g,"").replace(/(..)(?!$)/g,"$1:").toUpperCase()}`]),
    "","Configuration register is 0x2102"])}
function showUsers(){o("    Line       User       Host(s)              Idle       Location");const chain=[];for(let s=S;s;s=s.prev)chain.unshift(s);
  chain.forEach((s,k)=>{if(s.d!==S.d)return;o(`${k===chain.length-1?"*":" "}${lpad(s.remote?2:0,3)} ${s.remote?"vty 0":"con 0"}     ${pad(s.user||"",11)}idle                 00:00:00 ${s.remote?n2ip(s.remote.from):""}`)});
  o("");o("  Interface    User               Mode         Idle     Peer Address")}
function showSsh(d,ip){const on=d.rsa>0;if(ip){o(on?`SSH Enabled - version ${d.sshv}`:"SSH Disabled - version 1.99");if(!on)o("%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).");o("Authentication methods:publickey,keyboard-interactive,password");o("Authentication timeout: 120 secs; Authentication retries: 3");return}
  if(!on)return o("%No SSHv1 server connections running.");o("Connection Version Mode Encryption  Hmac         State                 Username");let n=0;for(let s=S;s;s=s.prev)if(s.d===d&&s.remote&&s.remote.via==="ssh"){o(`0          ${d.sshv==="2.0"?"2.0":"1.99"}     IN   aes256-ctr  hmac-sha2-256 Session started       ${s.user}`);n++}if(!n)o("%No SSHv2 server connections running.")}
function showFlash(d){oo(["Directory of flash:/","",`    1  -rw-    ${d.kind==="router"?"33591768":"15180288"}          <no date>  ${d.kind==="router"?"c2900-universalk9-mz.SPA.152-4.M4.bin":"c2960-lanbasek9-mz.152-2.E6.bin"}`,`    2  -rw-        ${saved[d.id]?String(saved[d.id].length).padStart(4):"   0"}          <no date>  config.text`,"",`${d.kind==="router"?"255744000":"64016384"} bytes total (${d.kind==="router"?"222152232":"48836096"} bytes free)`])}
function showLogging(d){oo([`Syslog logging: enabled (0 messages dropped, 0 messages rate-limited, 0 flushes, 0 overruns, xml disabled, filtering disabled)`,"","    Console logging: level debugging, "+RT.logs[d.id].length+" messages logged, xml disabled,","    Monitor logging: level debugging, 0 messages logged, xml disabled,",`    Buffer logging:  level debugging, ${RT.logs[d.id].length} messages logged, xml disabled,`,...d.logHosts.map(h=>`    Logging to ${n2ip(h)}  (udp port 514, audit disabled, link up),`),"","Log Buffer (4096 bytes):",...RT.logs[d.id]])}

/* ---------------- ping, traceroute, telnet and ssh ---------------- */
function pingCmd(d,args){
  const t=args[0],more=args.slice(1);let n=5,src=null,size=100;
  for(let k=0;k<more.length;k++){const w=more[k].toLowerCase();if("repeat".startsWith(w)&&w.length>1){n=Math.min(100,Math.max(1,+more[++k]||5))}else if("size".startsWith(w)&&w.length>1){size=+more[++k]||100}
    else if("source".startsWith(w)&&w.length>1){const v=more[++k],i=resolveIf(d,v||""),ipn=ip2n(v);src=i?i.ip:ipn;if(src==null)return o("% Invalid source address- IP address not on any of our up interfaces")}else return o("% Invalid input detected at '^' marker.")}
  if(t.includes(":"))return ping6(d,t,n);
  const tn=ip2n(t);if(tn==null)return o(d.lookup?`Translating "${t}"...domain server (255.255.255.255)\n% Unrecognized host or address, or protocol not running.`:"% Unrecognized host or address, or protocol not running.");
  o("Type escape sequence to abort.");o(`Sending ${n}, ${size}-byte ICMP Echos to ${t}, timeout is 2 seconds:`);if(src!=null)o(`Packet sent with a source address of ${n2ip(src)}`);
  const s=srcFor(d,tn,src);let r;
  if(s==null){r={code:".",tr:[]}}else r=probe(d.id,s,tn,{n});
  let line="";for(let k=0;k<n;k++)line+=r.code==="!"?(k===0&&r.arpMiss?".":"!"):r.code==="U"?(k%2?".":"U"):".";
  for(let k=0;k<line.length;k+=70)o(line.slice(k,k+70));const ok=[...line].filter(c=>c==="!").length;
  o(`Success rate is ${Math.round(ok/n*100)} percent (${ok}/${n})${ok?`, round-trip min/avg/max = 1/1/${r.arpMiss?4:2} ms`:""}`);
  if(RT.debug[d.id].icmp&&ok)for(let k=0;k<Math.min(ok,5);k++)o(`${d.stamps?stamp(d):""}ICMP: echo reply rcvd, src ${t}, dst ${n2ip(s)}, topology BASE, dscp 0 topoid 0`);
  if(ok){if(d.id==="R1"&&inNet(tn,R2.lan,R2.lanMask)&&bestFor(tn)&&bestFor(tn).code==="O")lab("ospf");
    const h=hosts().find(x=>x.ip===tn);if(d.id==="R1"&&h&&h.node==="PC2")lab("dhcp");
    if(d.id==="R1"&&h&&(h.node==="PC1")){const via=D.R1.ifs.find(i=>isSub(i)&&i.ip!=null&&segVlan(i)===h.vlan&&inNet(tn,i.ip,i.mask));if(via)lab("stick")}
    if(r.nat&&(inNet(tn,R2.lan,R2.lanMask)))lab("nat")}
  if(r.acl&&ok<n)lab("acl");
}
function ping6(d,t,n){const a=v6(t);if(a==null)return o("% Unrecognized host or address, or protocol not running.");
  o("Type escape sequence to abort.");o(`Sending ${n}, 100-byte ICMP Echos to ${v6s(a)}, timeout is 2 seconds:`);
  let ok=false;if(d.id==="R1"){const own=d.ifs.some(i=>linkUp(d,i)&&i.v6.some(x=>x.a===a));const g=g1(),onLink=linkUp(d,g)&&g.v6.some(x=>v6net(x.a,64)===R2.v6link&&x.a!==R2.v6);
    const routed=d.v6routes.some(r=>v6net(a,r.len)===v6net(r.a,r.len)&&(r.nh===R2.v6))&&onLink;
    ok=own||(a===R2.v6&&onLink)||(v6net(a,48)===R2.v6lan&&routed)}
  else ok=d.ifs.some(i=>linkUp(d,i)&&i.v6.some(x=>x.a===a));
  o((ok?"!":".").repeat(n));o(`Success rate is ${ok?100:0} percent (${ok?n:0}/${n})${ok?", round-trip min/avg/max = 0/1/3 ms":""}`);if(ok&&d.id==="R1"&&a!==null&&!d.ifs.some(i=>i.v6.some(x=>x.a===a)))lab("ipv6")}
function traceCmd(d,t){const tn=ip2n(t);if(tn==null)return o("% Unrecognized host or address, or protocol not running.");
  oo(["Type escape sequence to abort.",`Tracing the route to ${t}`,"VRF info: (vrf in name/id, vrf out name/id)"]);
  const s=srcFor(d,tn);const r=s==null?{code:".",tr:[]}:probe(d.id,s,tn,{n:0});let k=0;
  r.tr.forEach(h=>o(`  ${++k} ${n2ip(h)} 0 msec 1 msec 0 msec`));
  if(r.code==="!"){if(r.tr[r.tr.length-1]!==tn)o(`  ${++k} ${t} 1 msec 0 msec 1 msec`)}
  else if(r.code==="U")o(`  ${++k} ${r.tr.length?n2ip(r.tr[r.tr.length-1]):t} !H  *  !H `);
  else for(let j=0;j<3;j++)o(`  ${++k}  *    *    * `)}
function remoteCmd(d,kind,user,t){
  const tn=ip2n(t);if(tn==null)return o(`% Unknown command or computer name, or unable to find computer address`);
  const tgt=owns("R1",tn)?"R1":hosts().some(h=>h.node==="SW1"&&h.ip===tn)?"SW1":owns("R2",tn)?"R2":null;
  o(`Trying ${t} ...${kind==="telnet"?"":" "}`);
  const s=srcFor(d,tn);const r=tgt&&s!=null?(tgt===d.id?{code:"!"}:probe(d.id,s,tn,{n:0,proto:"tcp",port:kind==="ssh"?22:23})):{code:"."};
  if(r.code!=="!")return o(r.code==="U"?"% Destination unreachable; gateway or host down":"% Connection timed out; remote host not responding");
  if(tgt==="R2")return o("% Connection refused by remote host");
  const td=D[tgt],vty=td.lines.vty,tr=vty.transport||"all";
  if(tr==="none"||(tr!=="all"&&!tr.split(" ").includes(kind)))return o("% Connection refused by remote host");
  if(vty.acl!=null&&!aclCheck(td,vty.acl,{src:s,dst:tn,proto:"tcp",port:kind==="ssh"?22:23,n:1}))return o("% Connection refused by remote host");
  if(kind==="ssh"&&td.rsa===0)return o("% Connection refused by remote host");
  const from=s,next={d:td,mode:"user",remote:{via:kind,from,addr:t},prev:S,hist:[],user:null};
  if(kind==="ssh"){if(vty.login!=="local"||!td.users[user]){S.ask={type:"sshpw",next,user,tries:0};o("Password: ");return}S.ask={type:"sshpw",next,user,tries:0};o("Password: ");return}
  o(`Open`);if(td.motd)o(td.motd);
  if(vty.login===""||(vty.login==="line"&&!vty.pw)){oo(["","Password required, but none set","",`[Connection to ${t} closed by foreign host]`]);return}
  o("");o("User Access Verification");o("");
  if(vty.login==="local"){S.ask={type:"vtyuser",next,tries:0};o("Username: ");return}
  S.ask={type:"vtypw",next,tries:0};o("Password: ");
}
function enterRemote(next,user){next.user=user||null;const u=user?next.d.users[user]:null;if(u&&+u.priv===15)next.mode="priv";S=next;
  if(next.remote.via==="ssh"&&next.prev&&next.prev.d.id==="R1"&&next.d.id==="SW1")lab("ssh");}

/* ---------------- interfaces ---------------- */
const IFTYPES=[["gigabitethernet","GigabitEthernet"],["fastethernet","FastEthernet"],["serial","Serial"],["loopback","Loopback"],["vlan","Vlan"]];
function resolveIf(d,txt,create){
  const m=/^([a-z]+)\s*([\d/]+(?:\.\d+)?)$/i.exec(String(txt).replace(/\s+/g,""));if(!m)return null;
  const t=IFTYPES.find(([full])=>full.startsWith(m[1].toLowerCase()));if(!t)return null;
  const name=t[1]+m[2];let i=ifc(d,name);if(i||!create)return i||null;
  if(t[1]==="Loopback"&&d.kind==="router"&&/^\d+$/.test(m[2])){i=rif(name);d.ifs.push(i);return i}
  if(t[1]==="Vlan"&&d.kind==="switch"&&/^\d+$/.test(m[2])&&+m[2]>=1&&+m[2]<=4094){i=rif(name);i.svi=true;d.ifs.push(i);return i}
  if(d.kind==="router"&&name.includes(".")){const p=ifc(d,name.split(".")[0]);if(p&&+name.split(".")[1]>0){i=rif(name);i.shut=false;d.ifs.splice(d.ifs.indexOf(p)+1+d.ifs.filter(x=>x.name.startsWith(p.name+".")).length,0,i);return i}}
  return null}
function resolveRange(d,txt){const out=[];for(const part of String(txt).split(",")){
  const m=/^\s*([a-z]+)\s*(\d+\/)?(\d+)\s*(?:-\s*(\d+))?\s*$/i.exec(part);if(!m)return null;
  const t=IFTYPES.find(([full])=>full.startsWith(m[1].toLowerCase()));if(!t)return null;
  for(let k=+m[3];k<=+(m[4]||m[3]);k++){const i=ifc(d,t[1]+(m[2]||"")+k);if(!i)return null;out.push(i.name)}}return out.length?out:null}

/* ---------------- command tables ---------------- */
const each=fn=>(S.range||[S.iface]).forEach(n=>{const i=ifc(S.d,n);if(i)fn(i)});
const cur=()=>S&&S.iface?ifc(S.d,S.iface):null;
const confirmAsk=(type,msg,extra)=>{S.ask={type,...extra};o(msg)};
const save=()=>{o("Building configuration...");o("[OK]");saved[S.d.id]=snap(S.d);lab("save")};
function bye(){const h=S.d.host,prev=S.prev,addr=S.remote&&S.remote.addr;S=prev||null;o(prev?`\n[Connection to ${addr} closed by foreign host]`:`\n${h} con0 is now available\n\nPress RETURN to get started.`)}
function inval(k){S._err=k}
const isNum=t=>/^\d+$/.test(t);
const PH={"<ip>":"A.B.C.D","<mask>":"A.B.C.D","<wild>":"A.B.C.D","<n>":"<number>","<word>":"WORD","<if...>":"INTERFACE","<text...>":"LINE","<v6>":"X:X:X:X::X/<0-128>","<v6a>":"X:X:X:X::X","<mac>":"H.H.H","<list>":"WORD  VLAN IDs","<time>":"hh:mm:ss"};
function okArg(w,t){if(w==="<ip>"||w==="<mask>"||w==="<wild>")return ip2n(t)!==null;if(w==="<n>")return isNum(t);if(w==="<v6>")return pfx6(t)!=null;if(w==="<v6a>")return v6(t)!=null;
  if(w==="<mac>")return /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(t);if(w==="<list>")return /^[\d,-]+$/.test(t);if(w==="<time>")return /^\d{1,2}:\d{2}(:\d{2})?$/.test(t);return true}
const SHOW_ALL=[
  ["show version",d=>showVersion(d)],["show ip interface brief",d=>ipIntBrief(d)],["show ip interface <if...>",(d,a)=>{const i=resolveIf(d,a[0]);i?showIpIf(d,i):inval(3)}],
  ["show ip route",d=>showRoute(d)],["show ip route <ip>",(d,a)=>routeDetail(d,ip2n(a[0]))],["show ip route <ip> <mask>",(d,a)=>routeDetail(d,ip2n(a[0]))],["show ip route connected",d=>showRoute(d,"connected")],["show ip route static",d=>showRoute(d,"static")],["show ip route ospf",d=>showRoute(d,"ospf")],["show ip route eigrp",d=>showRoute(d,"eigrp")],
  ["show clock",d=>showClock(d)],["show clock detail",d=>showClock(d,true)],["show history",()=>oo(S.hist.slice(-10).map(h=>"  "+h))],
  ["show cdp",d=>oo(d.cdp?["Global CDP information:","        Sending CDP packets every 60 seconds","        Sending a holdtime value of 180 seconds","        Sending CDPv2 advertisements is  enabled"]:["% CDP is not enabled"])],
  ["show cdp neighbors",d=>showCdp(d)],["show cdp neighbors detail",d=>showCdp(d,true)],["show lldp neighbors",d=>showLldp(d)],
  ["show interfaces",d=>d.ifs.forEach(i=>showIntf(d,i))],["show interfaces <if...>",(d,a)=>{const sw=/\s+switchport$/i.test(a[0]),i=resolveIf(d,a[0].replace(/\s+switchport$/i,""));if(!i)return inval(2);sw&&d.kind==="switch"&&!i.svi?showSwitchport(d,i):showIntf(d,i)}],
  ["show interfaces description",d=>{o("Interface                      Status         Protocol Description");d.ifs.forEach(i=>{const s=opState(d,i);o(pad(short(i.name),31)+pad(s==="admin"?"admin down":s,15)+pad(s==="up"?"up":"down",9)+i.desc)})}],
  ["show arp",d=>showArp(d)],["show ip arp",d=>showArp(d)],["show privilege",()=>o(`Current privilege level is ${S.mode==="user"?1:15}`)],["show users",()=>showUsers()],
  ["show ipv6 interface brief",d=>v6Brief(d)],["show ip protocols",d=>showProtocols(d)],["show protocols",d=>{o("Global values:");o("  Internet Protocol routing is "+(d.kind==="router"?"enabled":"disabled"));d.ifs.forEach(i=>{const s=opState(d,i);o(`${i.name} is ${s==="admin"?"administratively down":s}, line protocol is ${s==="up"?"up":"down"}`);if(i.ip!=null)o(`  Internet address is ${n2ip(i.ip)}/${mlen(i.mask)}`)})}],
  ["show ntp status",d=>showNtp(d)],["show ntp associations",d=>showNtp(d,true)],["show processes cpu",()=>oo([`CPU utilization for five seconds: ${1+Math.floor(Math.random()*3)}%/0%; one minute: 1%; five minutes: 1%`," PID Runtime(ms)   Invoked      uSecs   5Sec   1Min   5Min TTY Process","   1          12        301         39  0.00%  0.00%  0.00%   0 Chunk Manager"])],
  ["show inventory",d=>oo([`NAME: "${d.kind==="router"?"CISCO2911/K9":"WS-C2960-24TT-L"} chassis", DESCR: "${d.kind==="router"?"CISCO2911/K9 chassis":"WS-C2960-24TT-L"}"`,`PID: ${d.kind==="router"?"CISCO2911/K9":"WS-C2960-24TT-L"}  , VID: V05 , SN: QL${d.kind==="router"?"R1":"SW1"}2026DEMO`])],
  ["show ip ssh",d=>showSsh(d,true)],["show ssh",d=>showSsh(d)],["show terminal",()=>oo(["Line 0, Location: \"\", Type: \"\"","Length: 24 lines, Width: 80 columns","Baud rate (TX/RX) is 9600/9600, no parity, 2 stopbits, 8 databits"])]];
const SHOW_PRIV=[["show running-config",d=>oo(cfg(d))],["show running-config interface <if...>",(d,a)=>{const i=resolveIf(d,a[0]);if(!i)return inval(3);const L=cfg(d);oo(["Building configuration...","",`Current configuration : ${L.join("\n").length} bytes`,...ifSection(L,i.name),"end"])}],
  ["show startup-config",d=>saved[d.id]?oo(cfg(unsnap(saved[d.id]),true)):o("startup-config is not present")],["show flash",d=>showFlash(d)],["show logging",d=>showLogging(d)],
  ["show access-lists",d=>showAcl(d)],["show access-lists <word>",(d,a)=>showAcl(d,a[0])],["show ip access-lists",d=>showAcl(d)],["show ip access-lists <word>",(d,a)=>showAcl(d,a[0])]];
const SHOW_R=[["show ip ospf neighbor",d=>showOspfNbr(d)],["show ip ospf interface",d=>showOspfIf(d,false)],["show ip ospf interface brief",d=>showOspfIf(d,true)],["show ip ospf interface <if...>",(d,a)=>{const i=resolveIf(d,a[0]);i?showOspfIf(d,false,i):inval(4)}],
  ["show ip ospf",d=>{if(!d.ospf)return;oo([` Routing Process "ospf ${d.ospf.pid}" with ID ${rid()||"0.0.0.0"}`," Start time: 00:00:12.345, Time elapsed: 00:"+String(Math.floor((Date.now()-T0)/60000)%60).padStart(2,"0")+":11.000"," Supports only single TOS(TOS0) routes"," Supports opaque LSA"," Supports Link-local Signaling (LLS)",
    ` Router is ${d.ospf.defOrig?"an autonomous system boundary router":"not originating router-LSAs with maximum metric"}`," Number of areas in this router is 1. 1 normal 0 stub 0 nssa","    Area BACKBONE(0)",`        Number of interfaces in this area is ${d.ifs.filter(i=>ospfCovers(i)!=null).length}`,"        Area has no authentication",`        SPF algorithm last executed 00:00:${String(10+Math.floor(Math.random()*40))} ago`])}],
  ["show ip ospf database",d=>{if(!d.ospf)return;const me=rid()||"0.0.0.0";oo(["",`            OSPF Router with ID (${me}) (Process ID ${d.ospf.pid})`,"","                Router Link States (Area 0)","","Link ID         ADV Router      Age         Seq#       Checksum Link count",`${pad(me,16)}${pad(me,16)}${pad(42,12)}0x80000003 0x00A1B2 ${d.ifs.filter(i=>ospfCovers(i)!=null&&linkUp(d,i)).length}`]);
    if(ospfUp())oo([`${pad("2.2.2.2",16)}${pad("2.2.2.2",16)}${pad(61,12)}0x80000004 0x003C4D 2`,"","                Net Link States (Area 0)","","Link ID         ADV Router      Age         Seq#       Checksum",`${pad("10.0.0.2",16)}${pad("2.2.2.2",16)}${pad(61,12)}0x80000001 0x00D2E3`])}],
  ["show ip eigrp neighbors",d=>{if(!d.eigrp)return;o(`EIGRP-IPv4 Neighbors for AS(${d.eigrp.asn})`);o("H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq");o("                                                   (sec)         (ms)       Cnt Num");if(eigrpUp())o("0   10.0.0.2                Gi0/1                    13 00:02:11    1   200  0  7")}],
  ["show ip eigrp topology",d=>{if(!d.eigrp)return;oo([`EIGRP-IPv4 Topology Table for AS(${d.eigrp.asn})/ID(${d.eigrp.rid||rid()||"0.0.0.0"})`,"Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,","       r - reply Status, s - sia Status",""]);
    d.ifs.forEach(i=>{if(i.ip!=null&&linkUp(d,i)&&eigrpCovers(i))oo([`P ${n2ip(net(i.ip,i.mask))}/${mlen(i.mask)}, 1 successors, FD is 2816`,`        via Connected, ${i.name}`])});if(eigrpUp())oo(["P 172.16.0.0/16, 1 successors, FD is 3072","        via 10.0.0.2 (3072/2816), GigabitEthernet0/1"])}],
  ["show ip nat translations",d=>showNat(d)],["show ip nat statistics",d=>showNat(d,true)],["show ip dhcp pool",d=>showDhcp(d,"pool")],["show ip dhcp binding",d=>showDhcp(d,"binding")],
  ["show ipv6 route",d=>showV6Route(d)]];
const SHOW_SW=[["show vlan",d=>showVlan(d)],["show vlan brief",d=>showVlan(d)],["show vlan id <n>",(d,a)=>showVlan(d,+a[0])],["show interfaces status",d=>showStatus(d)],["show interfaces trunk",d=>showTrunk(d)],
  ["show mac address-table",d=>showMac(d)],["show mac address-table <text...>",(d,a)=>showMac(d,a[0])],["show port-security",d=>showPortSec(d)],["show port-security address",d=>showPortSec(d,null,true)],
  ["show port-security interface <if...>",(d,a)=>{const p=resolveIf(d,a[0]);p&&!p.svi?showPortSec(d,p):inval(3)}],["show spanning-tree",d=>showStp(d)],["show spanning-tree vlan <n>",(d,a)=>showStp(d,+a[0])],
  ["show spanning-tree summary",d=>oo([`Switch is in ${d.stp.mode} mode`,"Root bridge for: "+(Object.keys(d.vlans).filter(v=>d.ifs.some(p=>!p.svi&&portFwd(p)&&(isTrunk(p)?trunkAllows(p,+v):p.vlan===+v))).map(v=>"VLAN"+String(v).padStart(4,"0")).join(", ")||"none"),
    `PortFast Default            is ${d.stp.pfDefault?"enabled":"disabled"}`,`PortFast BPDU Guard Default is ${d.stp.bpduDefault?"enabled":"disabled"}`,"Portfast BPDU Filter Default is disabled","Loopguard Default           is disabled","EtherChannel misconfig guard is enabled","UplinkFast                  is disabled","BackboneFast                is disabled","Pathcost method used        is short"])]];
const confirmSave=()=>{if(saved[S.d.id]!==snap(S.d)){confirmAsk("savefirst","System configuration has been modified. Save? [yes/no]: ")}else confirmAsk("reload","Proceed with reload? [confirm]")};
const EXEC_ALL=[["ping <text...>",(d,a)=>pingCmd(d,a[0].split(/\s+/))],["traceroute <word>",(d,a)=>traceCmd(d,a[0])],["telnet <word>",(d,a)=>remoteCmd(d,"telnet",null,a[0])],
  ["ssh -l <word> <word>",(d,a)=>remoteCmd(d,"ssh",a[0],a[1])],["ssh <text...>",()=>o("% No user specified nor available for SSH client: use ssh -l <username> <host>")],
  ["exit",()=>bye()],["logout",()=>bye()],["quit",()=>bye()],["terminal length <n>",()=>{}],["terminal monitor",()=>{S.monitor=true;if(!S.remote)o("% Console already monitors")}],["terminal no monitor",()=>{S.monitor=false}]];
const EXEC_PRIV=[["disable",()=>{S.mode="user"}],["configure terminal",()=>{o("Enter configuration commands, one per line.  End with CNTL/Z.");S.mode="config"}],
  ["copy running-config startup-config",()=>confirmAsk("copy","Destination filename [startup-config]? ")],["copy startup-config running-config",d=>{if(!saved[d.id])return o("%Error opening nvram:/startup-config (No such file or directory)");confirmAsk("copyback","Destination filename [running-config]? ")}],
  ["write memory",()=>save()],["write",()=>save()],["write erase",()=>confirmAsk("erase","Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]")],["erase startup-config",()=>confirmAsk("erase","Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]")],
  ["reload",()=>confirmSave()],["clock set <time> <n> <word> <n>",(d,a)=>setClock(d,a[0],a[1],a[2],a[3])],["clock set <time> <word> <n> <n>",(d,a)=>setClock(d,a[0],a[2],a[1],a[3])],
  ["clear mac address-table dynamic",()=>{}],["clear arp-cache",d=>{RT.arp[d.id].clear()}],["clear ip nat translation *",()=>{RT.nat.length=0}],["clear counters",d=>confirmAsk("clearctr","Clear \"show interface\" counters on all interfaces [confirm]",{dev:d.id})],
  ["clear ip ospf process",()=>confirmAsk("ospfclr","Reset ALL OSPF processes? [no]: ")],["clear port-security sticky",d=>{d.ifs.forEach(p=>{if(!p.svi)p.ps.macs=p.ps.macs.filter(m=>!m.sticky)})}],
  ["debug ip icmp",d=>{RT.debug[d.id].icmp=true;o("ICMP packet debugging is on")}],["debug ip ospf adj",d=>{RT.debug[d.id].ospf=true;o("OSPF adjacency debugging is on");const w=ospfWhy();if(d.id==="R1"&&D.R1.ospf&&w!=="ok"){const msg={timers:"Mismatched hello parameters from 10.0.0.2",area:"Rcv pkt from 10.0.0.2, GigabitEthernet0/1, area 0.0.0.0 mismatches our area",passive:"Interface GigabitEthernet0/1 is passive: no hellos sent",nonet:"GigabitEthernet0/1 is not enabled for OSPF",link:"GigabitEthernet0/1 is not up on the 10.0.0.0/30 link",rid:"Duplicate router ID 2.2.2.2 detected",norid:"No router ID available"}[w];if(msg)o(`${d.stamps?stamp(d):""}OSPF-1 ADJ   Gi0/1: ${msg}`)}}],
  ["undebug all",d=>{RT.debug[d.id]={icmp:false,ospf:false};o("All possible debugging has been turned off")}],["no debug all",d=>{RT.debug[d.id]={icmp:false,ospf:false};o("All possible debugging has been turned off")}]];
function setClock(d,time,day,mon,yr){const mi=MON.findIndex(m=>m.toLowerCase()===String(mon).slice(0,3).toLowerCase());if(mi<0||+day<1||+day>31)return o("% Invalid input detected at '^' marker.");
  const [h,m,s]=time.split(":").map(Number);const t=Date.UTC(+yr,mi,+day,h,m,s||0)-((d.tz&&d.tz.off)||0)*36e5;d.clockOff=t-Date.now();d.clockSet=true;sys(d,`%SYS-6-CLOCKUPDATE: System clock has been updated from ${new Date().toISOString().slice(11,19)} UTC to ${time} ${d.tz?d.tz.name:"UTC"}, configured from console by console.`)}

const mkVlan=(d,v)=>{if(!d.vlans[v])d.vlans[v]="VLAN"+String(v).padStart(4,"0")};
const setAccessVlan=(d,p,v)=>{if(!d.vlans[v]){o(`% Access VLAN does not exist. Creating vlan ${v}`);mkVlan(d,v)}p.vlan=v};
function aclAdd(d,name,type,text,seq){const toks=text.split(/\s+/).filter(Boolean);
  if(/^remark$/i.test(toks[0])){const a=d.acls[name]||(d.acls[name]={type,entries:[]});a.entries.push({remark:toks.slice(1).join(" ")});return true}
  const e=aclParse(type,toks);if(e.err!=null){inval(-1);RT.aclErr=e.err;return false}
  const a=d.acls[name]||(d.acls[name]={type,entries:[]});if(a.type!==type){o(`% Access list ${name} is a ${a.type==="std"?"standard":"extended"} list`);return false}
  if(seq!=null){e.seq=seq;const k=a.entries.findIndex(x=>(x.seq||0)>seq);a.entries.splice(k<0?a.entries.length:k,0,e)}else a.entries.push(e);return true}
function setIp(d,a){if(S.range&&S.range.length>1)return o("% IP addresses go on one interface at a time: leave interface range mode first");const i=cur(),n=ip2n(a[0]),m=ip2n(a[1]);
  if(mlen(m)<1)return o(`% Bad mask 0x${m.toString(16).toUpperCase()} for address ${a[0]}`);
  if(mlen(m)<31&&(n===net(n,m)||n===((net(n,m)|(~m>>>0))>>>0)))return o(`% Bad mask /${mlen(m)} for address ${a[0]}`);
  const clash=d.ifs.find(x=>x!==i&&x.ip!=null&&(inNet(n,x.ip,x.mask)||inNet(x.ip,n,m)));
  if(clash)return o(`% ${n2ip(net(n,m))} overlaps with ${clash.name}`);
  i.ip=n;i.mask=m}
const CFGCOMMON=[["exit",()=>{if(S.mode==="config"){S.mode="priv";sys(S.d,"%SYS-5-CONFIG_I: Configured from console by "+(S.remote?"vty0 ("+n2ip(S.remote.from)+")":"console"))}else{S.mode="config";S.iface=null;S.range=null}}],
  ["end",()=>{S.mode="priv";S.iface=null;S.range=null;sys(S.d,"%SYS-5-CONFIG_I: Configured from console by "+(S.remote?"vty0 ("+n2ip(S.remote.from)+")":"console"))}],["do <text...>",(dd,a)=>doCmd(a[0])]];
const GLOBAL=d=>[
  ["hostname <word>",(dd,a)=>{dd.host=a[0]}],["interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0],true);if(!i)return o("% Invalid interface type and number");S.mode="if";S.iface=i.name;S.range=null}],
  ["interface range <text...>",(dd,a)=>{const r=resolveRange(dd,a[0]);if(!r)return o("% Command rejected: Bad interface range");S.mode="if";S.range=r;S.iface=r[0]}],
  ["enable secret <word>",(dd,a)=>{dd.secret=a[0]}],["enable secret 5 <word>",()=>o("% Hash supplied is not valid for this simulator; type the secret itself")],["no enable secret",dd=>{dd.secret=""}],
  ["enable password <word>",(dd,a)=>{dd.epw=a[0];if(dd.secret&&dd.secret===a[0])o("The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.")}],["no enable password",dd=>{dd.epw=""}],
  ["no ip domain-lookup",dd=>{dd.lookup=false}],["no ip domain lookup",dd=>{dd.lookup=false}],["ip domain-lookup",dd=>{dd.lookup=true}],["ip domain-name <word>",(dd,a)=>{dd.domain=a[0]}],["ip domain name <word>",(dd,a)=>{dd.domain=a[0]}],["no ip domain-name",dd=>{dd.domain=""}],
  ["service password-encryption",dd=>{dd.pwenc=true}],["no service password-encryption",dd=>{dd.pwenc=false}],["service timestamps <text...>",dd=>{dd.stamps=true}],["no service timestamps <text...>",dd=>{dd.stamps=false}],
  ["banner motd <text...>",(dd,a)=>{const m=/^(\S)([\s\S]*)\1$/.exec(a[0]);if(!m){o("% Use the same delimiter at both ends, for example banner motd #Authorised access only#");return}dd.motd=m[2]}],["no banner motd",dd=>{dd.motd=""}],
  ["username <word> <text...>",(dd,a)=>{const t=a[1].split(/\s+/);let priv=null,k=0;if(/^priv/i.test(t[k])){priv=t[k+1];if(!isNum(priv||"")||+priv>15)return inval(3);k+=2}
    const kind=(t[k]||"").toLowerCase();if(!["secret","password"].some(w=>w.startsWith(kind))||!kind||!t[k+1])return o("% Incomplete command.");const pw=t.slice(k+1).join(" ").replace(/^[0-9]\s+/,"");dd.users[a[0]]={pw,priv,secret:"secret".startsWith(kind)&&kind[0]==="s"}}],
  ["no username <word>",(dd,a)=>{delete dd.users[a[0]]}],
  ["crypto key generate rsa",dd=>rsaStart(dd)],["crypto key generate rsa general-keys modulus <n>",(dd,a)=>rsaMake(dd,+a[0])],["crypto key generate rsa modulus <n>",(dd,a)=>rsaMake(dd,+a[0])],["crypto key zeroize rsa",dd=>confirmAsk("zeroize","% All keys will be removed.\n% All router certs issued using these keys will also be removed.\nDo you really want to remove these keys? [yes/no]: ")],
  ["ip ssh version <n>",(dd,a)=>{if(a[0]!=="2"&&a[0]!=="1")return inval(3);if(a[0]==="2"&&dd.rsa<768)return o("Please create RSA keys (of atleast 768 bits size) to enable SSH v2.");dd.sshv=a[0]==="2"?"2.0":"1.99"}],
  ["ip ssh time-out <n>",()=>{}],["ip ssh authentication-retries <n>",()=>{}],
  ["line console <n>",()=>{S.mode="line";S.line="con"}],["line vty <n> <n>",(dd,a)=>{if(+a[0]>15||+a[1]>15)return inval(3);S.mode="line";S.line="vty"}],["line vty <n>",()=>{S.mode="line";S.line="vty"}],
  ["cdp run",dd=>{dd.cdp=true}],["no cdp run",dd=>{dd.cdp=false}],["lldp run",dd=>{dd.lldp=true}],["no lldp run",dd=>{dd.lldp=false}],
  ["ntp server <ip>",(dd,a)=>{const n=ip2n(a[0]);if(!dd.ntp.includes(n))dd.ntp.push(n)}],["no ntp server <ip>",(dd,a)=>{dd.ntp=dd.ntp.filter(x=>x!==ip2n(a[0]))}],
  ["logging <ip>",(dd,a)=>{const n=ip2n(a[0]);if(!dd.logHosts.includes(n))dd.logHosts.push(n)}],["logging host <ip>",(dd,a)=>{const n=ip2n(a[0]);if(!dd.logHosts.includes(n))dd.logHosts.push(n)}],["no logging <ip>",(dd,a)=>{dd.logHosts=dd.logHosts.filter(x=>x!==ip2n(a[0]))}],
  ["logging buffered <text...>",()=>{}],["logging buffered",()=>{}],["logging console <text...>",()=>{}],["no logging console",()=>{}],
  ["clock timezone <word> <n>",(dd,a)=>{dd.tz={name:a[0],off:+a[1]}}],["clock timezone <word> -<n>",(dd,a)=>{dd.tz={name:a[0],off:-a[1]}}],["no clock timezone",dd=>{dd.tz=null}],
  ["access-list <n> <text...>",(dd,a)=>{const n=+a[0];if(!(n>=1&&n<=199||n>=1300&&n<=2699))return inval(1);aclAdd(dd,a[0],n<100||n>=1300?"std":"ext",a[1])}],["no access-list <n>",(dd,a)=>{delete dd.acls[a[0]]}],
  ["ip access-list standard <word>",(dd,a)=>{const x=dd.acls[a[0]];if(x&&x.type!=="std")return o(`% A named extended IP access list ${a[0]} already exists`);if(!x)dd.acls[a[0]]={type:"std",entries:[]};S.mode="std";S.acl=a[0]}],
  ["ip access-list extended <word>",(dd,a)=>{const x=dd.acls[a[0]];if(x&&x.type!=="ext")return o(`% A named standard IP access list ${a[0]} already exists`);if(!x)dd.acls[a[0]]={type:"ext",entries:[]};S.mode="ext";S.acl=a[0]}],
  ["no ip access-list standard <word>",(dd,a)=>{delete dd.acls[a[0]]}],["no ip access-list extended <word>",(dd,a)=>{delete dd.acls[a[0]]}],
  ["ip http server",()=>{}],["no ip http server",()=>{}],["ip http secure-server",()=>{}],["no ip http secure-server",()=>{}],["default interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0]);if(!i)return inval(2);const k=dd.ifs.indexOf(i),n=dd.kind==="switch"&&!i.svi?sport(i.name):rif(i.name);if(i.svi)n.svi=true;if(!/Loop|Vlan|\./.test(i.name)&&dd.kind==="router")n.shut=true;dd.ifs[k]=n;o(`Interface ${i.name} set to default configuration`)}],
  ...(d.kind==="router"?[
    ["router ospf <n>",(dd,a)=>{if(dd.ospf&&dd.ospf.pid!==a[0])return o(`% OSPF process ${dd.ospf.pid} is already running in this simulator`);if(!dd.ospf)dd.ospf={pid:a[0],rid:"",nets:[],passive:[],active:[],passiveDefault:false,defOrig:false,defAlways:false};S.mode="router";S.proto="ospf";if(!rid())sys(dd,`%OSPF-4-NORTRID: OSPF process ${a[0]} failed to allocate unique router-id and cannot start`)}],
    ["no router ospf <n>",dd=>{dd.ospf=null;dd.ifs.forEach(i=>{i.ospf.area=null})}],
    ["router eigrp <n>",(dd,a)=>{if(dd.eigrp&&dd.eigrp.asn!==a[0])return o(`% EIGRP AS ${dd.eigrp.asn} is already running in this simulator`);if(!dd.eigrp)dd.eigrp={asn:a[0],rid:"",nets:[],passive:[],active:[],passiveDefault:false,autosum:false};S.mode="router";S.proto="eigrp"}],
    ["no router eigrp <n>",dd=>{dd.eigrp=null}],
    ["ip route <ip> <mask> <text...>",(dd,a)=>{const n=ip2n(a[0]),m=ip2n(a[1]);if(mlen(m)<0)return o("%Inconsistent address and mask");if(net(n,m)!==n)return o("%Inconsistent address and mask");
      const t=a[2].split(/\s+/);let nh=null,ifn=null,ad=1;const x=ip2n(t[0]);if(x!=null)nh=x;else{const i=resolveIf(dd,t[0]);if(!i)return inval(4);ifn=i.name}
      if(t[1]!=null){if(!isNum(t[1])||+t[1]<1||+t[1]>255)return inval(5);ad=+t[1]}
      dd.routes=dd.routes.filter(r=>!(r.net===n&&r.mask===m&&r.nh===nh&&r.ifn===ifn));dd.routes.push({net:n,mask:m,nh,ifn,ad})}],
    ["no ip route <ip> <mask> <text...>",(dd,a)=>{const n=ip2n(a[0]),m=ip2n(a[1]);dd.routes=dd.routes.filter(r=>!(r.net===n&&r.mask===m))}],["no ip route <ip> <mask>",(dd,a)=>{const n=ip2n(a[0]),m=ip2n(a[1]);dd.routes=dd.routes.filter(r=>!(r.net===n&&r.mask===m))}],
    ["ip nat inside source list <word> interface <if...>",(dd,a)=>{const m=/^(.*?)\s+overload$/i.exec(a[1]),i=resolveIf(dd,m?m[1]:a[1]);if(!i)return inval(6);dd.natRule={acl:a[0],ifn:i.name,overload:!!m};if(!m)o("% Without overload only one inside host can share the address; this simulator always overloads")}],
    ["no ip nat inside source list <text...>",dd=>{dd.natRule=null;RT.nat.length=0}],
    ["ip dhcp pool <word>",(dd,a)=>{if(!dd.dhcp.pools[a[0]])dd.dhcp.pools[a[0]]={net:null,mask:null,gw:null,dns:null,domain:"",lease:null};S.mode="dhcp";S.pool=a[0]}],["no ip dhcp pool <word>",(dd,a)=>{delete dd.dhcp.pools[a[0]]}],
    ["ip dhcp excluded-address <ip>",(dd,a)=>{const x=ip2n(a[0]);dd.dhcp.excl.push([x,x])}],["ip dhcp excluded-address <ip> <ip>",(dd,a)=>{const x=ip2n(a[0]),y=ip2n(a[1]);if(y<x)return o("% Invalid range");dd.dhcp.excl.push([x,y])}],
    ["no ip dhcp excluded-address <ip>",(dd,a)=>{dd.dhcp.excl=dd.dhcp.excl.filter(([x])=>x!==ip2n(a[0]))}],["no ip dhcp excluded-address <ip> <ip>",(dd,a)=>{dd.dhcp.excl=dd.dhcp.excl.filter(([x])=>x!==ip2n(a[0]))}],
    ["ipv6 unicast-routing",dd=>{dd.v6routing=true}],["no ipv6 unicast-routing",dd=>{dd.v6routing=false}],
    ["ipv6 route <v6> <v6a>",(dd,a)=>{const p=pfx6(a[0]);dd.v6routes=dd.v6routes.filter(r=>!(r.a===v6net(p.a,p.len)&&r.len===p.len));dd.v6routes.push({a:v6net(p.a,p.len),len:p.len,nh:v6(a[1])})}],["no ipv6 route <v6> <text...>",(dd,a)=>{const p=pfx6(a[0]);dd.v6routes=dd.v6routes.filter(r=>!(r.a===v6net(p.a,p.len)&&r.len===p.len))}]
  ]:[
    ["vlan <list>",(dd,a)=>{const s=vlanList(a[0]);if(!s||!s.size)return inval(1);for(const v of s){if(v<1||v>4094)return o("% Bad VLAN list");if(v>=1002&&v<=1005)return o("Default VLAN "+v+" may not be modified.")}
      s.forEach(v=>mkVlan(dd,v));if(s.size===1){S.mode="vlan";S.vlan=[...s][0]}}],
    ["no vlan <list>",(dd,a)=>{const s=vlanList(a[0]);for(const v of s){if(v===1||v>=1002&&v<=1005){o("%Default VLAN "+v+" may not be deleted.");return}delete dd.vlans[v]}}],
    ["ip default-gateway <ip>",(dd,a)=>{dd.gw=ip2n(a[0])}],["no ip default-gateway",dd=>{dd.gw=null}],["ip routing",()=>o("% IP routing is not supported on a WS-C2960 (LAN Base)")],
    ["spanning-tree mode <word>",(dd,a)=>{const m=["pvst","rapid-pvst"].find(x=>x.startsWith(a[0].toLowerCase()));if(!m)return inval(2);dd.stp.mode=m}],
    ["spanning-tree vlan <list> priority <n>",(dd,a)=>{if(+a[1]%4096||+a[1]>61440){oo(["% Bridge Priority must be in increments of 4096.","% Allowed values are:","  0     4096  8192  12288 16384 20480 24576 28672","  32768 36864 40960 45056 49152 53248 57344 61440"]);return}vlanList(a[0]).forEach(v=>{dd.stp.pri[v]=+a[1]})}],
    ["spanning-tree vlan <list> root primary",(dd,a)=>vlanList(a[0]).forEach(v=>{dd.stp.pri[v]=24576})],["spanning-tree vlan <list> root secondary",(dd,a)=>vlanList(a[0]).forEach(v=>{dd.stp.pri[v]=28672})],
    ["no spanning-tree vlan <list> priority",(dd,a)=>vlanList(a[0]).forEach(v=>{delete dd.stp.pri[v]})],
    ["spanning-tree portfast default",dd=>{dd.stp.pfDefault=true;o("%Warning: this command enables portfast by default on all interfaces. You\n should now disable portfast explicitly on switched ports leading to hubs,\n switches and bridges as they may create temporary bridging loops.")}],["no spanning-tree portfast default",dd=>{dd.stp.pfDefault=false}],
    ["spanning-tree portfast bpduguard default",dd=>{dd.stp.bpduDefault=true}],["no spanning-tree portfast bpduguard default",dd=>{dd.stp.bpduDefault=false}]
  ]),...CFGCOMMON];
function rsaStart(dd){if(/^(router|switch)$/i.test(dd.host))return o("% Please define a hostname other than "+dd.host+".");if(!dd.domain)return o("% Please define a domain-name first.");
  confirmAsk("rsa",`The name for the keys will be: ${dd.host}.${dd.domain}\nChoose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n\nHow many bits in the modulus [512]: `)}
function rsaMake(dd,bits){if(/^(router|switch)$/i.test(dd.host))return o("% Please define a hostname other than "+dd.host+".");if(!dd.domain)return o("% Please define a domain-name first.");
  if(bits<360||bits>4096)return o("% Key modulus must be between 360 and 4096");const had=dd.rsa>0;dd.rsa=bits;o(`% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]`);if(!had)sys(dd,"%SSH-5-ENABLED: SSH 1.99 has been enabled")}
const IFCMDS=d=>{const i=cur();if(!i)return CFGCOMMON;const sw=d.kind==="switch"&&!i.svi,sub=isSub(i);return[
  ["description <text...>",(dd,a)=>each(x=>{x.desc=a[0]})],["no description",()=>each(x=>{x.desc=""})],
  ["shutdown",()=>each(x=>{x.shut=true})],["no shutdown",()=>each(x=>{x.shut=false;if(x.errdis){x.errdis=false;if(x.ps)x.ps.macs=x.ps.macs.filter(m=>!m.dyn)}})],
  ["interface <if...>",(dd,a)=>{const n=resolveIf(dd,a[0],true);if(!n)return o("% Invalid interface type and number");S.iface=n.name;S.range=null}],
  ["cdp enable",()=>each(x=>{x.cdp=true})],["no cdp enable",()=>each(x=>{x.cdp=false})],["bandwidth <n>",(dd,a)=>each(x=>{x.bw=+a[0]})],["no bandwidth",()=>each(x=>{x.bw=null})],
  ...(!i.svi&&!sub&&!i.name.startsWith("Loop")?[["speed <word>",(dd,a)=>{const v=["10","100","1000","auto"].find(x=>x===a[0].toLowerCase());if(!v||(v==="1000"&&i.name.startsWith("Fast")))return inval(1);each(x=>{x.speed=v})}],
    ["duplex <word>",(dd,a)=>{const v=["full","half","auto"].find(x=>x.startsWith(a[0].toLowerCase()));if(!v)return inval(1);each(x=>{x.duplex=v})}]]:[]),
  ...(sw?[
    ["switchport mode <text...>",(dd,a)=>{const t=a[0].toLowerCase().split(/\s+/),m=["access","trunk","dynamic"].find(x=>x.startsWith(t[0]));if(!m)return inval(2);
      let mode=m;if(m==="dynamic"){const k=["auto","desirable"].find(x=>x.startsWith(t[1]||"-"));if(!k)return inval(3);mode="dynamic "+k}
      each(x=>{if(mode!=="access"&&x.ps.on){o(`Command rejected: ${x.name} is a secure port.`);return}x.mode=mode==="dynamic desirable"?"access":mode;if(mode==="dynamic desirable")x.mode="dynamic desirable"})}],
    ["switchport access vlan <n>",(dd,a)=>{const v=+a[0];if(v<1||v>4094)return inval(3);each(x=>setAccessVlan(dd,x,v))}],["no switchport access vlan",()=>each(x=>{x.vlan=1})],
    ["switchport trunk native vlan <n>",(dd,a)=>each(x=>{x.native=+a[0]})],["no switchport trunk native vlan",()=>each(x=>{x.native=1})],
    ["switchport trunk allowed vlan <text...>",(dd,a)=>{const t=a[0].toLowerCase().split(/\s+/);each(x=>{const curS=vlanList(x.allowed)||new Set(Array.from({length:4094},(_,k)=>k+1)),fmt=s=>{const v=[...s].sort((p,q)=>p-q),out=[];for(let k=0;k<v.length;){let j=k;while(j+1<v.length&&v[j+1]===v[j]+1)j++;out.push(j>k?v[k]+"-"+v[j]:String(v[k]));k=j+1}return out.join(",")};
      if(t[0]==="all")x.allowed=null;else if(t[0]==="none")x.allowed="";else if(t[0]==="add"){vlanList(t[1]).forEach(v=>curS.add(v));x.allowed=curS.size>=4094?null:fmt(curS)}
      else if(t[0]==="remove"){vlanList(t[1]).forEach(v=>curS.delete(v));x.allowed=fmt(curS)}else if(t[0]==="except"){const ex=vlanList(t[1]),s=new Set();for(let v=1;v<=4094;v++)if(!ex.has(v))s.add(v);x.allowed=fmt(s)}
      else if(/^[\d,-]+$/.test(t[0]))x.allowed=t[0];else inval(4)})}],["no switchport trunk allowed vlan",()=>each(x=>{x.allowed=null})],
    ["switchport nonegotiate",()=>each(x=>{if(x.mode==="dynamic auto"||x.mode==="dynamic desirable"){o("Command rejected: Conflict between 'nonegotiate' and 'dynamic' status.");return}x.nonego=true})],["no switchport nonegotiate",()=>each(x=>{x.nonego=false})],
    ["switchport voice vlan <n>",(dd,a)=>each(x=>{x.voice=+a[0];mkVlan(dd,+a[0])})],["no switchport voice vlan",()=>each(x=>{x.voice=null})],
    ["switchport port-security",()=>each(x=>{if(x.mode!=="access"){o(`Command rejected: ${x.name} is a dynamic port.`);return}x.ps.on=true})],["no switchport port-security",()=>each(x=>{x.ps.on=false;x.ps.macs=[];x.ps.block=false})],
    ["switchport port-security maximum <n>",(dd,a)=>each(x=>{const n=+a[0];if(n<1||n>132)return inval(3);x.ps.max=n})],
    ["switchport port-security mac-address sticky",()=>each(x=>{x.ps.sticky=true;x.ps.macs.forEach(m=>{if(m.dyn){m.dyn=false;m.sticky=true}})})],["no switchport port-security mac-address sticky",()=>each(x=>{x.ps.sticky=false;x.ps.macs=x.ps.macs.filter(m=>!m.sticky)})],
    ["switchport port-security mac-address sticky <mac>",(dd,a)=>each(x=>{if(!x.ps.macs.some(m=>m.mac===a[0].toLowerCase()))x.ps.macs.push({mac:a[0].toLowerCase(),sticky:true,dyn:false})})],
    ["switchport port-security mac-address <mac>",(dd,a)=>each(x=>{const m=a[0].toLowerCase();if(x.ps.macs.some(y=>y.mac===m))return;if(x.ps.macs.length>=x.ps.max){x.ps.macs=x.ps.macs.filter(y=>!y.dyn)}if(x.ps.macs.length>=x.ps.max){o(`Total secure mac-addresses on interface ${x.name} has reached maximum limit.`);return}x.ps.macs.push({mac:m,sticky:false,dyn:false})})],
    ["no switchport port-security mac-address <mac>",(dd,a)=>each(x=>{x.ps.macs=x.ps.macs.filter(y=>y.mac!==a[0].toLowerCase())})],
    ["switchport port-security violation <word>",(dd,a)=>{const v=["protect","restrict","shutdown"].find(x=>x.startsWith(a[0].toLowerCase()));if(!v)return inval(3);each(x=>{x.ps.violation=v})}],
    ["spanning-tree portfast",()=>each(x=>{x.portfast=true;if(!S.range||x.name===S.range[0])o(`%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION\n\n%Portfast has been configured on ${x.name} but will only\n have effect when the interface is in a non-trunking mode.`)})],["no spanning-tree portfast",()=>each(x=>{x.portfast=false})],
    ["spanning-tree bpduguard enable",()=>each(x=>{x.bpduguard=true})],["no spanning-tree bpduguard",()=>each(x=>{x.bpduguard=false})],["no spanning-tree bpduguard enable",()=>each(x=>{x.bpduguard=false})]
  ]:[
    ["ip address <ip> <mask>",(dd,a)=>{if(sub&&!i.enc){o("% Configure encapsulation on this sub-interface before assigning an IP address.");return}setIp(dd,a)}],["no ip address",()=>{const x=cur();x.ip=null;x.mask=null}],
    ["ip address dhcp",()=>o("% DHCP client interfaces are not part of this lab: give the interface a static address")],
    ...(d.kind==="router"?[
      ["ip helper-address <ip>",(dd,a)=>{cur().helper=ip2n(a[0])}],["no ip helper-address",()=>{cur().helper=null}],["no ip helper-address <ip>",()=>{cur().helper=null}],
      ["ip access-group <word> in",(dd,a)=>{cur().acl.in=a[0]}],["ip access-group <word> out",(dd,a)=>{cur().acl.out=a[0]}],["no ip access-group <word> in",()=>{cur().acl.in=null}],["no ip access-group <word> out",()=>{cur().acl.out=null}],
      ["ip nat inside",()=>{cur().nat="inside"}],["ip nat outside",()=>{cur().nat="outside"}],["no ip nat inside",()=>{cur().nat=null}],["no ip nat outside",()=>{cur().nat=null}],
      ["ip ospf cost <n>",(dd,a)=>{cur().ospf.cost=+a[0]}],["no ip ospf cost",()=>{cur().ospf.cost=null}],["ip ospf hello-interval <n>",(dd,a)=>{cur().ospf.hello=+a[0]}],["no ip ospf hello-interval",()=>{cur().ospf.hello=10}],
      ["ip ospf dead-interval <n>",(dd,a)=>{cur().ospf.dead=+a[0]}],["no ip ospf dead-interval",()=>{cur().ospf.dead=null}],["ip ospf priority <n>",(dd,a)=>{if(+a[0]>255)return inval(3);cur().ospf.pri=+a[0]}],
      ["ip ospf <n> area <word>",(dd,a)=>{if(!dd.ospf)dd.ospf={pid:a[0],rid:"",nets:[],passive:[],active:[],passiveDefault:false,defOrig:false,defAlways:false};cur().ospf.area=a[1]}],["no ip ospf <n> area <word>",()=>{cur().ospf.area=null}],
      ["ipv6 address <v6>",(dd,a)=>{const p=pfx6(a[0]),x=cur();if(!x.v6.some(y=>y.a===p.a))x.v6.push(p)}],["ipv6 address <v6a> link-local",(dd,a)=>{cur().v6ll=v6(a[0])}],["no ipv6 address",()=>{const x=cur();x.v6=[];x.v6ll=null}],["no ipv6 address <v6>",(dd,a)=>{const p=pfx6(a[0]);cur().v6=cur().v6.filter(y=>y.a!==p.a)}],
      ["ipv6 enable",()=>{cur().v6on=true}],["no ipv6 enable",()=>{cur().v6on=false}],
      ...(sub?[["encapsulation dot1Q <n>",(dd,a)=>{const v=+a[0];if(v<1||v>4094)return inval(2);cur().enc={vlan:v,native:false}}],["encapsulation dot1Q <n> native",(dd,a)=>{cur().enc={vlan:+a[0],native:true}}],["no encapsulation dot1Q",()=>{const x=cur();x.enc=null;x.ip=null;x.mask=null}]]:[])
    ]:[])
  ]),...CFGCOMMON]};
const PROTO=d=>{const p=S.proto==="eigrp"?d.eigrp:d.ospf;if(!p)return CFGCOMMON;const isO=S.proto==="ospf";return[
  ...(isO?[["network <ip> <wild> area <word>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.ospf.nets=dd.ospf.nets.filter(s=>!(s.net===net(n,~w>>>0)&&s.wild===w));dd.ospf.nets.push({net:net(n,~w>>>0),wild:w,area:a[2]})}],
    ["no network <ip> <wild> area <word>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.ospf.nets=dd.ospf.nets.filter(s=>!(s.net===net(n,~w>>>0)&&s.wild===w))}],
    ["router-id <ip>",(dd,a)=>{dd.ospf.rid=a[0];if(RT.adj.ospf)o("% OSPF: Reload or use \"clear ip ospf process\" command, for this to take effect")}],["no router-id",dd=>{dd.ospf.rid=""}],
    ["default-information originate",dd=>{dd.ospf.defOrig=true;dd.ospf.defAlways=false}],["default-information originate always",dd=>{dd.ospf.defOrig=true;dd.ospf.defAlways=true}],["no default-information originate",dd=>{dd.ospf.defOrig=false}],
    ["auto-cost reference-bandwidth <n>",()=>o("% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.")]]
   :[["network <ip>",(dd,a)=>{const n=ip2n(a[0]);dd.eigrp.nets=dd.eigrp.nets.filter(s=>s.net!==net(n,classful(n)));dd.eigrp.nets.push({net:net(n,classful(n)),wild:null})}],
    ["network <ip> <wild>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.eigrp.nets.push({net:net(n,~w>>>0),wild:w})}],["no network <ip>",(dd,a)=>{dd.eigrp.nets=dd.eigrp.nets.filter(s=>s.net!==net(ip2n(a[0]),classful(ip2n(a[0]))))}],
    ["no network <ip> <wild>",(dd,a)=>{const n=ip2n(a[0]),w=ip2n(a[1]);dd.eigrp.nets=dd.eigrp.nets.filter(s=>!(s.net===net(n,~w>>>0)&&s.wild===w))}],
    ["auto-summary",dd=>{dd.eigrp.autosum=true}],["no auto-summary",dd=>{dd.eigrp.autosum=false}],["eigrp router-id <ip>",(dd,a)=>{dd.eigrp.rid=a[0]}]]),
  ["passive-interface default",()=>{p.passiveDefault=true;p.active=[]}],["no passive-interface default",()=>{p.passiveDefault=false;p.passive=[]}],
  ["passive-interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0]);if(!i)return inval(1);if(!p.passive.includes(i.name))p.passive.push(i.name);p.active=p.active.filter(n=>n!==i.name)}],
  ["no passive-interface <if...>",(dd,a)=>{const i=resolveIf(dd,a[0]);if(!i)return inval(2);p.passive=p.passive.filter(n=>n!==i.name);if(!p.active.includes(i.name))p.active.push(i.name)}],
  ...CFGCOMMON]};
const LINE=()=>[["password <text...>",(dd,a)=>{dd.lines[S.line].pw=a[0].replace(/^7\s+/,"")}],["no password",dd=>{dd.lines[S.line].pw=""}],["login",dd=>{dd.lines[S.line].login="line"}],["login local",dd=>{dd.lines[S.line].login="local"}],["no login",dd=>{dd.lines[S.line].login=""}],
  ["transport input <text...>",(dd,a)=>{if(S.line!=="vty")return inval(0);const t=a[0].toLowerCase().split(/\s+/).map(w=>["ssh","telnet","all","none"].find(x=>x.startsWith(w)));if(t.some(x=>!x))return inval(2);dd.lines.vty.transport=t.join(" ")}],
  ["exec-timeout <n> <n>",(dd,a)=>{dd.lines[S.line].timeout=a[0]+" "+a[1]}],["exec-timeout <n>",(dd,a)=>{dd.lines[S.line].timeout=a[0]+" 0"}],["logging synchronous",dd=>{dd.lines[S.line].sync=true}],["no logging synchronous",dd=>{dd.lines[S.line].sync=false}],
  ["access-class <word> in",(dd,a)=>{if(S.line!=="vty")return inval(0);dd.lines.vty.acl=a[0]}],["no access-class <word> in",dd=>{dd.lines.vty.acl=null}],["history size <n>",()=>{}],["privilege level <n>",()=>{}],...CFGCOMMON];
const DHCP=()=>{const p=S.d.dhcp.pools[S.pool];return[["network <ip> <mask>",(dd,a)=>{const m=ip2n(a[1]);if(mlen(m)<0)return inval(2);p.net=net(ip2n(a[0]),m);p.mask=m}],["network <ip> /<n>",(dd,a)=>{const m=m2n(+a[1]);p.net=net(ip2n(a[0]),m);p.mask=m}],
  ["default-router <ip>",(dd,a)=>{p.gw=ip2n(a[0])}],["dns-server <ip>",(dd,a)=>{p.dns=ip2n(a[0])}],["domain-name <word>",(dd,a)=>{p.domain=a[0]}],["lease <n>",(dd,a)=>{p.lease=+a[0]}],["lease infinite",()=>{p.lease="infinite"}],
  ["no default-router",()=>{p.gw=null}],["no dns-server",()=>{p.dns=null}],["no network",()=>{p.net=null;p.mask=null}],...CFGCOMMON]};
const NACL=()=>{const name=S.acl,type=S.mode;return[["permit <text...>",(dd,a)=>aclAdd(dd,name,type,"permit "+a[0])],["deny <text...>",(dd,a)=>aclAdd(dd,name,type,"deny "+a[0])],["remark <text...>",(dd,a)=>aclAdd(dd,name,type,"remark "+a[0])],
  ["<n> permit <text...>",(dd,a)=>aclAdd(dd,name,type,"permit "+a[1],+a[0])],["<n> deny <text...>",(dd,a)=>aclAdd(dd,name,type,"deny "+a[1],+a[0])],
  ["no <n>",(dd,a)=>{const acl=dd.acls[name];let seq=0;acl.entries=acl.entries.filter(e=>{seq+=10;return(e.seq||seq)!==+a[0]})}],...CFGCOMMON]};
const VLAN=()=>[["name <word>",(dd,a)=>{if(S.vlan===1)return o("Default VLAN 1 may not have its name changed.");dd.vlans[S.vlan]=a[0]}],["no name",dd=>{dd.vlans[S.vlan]="VLAN"+String(S.vlan).padStart(4,"0")}],...CFGCOMMON];
const TABLE={
  user:d=>[["enable",()=>enable()],...EXEC_ALL,...SHOW_ALL,...(d.kind==="switch"?SHOW_SW:[])],
  priv:d=>[["enable",()=>{}],...EXEC_PRIV,...EXEC_ALL,...SHOW_ALL,...SHOW_PRIV,...(d.kind==="router"?SHOW_R:SHOW_SW)],
  config:GLOBAL,if:IFCMDS,router:PROTO,line:LINE,vlan:VLAN,dhcp:DHCP,std:NACL,ext:NACL
};
function enable(){const d=S.d;if(d.secret||d.epw){S.ask={type:"pw",tries:0};o("Password: ");return}if(S.remote){o("% No password set");return}S.mode="priv"}
function doCmd(txt){const keep={mode:S.mode,iface:S.iface,range:S.range,acl:S.acl,pool:S.pool,vlan:S.vlan,line:S.line,proto:S.proto};S.mode="priv";exec(txt,true);if(S&&S.mode==="priv")Object.assign(S,keep)}

/* ---------------- running a line ---------------- */
function filterOut(start,f){const lines=say.splice(start);const m=/^\s*(include|exclude|begin|section|count)\s+(.+)$/i.exec(f)||/^\s*(i|in|inc|e|ex|exc|b|be|beg|s|se|sec|c|co|cou)\w*\s+(.+)$/i.exec(f);
  if(!m){o("% Invalid input detected at '^' marker.");return}const kind={i:"include",e:"exclude",b:"begin",s:"section",c:"count"}[m[1][0].toLowerCase()];let re;try{re=new RegExp(m[2].trim())}catch{re=new RegExp(m[2].trim().replace(/[.*+?^${}()|[\]\\]/g,"\\$&"))}
  if(kind==="include")oo(lines.filter(l=>re.test(l)));else if(kind==="exclude")oo(lines.filter(l=>!re.test(l)));else if(kind==="count")o(`Number of lines which match regexp = ${lines.filter(l=>re.test(l)).length}`);
  else if(kind==="begin"){const k=lines.findIndex(l=>re.test(l));if(k>=0)oo(lines.slice(k))}
  else{let on=false;lines.forEach(l=>{if(!/^\s/.test(l))on=re.test(l);if(on)o(l)})}}
function exec(raw,nested){
  const pipe=raw.indexOf("|");let filt=null;if(pipe>=0&&/^\s*(do\s+)?sh/i.test(raw)&&(S.mode==="user"||S.mode==="priv"||nested)){filt=raw.slice(pipe+1);raw=raw.slice(0,pipe)}
  const toks=tokenize(raw);if(!toks.length)return;
  const before=states();const start=say.length;
  const pats=TABLE[S.mode](S.d);let r=match(pats,toks);
  if(r.err&&!["user","priv","config"].includes(S.mode)){const g=match(GLOBAL(S.d),toks);if(!g.err){S.mode="config";S.iface=null;S.range=null;r=g}}
  if(r.err==="invalid"||r.err==="ambiguous"){
    if(r.err==="ambiguous")return o(`% Ambiguous command:  "${raw.trim()}"`);
    if((S.mode==="user"||S.mode==="priv")&&toks.length===1&&!nested){
      if(S.d.lookup){o(`Translating "${toks[0].t}"...domain server (255.255.255.255)`);return o("% Unknown command or computer name, or unable to find computer address")}
      return o("% Invalid input detected at '^' marker.")}
    o(" ".repeat(prompt().length+toks[r.at].at)+"^");return o("% Invalid input detected at '^' marker.")}
  if(r.err==="incomplete")return o("% Incomplete command.");
  S._err=null;RT.aclErr=null;const dev=S.d;r.h(dev,r.args);
  if(S&&S._err!=null){const k=S._err<0?Math.min(toks.length-1,(RT.aclErr||0)+(r.args.length&&/^(access-list)/i.test(toks[0].t)?2:1)):S._err;o(" ".repeat(prompt().length+(toks[k]?toks[k].at:0))+"^");o("% Invalid input detected at '^' marker.");S._err=null}
  if(filt!=null)filterOut(start,filt);
  if(!S||S.d===dev)diff(before);else diff(before);
}
function answer(raw){
  const a=S.ask,v=raw.trim().toLowerCase();S.ask=null;
  if(a.type==="login"){if(raw===S.d.lines.con.pw)return;a.tries=(a.tries||0)+1;if(a.tries>=3){o("% Bad passwords");S=null;return}S.ask=a;o("Password: ");return}
  if(a.type==="pw"){const d=S.d;if(raw===(d.secret||d.epw)){S.mode="priv";return}a.tries++;if(a.tries>=3){o("% Bad secrets");return}S.ask=a;o("Password: ");return}
  if(a.type==="vtyuser"){a.user=raw.trim();S.ask={...a,type:"vtypw"};o("Password: ");return}
  if(a.type==="vtypw"){const td=a.next.d,vty=td.lines.vty,good=vty.login==="local"?(td.users[a.user]&&td.users[a.user].pw===raw):raw===vty.pw;
    if(good)return enterRemote(a.next,vty.login==="local"?a.user:null);a.tries++;if(a.tries>=3){oo(["% Login invalid","",`[Connection to ${a.next.remote.addr} closed by foreign host]`]);return}
    o(vty.login==="local"?"% Login invalid\n":"% Bad passwords\n");if(vty.login==="local"){S.ask={...a,type:"vtyuser"};o("Username: ")}else{S.ask=a;o("Password: ")}return}
  if(a.type==="sshpw"){const td=a.next.d,u=td.users[a.user];if(td.lines.vty.login==="local"&&u&&u.pw===raw){if(td.motd)o(td.motd);return enterRemote(a.next,a.user)}
    a.tries++;if(a.tries>=3){o(`% Authentication failed.`);return}S.ask=a;o("Password: ");return}
  if(a.type==="copy"){if(v===""||"startup-config".startsWith(v))save();else o("%Error opening "+raw.trim()+" (Invalid argument)");return}
  if(a.type==="copyback"){if(v===""||"running-config".startsWith(v)){const s=unsnap(saved[S.d.id]);Object.assign(D[S.d.id],s);S.d=D[S.d.id];o(`${(saved[S.d.id]||"").length} bytes copied in 0.416 secs`)}return}
  if(a.type==="savefirst"){if(v.startsWith("y"))save();else if(!v.startsWith("n")){S.ask=a;o("% Please answer 'yes' or 'no'.");return o("System configuration has been modified. Save? [yes/no]: ")}S.ask={type:"reload"};return o("Proceed with reload? [confirm]")}
  if(a.type==="reload"){if(v===""||v.startsWith("y")){const id=S.d.id;D[id]=saved[id]?unsnap(saved[id]):factory(id);D[id].ifs.forEach(i=>{if(i.errdis)i.errdis=false});RT.arp[id].clear();RT.logs[id]=[];if(id==="R1")RT.nat.length=0;
    let s=S;while(s.prev)s=s.prev;S={d:D[id],mode:"user",hist:s.hist||[]};if(s.d.id!==id){S=s}
    oo(["","System Bootstrap, Version 15.2 (simulated)","Copyright (c) 1986-2026 by cisco Systems, Inc.","","Reading flash:image.bin ... [OK]","Self decompressing the image : ######################## [OK]","","Press RETURN to get started!",""]);if(S.d.motd)o(S.d.motd);RT.adj.ospf=ospfUp();RT.adj.eigrp=eigrpUp()}return}
  if(a.type==="erase"){if(v===""||v.startsWith("y")){saved[S.d.id]=null;o("[OK]");o("Erase of nvram: complete");sys(S.d,"%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram")}return}
  if(a.type==="rsa"){const n=v===""?512:+v;if(!n)return o("% Invalid key size");return rsaMake(S.d,n)}
  if(a.type==="zeroize"){if(v.startsWith("y")){S.d.rsa=0;S.d.sshv="1.99";sys(S.d,"%SSH-5-DISABLED: SSH 1.99 has been disabled")}return}
  if(a.type==="clearctr"){if(v===""||v.startsWith("y"))[...RT.ctr.keys()].filter(k=>k.startsWith(a.dev+"/")).forEach(k=>RT.ctr.delete(k));return}
  if(a.type==="ospfclr"){if(v.startsWith("y")){RT.adj.ospf=false;if(ospfUp())sys(D.R1,`%OSPF-5-ADJCHG: Process ${D.R1.ospf.pid}, Nbr 2.2.2.2 on GigabitEthernet0/1 from FULL to DOWN, Neighbor Down: Interface down or detached`)}return}
}

/* ---------------- lab guide ---------------- */
const CH=[
  ["ospf","OSPF to R2","On R1: address Gi0/1 as 10.0.0.1/30, bring it up, run OSPF in area 0 on it, then ping 172.16.1.1.",
    ["interface g0/1","ip address 10.0.0.1 255.255.255.252","no shutdown","router ospf 1","network 10.0.0.0 0.0.0.3 area 0","do ping 172.16.1.1"]],
  ["vlan","A VLAN for users","On SW1: create VLAN 10 named USERS and make Fa0/2 an access port in it.",["vlan 10","name USERS","interface fa0/2","switchport mode access","switchport access vlan 10"]],
  ["dhcp","DHCP for PC2","PC2 asks for an address on SW1 Fa0/3. Give R1 Gi0/0 an address on that LAN, add a DHCP pool for the subnet, then ping PC2's lease from R1.",
    ["interface g0/0","ip address 192.168.1.1 255.255.255.0","no shutdown","ip dhcp excluded-address 192.168.1.1 192.168.1.20","ip dhcp pool LAN","network 192.168.1.0 255.255.255.0","default-router 192.168.1.1","do show ip dhcp binding"]],
  ["stick","Router on a stick","Put PC1 in VLAN 10, trunk SW1 Fa0/1, and route VLAN 10 on R1 through sub-interface Gi0/0.10 (192.168.1.1/24 works). Ping PC1 from R1.",
    ["SW1: interface fa0/1","SW1: switchport mode trunk","R1: interface g0/0.10","R1: encapsulation dot1Q 10","R1: ip address 192.168.1.1 255.255.255.0","R1: do ping 192.168.1.10"]],
  ["ssh","SSH into SW1","Give SW1 a management address and gateway, a domain name, RSA keys, a local user, and SSH-only vty lines. Then from R1: ssh -l <user> <SW1 address>.",
    ["interface vlan 1","ip address 192.168.1.2 255.255.255.0","no shutdown","ip default-gateway 192.168.1.1","ip domain-name lab.local","crypto key generate rsa general-keys modulus 1024","username joel privilege 15 secret quest","line vty 0 4","login local","transport input ssh"]],
  ["nat","PAT out to R2","R2 has no route back to your LAN unless you advertise it. Instead, translate: mark Gi0/0 inside and Gi0/1 outside, permit the LAN in ACL 1, and overload Gi0/1. Then ping 172.16.1.1 from SW1.",
    ["access-list 1 permit 192.168.1.0 0.0.0.255","interface g0/0","ip nat inside","interface g0/1","ip nat outside","ip nat inside source list 1 interface g0/1 overload"]],
  ["acl","Stop a ping","Write an extended ACL on R1 that denies ICMP to 172.16.1.1 but permits everything else, apply it in on Gi0/0, then ping 172.16.1.1 from SW1 and watch it fail.",
    ["access-list 101 deny icmp any host 172.16.1.1","access-list 101 permit ip any any","interface g0/0","ip access-group 101 in","do show access-lists"]],
  ["portsec","Catch a rogue laptop","Turn on port security on SW1 Fa0/2 with sticky MAC learning. Then type lab rogue in the shell (outside the router) to swap PC1 for a rogue laptop, and watch the port shut down.",
    ["interface fa0/2","switchport mode access","switchport port-security","switchport port-security mac-address sticky","(back in the shell) lab rogue","do show port-security interface fa0/2"]],
  ["eigrp","EIGRP beside OSPF","R2 also runs EIGRP in AS 100. Bring up an EIGRP neighbour and see which route wins in show ip route, and why.",["router eigrp 100","network 10.0.0.0 0.0.0.3","no auto-summary","do show ip route 172.16.0.0"]],
  ["ipv6","IPv6 to R2","Give R1 Gi0/1 2001:db8:12::1/64, add a static route to 2001:db8:172::/48 via R2, and ping 2001:db8:172::1.",["interface g0/1","ipv6 address 2001:db8:12::1/64","ipv6 route 2001:db8:172::/48 2001:db8:12::2","do ping 2001:db8:172::1"]],
  ["save","Write memory","Save a device's configuration so it survives a reload.",["copy running-config startup-config"]]];
function labText(arg){const got=typeof FX!=="undefined"?FX.got():{};arg=(arg||"").toLowerCase();
  if(arg==="reset"){D={R1:factory("R1"),SW1:factory("SW1")};saved.R1=saved.SW1=null;Object.values(RT.arp).forEach(m=>m.clear());RT.nat.length=0;RT.ctr.clear();RT.logs={R1:[],SW1:[]};RT.adj={ospf:false,eigrp:false};rogue=false;S=null;return["Lab reset: R1 and SW1 are back to factory defaults, PC1 is back on Fa0/2."]}
  if(arg==="rogue"){const before=states(),n0=RT.logs.SW1.length;rogue=!rogue;const p=ifc(D.SW1,"FastEthernet0/2");if(p.ps)p.ps.block=false;const keep=say.length;diff(before);say.length=keep;const logs=RT.logs.SW1.slice(n0);
    return[rogue?"A rogue laptop (MAC dead.beef.0bad) is now plugged into SW1 Fa0/2 in place of PC1.":"PC1 is plugged back into SW1 Fa0/2."+(p.errdis?" The port stays err-disabled until you shutdown and no shutdown it.":""),...logs.map(l=>"SW1: "+l)]}
  if(/^\d+$/.test(arg)){const c=CH[+arg-1];if(!c)return["lab: pick a challenge from 1 to "+CH.length];return[`Challenge ${arg}: ${c[1]}`,c[2],"","One way to do it:",...c[3].map(x=>"  "+x),"","Prompts change as you go: R1> R1# R1(config)# R1(config-if)# and so on."]}
  return["Cisco lab (simulated in your browser)","",
    "  PC1 192.168.1.10 (static) --Fa0/2--+",
    "                                     SW1 --Fa0/1---Gi0/0-- R1 --Gi0/1-------Gi0/0-- R2",
    "  PC2 (DHCP client) --------Fa0/3--+                          10.0.0.0/30         172.16.0.0/16",
    "","R2 is ready: 10.0.0.2/30 and 2001:db8:12::2/64, OSPF area 0 and EIGRP AS 100, NTP server.","",
    "Challenges (lab <n> shows hints):",...CH.map((c,k)=>`  [${got[c[0]]?"x":" "}] ${k+1}. ${c[1]}`),"",
    "Connect with ssh R1 or ssh SW1. Abbreviations work (sh ip int br), ? lists options, Tab completes,",
    "and show commands take filters: show run | include ip. lab rogue swaps PC1 for a rogue laptop; lab reset starts over."]}

/* ---------------- public interface for the terminal ---------------- */
return{
  hosts:["R1","SW1"],
  connect(id){const d=D[id];S={d,mode:"user",iface:null,ask:null,hist:[],prev:null};say.length=0;RT.adj.ospf=ospfUp();RT.adj.eigrp=eigrpUp();
    oo([`Connected to the ${id} console (simulated lab, nothing here touches a real device).`,"Press RETURN to get started!",""]);if(d.motd)o(d.motd);
    if(d.lines.con.login==="line"&&d.lines.con.pw){oo(["","User Access Verification",""]);S.ask={type:"login",tries:0};o("Password: ")}
    else if(d.lines.con.login==="local"&&Object.keys(d.users).length){oo(["","User Access Verification",""]);S.ask={type:"login",tries:0};o("Password: ")}
    return say.splice(0)},
  active:()=>!!S,
  masked:()=>!!(S&&S.ask&&/^(pw|login|vtypw|sshpw)$/.test(S.ask.type)),
  prompt:()=>S?(S.ask?"":prompt()):"",
  run(raw){say.length=0;if(!S)return[];
    if(S.ask){answer(raw);return say.splice(0)}
    if(raw.trim())S.hist.push(raw.trim());
    if(/^\s*(\^z|cntl\/z)\s*$/i.test(raw)&&!["user","priv"].includes(S.mode)){S.mode="priv";S.iface=null;S.range=null;sys(S.d,"%SYS-5-CONFIG_I: Configured from console by console");return say.splice(0)}
    exec(raw);return say.splice(0)},
  help(raw){say.length=0;if(!S)return[];
    const space=/\s$/.test(raw)||raw==="",toks=tokenize(raw);let pats=TABLE[S.mode](S.d);
    if(!["user","priv","config"].includes(S.mode)&&toks.length&&!nextWords(pats,toks.slice(0,1),null).words.length&&!match(pats,toks.slice(0,1)).h)pats=pats.concat(GLOBAL(S.d));
    if(space){const r=nextWords(pats,toks,null);if(!r.words.length&&!r.cr){o("% Unrecognized command");return say.splice(0)}
      r.words.sort().forEach(w=>o("  "+(PH[w]||w)));if(r.cr)o("  <cr>")}
    else{const last=toks.pop();const r=nextWords(pats,toks,last.t);if(!r.words.length){o("% Unrecognized command");return say.splice(0)}o(r.words.sort().join("  "))}
    return say.splice(0)},
  complete(raw){if(!S)return null;const toks=tokenize(raw);if(!toks.length||/\s$/.test(raw))return null;
    const last=toks.pop();const r=nextWords(TABLE[S.mode](S.d),toks,last.t);
    if(r.words.length===1)return raw.slice(0,last.at)+r.words[0]+" ";return null},
  lab:labText,
  reset(){labText("reset")}
};

/* ---------------- matcher (abbreviations, ambiguity, incomplete commands, ? help) ---------------- */
function tokenize(raw){const out=[],re=/\S+/g;let m;while((m=re.exec(raw)))out.push({t:m[0],at:m.index});return out}
function step(c,tok,i){
  const lo=tok.t.toLowerCase(),next=[];
  for(const x of c){
    if(x.rest>=0){next.push(x);continue}
    const w=x.w[i];if(!w)continue;
    if(w.endsWith("...>")){next.push({...x,rest:i});continue}
    if(w[0]==="<"){if(okArg(w,tok.t))next.push(x);continue}
    if(w.startsWith("-<")){if(/^-\d+$/.test(tok.t))next.push(x);continue}
    if(w.startsWith("/<")){if(/^\/\d+$/.test(tok.t))next.push(x);continue}
    if(w.toLowerCase().startsWith(lo))next.push(x)}
  const kw=next.filter(x=>x.rest<0&&x.w[i][0]!=="<");
  if(kw.some(x=>x.w[i].toLowerCase()===lo))return{c:next.filter(x=>!(x.rest<0&&x.w[i][0]!=="<")||x.w[i].toLowerCase()===lo)};
  const set=new Set(kw.map(x=>x.w[i].toLowerCase()));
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
  const x=done.sort((a,b)=>(a.rest>=0)-(b.rest>=0)||b.w.length-a.w.length)[0],args=[];
  x.w.forEach((w,k)=>{if(k>=toks.length)return;if(w[0]==="<")args.push(w.endsWith("...>")?toks.slice(k).map(z=>z.t).join(" "):toks[k].t);else if(w.startsWith("-<")||w.startsWith("/<"))args.push(toks[k].t.slice(1))});
  return{h:x.h,args};
}
function nextWords(pats,toks,partial){
  let c=pats.map(p=>({w:p[0].split(" "),rest:-1}));
  for(let i=0;i<toks.length;i++){c=step(c,toks[i],i).c;if(!c.length)return{words:[],cr:false}}
  const k=toks.length,set=new Set();let cr=false;
  c.forEach(x=>{if(x.rest>=0){set.add(x.w[x.rest]);return}const w=x.w[k];if(!w){cr=true;return}
    if(partial!=null&&(w[0]==="<"||!w.toLowerCase().startsWith(partial.toLowerCase())))return;set.add(w)});
  return{words:[...set],cr};
}
})();
