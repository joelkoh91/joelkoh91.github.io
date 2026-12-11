/* Battle effects: pixel particles on a small canvas laid over the battle field.
   BFX.play(name, ctx) runs one named effect and resolves when it ends; several can overlap. */
"use strict";
const BFX=(()=>{
const GW=192,GH=108,reduceM=matchMedia("(prefers-reduced-motion: reduce)").matches;
let cv=null,cx=null,field=null,raf=0;const live=[];
function init(){if(cx)return true;cv=document.getElementById("bfx");if(!cv)return false;field=cv.parentElement;cv.width=GW;cv.height=GH;cx=cv.getContext("2d");return true}
const at=id=>{const f=field.getBoundingClientRect(),r=document.getElementById(id).getBoundingClientRect();
  return{x:(r.left+r.width/2-f.left)/f.width*GW,y:(r.top+r.height*.55-f.top)/f.height*GH,w:Math.max(12,r.width/f.width*GW*.8),h:Math.max(12,r.height/f.height*GH*.75)}};
/* helpers */
const W=(t,a,b)=>t<a||t>b?-1:(t-a)/(b-a);
const R=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)};
const Z=2;/* one effect pixel is Z canvas pixels, to match the chunky sprites */
const px=(x,y,c,s=1)=>{if(!s)return;const q=s*Z;cx.fillStyle=c;cx.fillRect(Math.round(x-q/2),Math.round(y-q/2),q,q)};
const lerp=(a,b,u)=>a+(b-a)*u;
const ease=u=>u<.5?2*u*u:1-(-2*u+2)**2/2;
const FONT={A:"010101111101101",B:"110101110101110",C:"011100100100011",D:"110101101101110",E:"111100110100111",F:"111100110100100",G:"011100101101011",H:"101101111101101",I:"111010010010111",J:"001001001101010",K:"101101110101101",L:"100100100100111",M:"101111111101101",N:"110101101101101",O:"010101101101010",P:"110101110100100",Q:"010101101110011",R:"110101110101101",S:"011100010001110",T:"111010010010010",U:"101101101101111",V:"101101101101010",W:"101101111111101",X:"101101010101101",Y:"101101010010010",Z:"111001010100111",
  0:"111101101101111",1:"010110010010111",2:"110001010100111",3:"110001010001110",4:"101101111001001",5:"111100110001110",6:"011100111101111",7:"111001010010010",8:"111101111101111",9:"111101111001110","!":"010010010000010","?":"110001010000010",">":"100010001010100",_:"000000000000111","/":"001001010100100",".":"000000000000010","-":"000000111000000","+":"000010111010000","=":"000111000111000"," ":"000000000000000"};
function text(s,x,y,c,o="#000"){s=String(s).toUpperCase();const w=(s.length*4-1)*Z;x=Math.round(x-w/2);y=Math.round(y-5*Z/2);
  for(const pass of [0,1])[...s].forEach((ch,k)=>{const g=FONT[ch];if(!g)return;for(let j=0;j<15;j++)if(g[j]==="1"){const gx=x+(k*4+j%3)*Z,gy=y+Math.floor(j/3)*Z;
    if(pass===0){cx.fillStyle=o;cx.fillRect(gx-Z,gy,3*Z,Z);cx.fillRect(gx,gy-Z,Z,3*Z)}else{cx.fillStyle=c;cx.fillRect(gx,gy,Z,Z)}}})}
const SHAPES={crate:["kkkkk","kTwTk","kwTwk","kTwTk","kkkkk"],rock:[".kkk.","kSSsk","kSsSk",".kkk."],drop:["..k..",".kAk.","kAFAk","kAAAk",".kkk."],mail:["kkkkkk","kPkkPk","kPPPPk","kkkkkk"],x:["R...R",".R.R.","..R..",".R.R.","R...R"],wasp:[".FF.F",".kFFk","YkYkYE","kkkkk."],cup:[".kkk.","kTTTk","kTTTkk","kTTTk.",".kkk."],ice:["..F..",".FAF.","FAAAF",".FAF.","..F.."]};
const SC={k:"#1a1414",T:"#8a5a2b",w:"#c79a5a",S:"#9a948a",s:"#6d6860",A:"#5fb0e0",F:"#f4f8ff",P:"#ecdcb4",R:"#e03030",Y:"#f5c542",E:"#ff3b3b"};
const shape=(n,x,y)=>{const r=SHAPES[n];x=Math.round(x-r[0].length*Z/2);y=Math.round(y-r.length*Z/2);r.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=="."){cx.fillStyle=SC[c];cx.fillRect(x+i*Z,y+j*Z,Z,Z)}}))};

/* layers: each takes options and returns a function of t in 0..1 */
const L={
  proj:o=>t=>{const u=W(t,o.a??0,o.b??.5);if(u<0)return;const n=o.trail??6;
    for(let k=n;k>=0;k--){const v=u-k*.035;if(v<0)continue;const e=ease(v),p=o.path?o.path(e):[lerp(o.A.x,o.B.x,e),lerp(o.A.y,o.B.y,e)-Math.sin(e*Math.PI)*(o.arc??0)+(o.wob?Math.sin(e*18)*o.wob:0)];
      if(k===0){if(o.glyph)text(o.glyph,p[0],p[1]-2,o.c);else if(o.shape)shape(o.shape,p[0],p[1]);else{const z=o.size??3;px(p[0],p[1],"#1a1414",z+1);px(p[0],p[1],o.c,z);px(p[0]-z*.4,p[1]-z*.4,o.c2??"#fff",1)}}
      else if(k%2===0||!o.glyph)px(p[0]+(R(k,u)-.5)*2,p[1]+(R(k+9,u)-.5)*2,k<3?o.c:(o.c3??o.c),k<2?2:1)}},
  burst:o=>t=>{const u=W(t,o.a??.5,o.b??1);if(u<0)return;const n=o.n??18,P=o.P;
    for(let i=0;i<n;i++){if(R(i,3)<u*.8-.2)continue;const a=i/n*6.283+R(i,1),r=(o.r??16)*1.4*ease(u)*(.5+R(i,2)*.6);px(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r*.8,i%3?o.c:(o.c2??"#fff"),u<.35?3:u<.7?2:1)}},
  ring:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,r=lerp(o.r0??4,o.r1??18,ease(u)),n=Math.max(12,Math.round(r*4));
    for(let i=0;i<n;i++){if(o.dash&&i%3===0)continue;const a=i/n*6.283+(o.spin??0)*u;px(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r*(o.flat??.75),o.c,u>.8&&i%2?0:1)}},
  beam:o=>t=>{const u=W(t,o.a??0,o.b??.7);if(u<0)return;const P=o.P,w=Math.max(1,Math.round((o.w??10)*Math.sin(u*Math.PI))),top=P.y+P.h*.5;
    cx.globalAlpha=.85;cx.fillStyle=o.c;cx.fillRect(Math.round(P.x-w/2),0,w,Math.round(top));cx.fillStyle=o.c2??"#fff";cx.fillRect(Math.round(P.x-w/4),0,Math.max(1,Math.round(w/2)),Math.round(top));cx.globalAlpha=1;
    for(let i=0;i<8;i++)px(P.x+(R(i,u*7|0)-.5)*w*2.4,top*R(i+4,u*7|0),"#fff")},
  orbit:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=o.n??8,r=lerp(o.r0??18,o.r1??4,ease(u));
    for(let i=0;i<n;i++){const a=i/n*6.283+u*(o.spin??9);const x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r*(o.flat??.6);if(o.glyph)text(o.glyph,x,y-2,o.c);else{px(x,y,o.c,3);px(x,y,o.c2??"#fff",1)}}},
  rain:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=o.n??6;
    for(let i=0;i<n;i++){const s=i/n*.55,v=W(u,s,s+.45);if(v<0)continue;const x=P.x+(R(i,5)-.5)*P.w,y=lerp(-6,P.y+(R(i,6)-.3)*P.h*.4,v*v);
      if(v>=.98){for(let k=0;k<4;k++)px(x+(k-1.5)*3,y+2,o.c??"#fff")}else if(o.glyph)text(o.glyph,x,y,o.c);else shape(o.shape,x,y)}},
  rise:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=o.n??10;
    for(let i=0;i<n;i++){const s=R(i,8)*.5,v=W(u,s,s+.5);if(v<0)continue;const x=P.x+(R(i,7)-.5)*P.w,y=P.y+P.h*.4-v*P.h*1.1;
      if(i%3===0){px(x,y-1,o.c);px(x-1,y,o.c);px(x+1,y,o.c);px(x,y+1,o.c);px(x,y,o.c2??"#fff")}else px(x,y,i%2?o.c:(o.c2??"#fff"),2)}},
  spikes:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,g=P.y+P.h*.5,n=o.n??7,hh=Math.sin(u*Math.PI)*(o.h??16);
    for(let i=0;i<n;i++){const x=P.x+(i-(n-1)/2)*(P.w/n),h=Math.round(hh*(.6+R(i,4)*.6));for(let y=0;y<h;y+=Z){const w=Math.max(1,Math.round((h-y)/h*4))*Z;cx.fillStyle="#1a1414";cx.fillRect(Math.round(x-w/2)-Z,Math.round(g-y),w+2*Z,Z);cx.fillStyle=o.c??"#9a948a";cx.fillRect(Math.round(x-w/2),Math.round(g-y),w,Z)}}},
  flash:o=>t=>{const u=W(t,o.a??0,o.b??.3);if(u<0)return;cx.globalAlpha=(1-u)*(o.al??.6);cx.fillStyle=o.c??"#fff";cx.fillRect(0,0,GW,GH);cx.globalAlpha=1},
  rays:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=o.n??12;
    for(let i=0;i<n;i++){const a=i/n*6.283+u*.8,r0=4+u*10,r1=r0+8+u*14;for(let r=r0;r<r1;r+=1.5)px(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r*.75,i%2?o.c:(o.c2??"#fff"))}},
  text:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;if(u>.85&&Math.floor(u*40)%2)return;text(o.s,o.P.x+(o.dx??0),o.P.y-(o.dy??8)-u*(o.rise??8),o.c,o.o)},
  web:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=o.n??7;
    for(let i=0;i<n;i++){const a=[P.x+(R(i,1)-.5)*P.w*1.4,P.y+(R(i,2)-.5)*P.h*1.2],b=[P.x+(R(i,3)-.5)*P.w*1.4,P.y+(R(i,4)-.5)*P.h*1.2],L2=Math.min(1,u*1.6);
      for(let s=0;s<=L2;s+=.04)px(lerp(a[0],b[0],s),lerp(a[1],b[1],s),i%2?o.c:(o.c2??"#fff"))}},
  scan:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,y=P.y-P.h*.7+(u*2%1)*P.h*1.4;cx.fillStyle=o.c;cx.fillRect(Math.round(P.x-P.w*.7),Math.round(y),Math.round(P.w*1.4),Z);
    for(let i=0;i<5;i++)px(P.x+(R(i,u*9|0)-.5)*P.w*1.2,y+(R(i+3,u*9|0)-.5)*6,o.c2??"#fff")},
  cone:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const n=o.n??60,dx=o.B.x-o.A.x,dy=o.B.y-o.A.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
    for(let i=0;i<n;i++){const s=u*1.5-R(i,1)*.6;if(s<0||s>1)continue;const sp=(R(i,2)-.5)*s*(o.spread??22),x=o.A.x+dx*s+nx*sp,y=o.A.y+dy*s+ny*sp;
      const c=s<.3?"#fff36a":s<.6?(o.c??"#ff9a2a"):(o.c2??"#d0302a");px(x,y,c,s<.5?2:3)}},
  chain:o=>t=>{const u=W(t,o.a??0,o.b??1);if(u<0)return;const P=o.P,n=10,r=lerp(o.r0??26,o.r1??11,ease(Math.min(1,u*1.4)));
    for(let i=0;i<n;i++){const a=i/n*6.283,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r*.7;cx.fillStyle="#1a1414";cx.fillRect(Math.round(x-4),Math.round(y-3),8,6);cx.fillStyle=o.c??"#c8ccd4";cx.fillRect(Math.round(x-2),Math.round(y-1),4,2)}},
  slash:o=>t=>{const u=W(t,o.a??0,o.b??.45);if(u<0)return;const P=o.P;for(let k=0;k<3;k++){const v=u-k*.12;if(v<0)continue;
    for(let s=0;s<=v;s+=.03){const a=-2.4+s*2.6,r=P.w*.55;px(P.x+Math.cos(a)*r-P.w*.1,P.y+Math.sin(a)*r+P.h*.1,k?"#f5c542":"#fff",k?1:2)}}}
};

/* effect recipes: J is Joel, E is the enemy */
const S=(J,E)=>({
  swing:{ms:650,shake:true,L:[L.slash({P:E}),L.burst({P:E,c:"#f5c542",a:.3,b:.8,r:12}),L.ring({P:E,c:"#fff",a:.3,b:.65,r0:2,r1:12})]},
  guidance:{ms:950,L:[L.beam({P:E,c:"#f5c542",a:0,b:.75}),L.text({P:E,s:">_",c:"#9dff9d",a:.15,b:.9,dy:E.h*.6}),L.burst({P:E,c:"#f5c542",a:.5,b:1})]},
  subnet:{ms:900,L:[L.proj({A:J,B:E,c:"#5fd88a",glyph:"/24",a:0,b:.5,arc:8}),L.ring({P:E,c:"#5fd88a",a:.45,b:1,r0:3,r1:16,dash:true}),L.burst({P:E,c:"#5fd88a",a:.5,b:1})]},
  link:{ms:950,L:[0,.12,.24,.36].map(a=>L.proj({A:J,B:E,c:"#4fd4c4",a,b:a+.4,trail:3,size:2})).concat([L.burst({P:E,c:"#4fd4c4",a:.7,b:1})])},
  serpent:{ms:1000,L:[L.proj({A:J,B:E,c:"#f2cf47",glyph:"PY",a:0,b:.5,wob:5}),L.orbit({P:E,c:"#3b6fb0",c2:"#f2cf47",a:.45,b:1,r0:18,r1:4,n:10})]},
  policy:{ms:1000,L:[L.ring({P:J,c:"#4fa3ff",a:0,b:.4,r0:6,r1:16}),...[-6,0,6].map((d,i)=>L.proj({A:J,B:{x:E.x,y:E.y+d},c:"#4fa3ff",c2:"#dff2ff",a:.3+i*.06,b:.7+i*.06,arc:6+i*4})),L.burst({P:E,c:"#4fa3ff",a:.75,b:1})]},
  detect:{ms:950,L:[L.scan({P:E,c:"#e03030",a:0,b:.7}),L.text({P:E,s:"!",c:"#ff3b3b",a:.5,b:1,dy:E.h*.6}),L.burst({P:E,c:"#e03030",a:.6,b:1,n:12})]},
  augury:{ms:1000,L:[L.orbit({P:J,c:"#b08cff",a:0,b:.45,r0:14,r1:8,n:6}),L.beam({P:E,c:"#9b6be0",a:.35,b:.95,w:8}),L.burst({P:E,c:"#b08cff",a:.7,b:1})]},
  spf:{ms:1000,L:[L.proj({A:J,B:E,c:"#4fd4c4",a:0,b:.6,path:e=>{const k=[[J.x,J.y],[lerp(J.x,E.x,.33),J.y-18],[lerp(J.x,E.x,.66),E.y+14],[E.x,E.y]],s=Math.min(2.999,e*3),i=Math.floor(s),f=s-i;return[lerp(k[i][0],k[i+1][0],f),lerp(k[i][1],k[i+1][1],f)]}}),
    ...[[lerp(J.x,E.x,.33),J.y-18],[lerp(J.x,E.x,.66),E.y+14]].map(([x,y])=>L.ring({P:{x,y},c:"#4fd4c4",a:0,b:.7,r0:2,r1:3})),L.burst({P:E,c:"#4fd4c4",a:.6,b:1})]},
  revive:{ms:1100,L:[...[0,.1,.2].map(a=>L.proj({A:E,B:J,c:"#6de08a",a,b:a+.45,arc:10,trail:4,size:2})),L.rise({P:J,c:"#6de08a",a:.45,b:1}),L.burst({P:E,c:"#2a9a5a",a:0,b:.4,n:10,r:8})]},
  toll:{ms:1000,L:[L.ring({P:{x:E.x,y:E.y-E.h*.55},c:"#c8ccd4",a:0,b:.6,r0:4,r1:14}),L.ring({P:{x:E.x,y:E.y-E.h*.55},c:"#8a929e",a:.2,b:.8,r0:4,r1:20}),L.text({P:E,s:"END TASK",c:"#dfe4ec",a:.3,b:1,dy:E.h*.7}),L.burst({P:E,c:"#4a4f57",c2:"#c8ccd4",a:.55,b:1,n:16,r:14})]},
  ward:{ms:1000,L:[L.ring({P:J,c:"#f5c542",a:0,b:.5,r0:28,r1:12,spin:4}),L.ring({P:J,c:"#fff8e6",a:.2,b:.8,r0:6,r1:18,dash:true}),L.rise({P:J,c:"#f5c542",a:.4,b:1,n:8})]},
  glyph:{ms:1000,L:[L.ring({P:{x:E.x,y:E.y+E.h*.45},c:"#e03030",a:0,b:.5,r0:16,r1:16,flat:.3,spin:3}),L.ring({P:{x:E.x,y:E.y+E.h*.45},c:"#f5c542",a:0,b:.5,r0:11,r1:11,flat:.3,spin:-3,dash:true}),L.flash({c:"#e03030",a:.5,b:.75,al:.35}),L.burst({P:E,c:"#e03030",a:.5,b:1,n:24,r:18}),L.text({P:E,s:"DENY",c:"#fff",a:.55,b:1,dy:E.h*.6})]},
  guardians:{ms:1100,L:[L.orbit({P:E,c:"#dff2ff",c2:"#5fd8ff",a:0,b:.85,r0:24,r1:6,n:6,spin:12}),L.burst({P:E,c:"#5fd8ff",a:.75,b:1})]},
  balance:{ms:950,L:[...[-16,0,16].map((d,i)=>L.proj({A:J,B:E,c:"#5fd8ff",a:i*.05,b:.55+i*.05,arc:d})),L.burst({P:E,c:"#5fd8ff",a:.6,b:1})]},
  stone:{ms:1000,shake:true,L:[L.spikes({P:E,a:.1,b:.8,h:20}),L.burst({P:{x:E.x,y:E.y+E.h*.5},c:"#9a948a",a:.1,b:.6,n:14,r:16})]},
  weave:{ms:1000,L:[L.web({P:E,c:"#b08cff",a:0,b:.7}),L.burst({P:E,c:"#b08cff",a:.6,b:1})]},
  hallow:{ms:1300,shake:true,L:[L.rays({P:J,c:"#f5c542",a:0,b:.35}),L.beam({P:E,c:"#f5c542",a:.25,b:.9,w:16}),L.flash({c:"#fff8e6",a:.55,b:.85,al:.7}),L.burst({P:E,c:"#f5c542",a:.55,b:1,n:30,r:24})]},
  crates:{ms:1100,shake:true,L:[L.rain({P:E,shape:"crate",n:5,a:0,b:.85,c:"#c79a5a"}),L.burst({P:E,c:"#c79a5a",a:.7,b:1,n:12})]},
  turn:{ms:1200,L:[L.rays({P:J,c:"#fff8e6",c2:"#f5c542",a:0,b:.5,n:16}),L.flash({c:"#fff8e6",a:.35,b:.65,al:.8}),L.beam({P:E,c:"#fff8e6",c2:"#f5c542",a:.4,b:1,w:14})]},
  coffee:{ms:900,L:[L.rise({P:J,c:"#c79a5a",c2:"#f4f0e0",n:12}),L.text({P:J,s:"+HP",c:"#6de08a",a:.2,b:1,dy:J.h*.6})]},
  snapshot:{ms:1000,L:[L.ring({P:J,c:"#5fd8ff",a:0,b:.5,r0:24,r1:4,spin:-6}),L.flash({c:"#5fd8ff",a:.45,b:.7,al:.4}),L.rise({P:J,c:"#5fd8ff",a:.45,b:1})]},
  block:{ms:600,L:[L.ring({P:{x:J.x-J.w*.3,y:J.y},c:"#4fa3ff",a:0,b:.6,r0:3,r1:10}),L.burst({P:{x:J.x-J.w*.3,y:J.y},c:"#f5c542",a:0,b:.7,n:10,r:9})]},
  fizzle:{ms:500,L:[L.burst({P:{x:lerp(J.x,E.x,.6),y:lerp(J.y,E.y,.6)},c:"#9a948a",a:0,b:1,n:10,r:8})]},
  faint:{ms:700,L:[L.burst({P:E,c:"#c8ccd4",c2:"#8a929e",a:0,b:1,n:24,r:20}),L.rise({P:E,c:"#c8ccd4",a:.1,b:1,n:8})]},
  /* boss moves, keyed by module id and move number */
  "net-basics0":{ms:1100,L:[...[0,1,2,3,4].map(i=>i===3?L.proj({A:E,B:{x:lerp(E.x,J.x,.5),y:GH+8},shape:"mail",a:i*.1,b:i*.1+.5,arc:-4,trail:0}):L.proj({A:E,B:J,shape:"mail",a:i*.1,b:i*.1+.45,arc:6,trail:0})),L.burst({P:J,c:"#ecdcb4",a:.7,b:1,n:10})]},
  "net-basics1":{ms:1000,L:[L.proj({A:E,B:J,glyph:"???",c:"#b08cff",a:0,b:.5,wob:4}),L.orbit({P:J,glyph:"?",c:"#b08cff",n:4,a:.45,b:1,r0:16,r1:6})]},
  "linux0":{ms:1000,shake:true,L:[L.proj({A:E,B:J,glyph:"000",c:"#ff3b3b",a:0,b:.45,arc:14}),L.ring({P:{x:J.x,y:J.y+J.h*.45},c:"#7aa64e",a:.45,b:1,r0:2,r1:26,flat:.3}),L.burst({P:J,c:"#ff3b3b",a:.45,b:.9,n:14})]},
  "linux1":{ms:1100,L:[L.burst({P:E,c:"#7aa64e",a:0,b:.3,n:8,r:8}),...[0,1,2,3].map(i=>L.proj({A:E,B:J,c:"#7aa64e",c2:"#557a33",a:.15+i*.08,b:.55+i*.08,arc:-10+i*8,size:4})),L.burst({P:J,c:"#7aa64e",a:.75,b:1})]},
  "python0":{ms:1000,L:[L.proj({A:E,B:J,glyph:"TAB",c:"#f2cf47",a:0,b:.55,wob:6}),L.web({P:J,c:"#f2cf47",c2:"#3b6fb0",a:.5,b:1,n:5})]},
  "python1":{ms:1200,L:[L.orbit({P:J,c:"#3b6fb0",c2:"#f2cf47",a:0,b:.9,r0:22,r1:8,n:14,spin:16}),L.ring({P:J,c:"#f2cf47",a:.6,b:1,r0:14,r1:8})]},
  "windows0":{ms:1000,L:[L.proj({A:E,B:J,c:"#e03030",a:0,b:.5,arc:16}),L.proj({A:E,B:J,c:"#4fa3ff",a:0,b:.5,arc:-12}),L.flash({c:"#9b6be0",a:.5,b:.7,al:.35}),L.burst({P:J,c:"#9b6be0",a:.5,b:1,n:20})]},
  "windows1":{ms:1100,L:[L.ring({P:J,c:"#b8e8ff",a:0,b:.5,r0:22,r1:10}),L.rain({P:J,shape:"ice",n:6,a:.1,b:.8,c:"#b8e8ff"}),L.text({P:J,s:"LOCKED",c:"#b8e8ff",a:.5,b:1,dy:J.h*.65})]},
  "os0":{ms:1100,L:[L.chain({P:J,a:0,b:.85}),L.text({P:J,s:"WAIT",c:"#fff36a",a:.45,b:1,dy:J.h*.65})]},
  "os1":{ms:900,L:[L.proj({A:E,B:J,c:"#6de08a",c2:"#2a9a5a",a:0,b:.35,trail:10,size:2}),L.burst({P:J,c:"#6de08a",a:.35,b:.8,n:12}),L.text({P:J,s:".DLL",c:"#6de08a",a:.4,b:1,dy:J.h*.6})]},
  "cisco0":{ms:1200,L:[L.proj({A:E,B:J,c:"#ff9a2a",c2:"#fff36a",a:0,b:.75,trail:9,path:e=>{const a=e*Math.PI*3,r=30*(1-e);return[lerp(E.x,J.x,e)+Math.cos(a)*r,lerp(E.y,J.y,e)+Math.sin(a)*r*.6]}}),L.burst({P:J,c:"#ff9a2a",a:.75,b:1})]},
  "cisco1":{ms:1200,shake:true,L:[L.cone({A:{x:E.x-E.w*.45,y:E.y-E.h*.25},B:J,a:0,b:.9}),L.text({P:J,s:"HELLO?",c:"#fff36a",a:.55,b:1,dy:J.h*.65})]},
  "troubleshooting0":{ms:1100,L:[L.proj({A:E,B:J,glyph:"NXDOMAIN",c:"#ffd23a",a:0,b:.55,arc:10}),L.burst({P:J,c:"#ffd23a",a:.55,b:1,n:16})]},
  "troubleshooting1":{ms:1000,L:[L.burst({P:J,c:"#9a948a",c2:"#c8ccd4",a:0,b:1,n:26,r:16}),L.text({P:J,s:"OLD",c:"#c8ccd4",a:.3,b:1,dy:J.h*.6})]},
  "compliance0":{ms:1100,L:[L.rain({P:J,shape:"x",n:7,a:0,b:.85,c:"#e03030"}),L.text({P:J,s:"FAIL",c:"#ff3b3b",a:.6,b:1,dy:J.h*.65})]},
  "compliance1":{ms:1100,shake:true,L:[L.rain({P:J,shape:"rock",n:5,a:0,b:.8,c:"#9a948a"}),L.text({P:J,s:"BY FRI",c:"#ecdcb4",a:.55,b:1,dy:J.h*.65})]},
  "enterprise0":{ms:1100,L:[...[0,1,2,3,4,5].map(i=>L.proj({A:E,B:{x:J.x+(i%3-1)*5,y:J.y+(i%2)*6-3},glyph:"!",c:"#ff3b3b",a:i*.07,b:i*.07+.45,arc:-12+i*6,trail:2})),L.burst({P:J,c:"#ff3b3b",a:.75,b:1})]},
  "enterprise1":{ms:950,L:[L.proj({A:E,B:J,shape:"wasp",a:0,b:.6,wob:6,trail:0}),L.text({P:J,s:"FALSE?",c:"#f5c542",a:.55,b:1,dy:J.h*.65})]},
  "automation0":{ms:1100,L:[L.orbit({P:J,c:"#b8d8ff",c2:"#7fa6e0",a:0,b:.9,r0:6,r1:22,n:12,spin:-7}),L.text({P:J,s:"X=Y?",c:"#b8d8ff",a:.4,b:1,dy:J.h*.65})]},
  "automation1":{ms:1100,L:[L.chain({P:J,c:"#f5c542",a:0,b:.85}),L.text({P:J,s:"LOCK",c:"#f5c542",a:.45,b:1,dy:J.h*.65})]},
  "cloud0":{ms:1100,L:[L.proj({A:E,B:J,shape:"drop",a:0,b:.45,arc:18,trail:0}),L.rain({P:J,shape:"drop",n:7,a:.25,b:.9,c:"#5fb0e0"}),L.burst({P:J,c:"#5fb0e0",a:.45,b:.9,n:16})]},
  "cloud1":{ms:1200,L:[0,.25,.5].map(a=>L.ring({P:J,c:"#c0508a",a,b:a+.45,r0:4,r1:20,spin:6})).concat([L.text({P:J,s:"CRASH",c:"#f0a0c8",a:.5,b:1,dy:J.h*.65})])}
});
const SPELLFX={"Guidance of the Shell":"guidance","Thaumaturgy: Subnet Sight":"subnet","Spare the Dying Link":"link","Command: Serpent Script":"serpent","Shield of Faith: Group Policy":"policy","Toll the Dead: End Task":"toll","Guiding Bolt: Vulnerability Scan":"detect",
  "Augury of the Thinking Engine":"augury","Locate Route: Shortest Path First":"spf","Cure Wounds: Backup and Recovery":"revive","Glyph of Warding: Default Deny":"glyph","Spirit Guardians: Intrusion Sight":"guardians",
  "Death Ward: Failover":"ward","Stone Shape: Pocket Realm":"stone","Divination: The Kernel's Weave":"weave","Hallow: Infrastructure as Code":"hallow","Insect Plague: Pod Swarm":"crates"};
const SCHOOLFX={Divination:"guidance",Transmutation:"stone",Necromancy:"revive",Enchantment:"serpent",Abjuration:"policy",Conjuration:"guardians",Evocation:"hallow"};
function loop(now){cx.clearRect(0,0,GW,GH);
  for(let i=live.length-1;i>=0;i--){const e=live[i],t=Math.min(1,(now-e.t0)/e.ms);e.L.forEach(f=>f(t));if(t>=1){live.splice(i,1);e.res()}}
  raf=live.length?requestAnimationFrame(loop):0;if(!live.length)cx.clearRect(0,0,GW,GH)}
/* the sound that goes with each effect (sound plays even when motion is reduced) */
const SND={swing:"swing",toll:"dark",ward:"holy",guidance:"holy",subnet:"cast",link:"zap",serpent:"cast",policy:"ice",detect:"zap",augury:"holy",spf:"zap",revive:"heal",glyph:"fire",guardians:"ice",balance:"cast",stone:"roar",weave:"dark",hallow:"holy",crates:"hit",
  turn:"holy",coffee:"heal",snapshot:"heal",block:"block",fizzle:"miss",faint:"faint",
  "net-basics0":"zap","net-basics1":"dark",linux0:"roar",linux1:"buzz",python0:"zap",python1:"swing",windows0:"zap",windows1:"ice",os0:"block",os1:"zap",cisco0:"fire",cisco1:"fire",
  troubleshooting0:"dark",troubleshooting1:"swing",compliance0:"no",compliance1:"roar",enterprise0:"buzz",enterprise1:"buzz",automation0:"dark",automation1:"block",cloud0:"splash",cloud1:"zap"};
function play(name,extra){
  if(typeof FX!=="undefined"&&SND[name])FX.sfx(SND[name]);
  if(reduceM||!init())return Promise.resolve();
  const J=at("psprite"),E=at("esprite"),r=S(J,E)[name];if(!r)return Promise.resolve();
  if(r.shake){field.classList.remove("shake");void field.offsetWidth;field.classList.add("shake");setTimeout(()=>field.classList.remove("shake"),400)}
  return new Promise(res=>{live.push({t0:performance.now(),ms:r.ms*(extra?.speed??1),L:r.L,res});if(!raf)raf=requestAnimationFrame(loop)})}
function num(who,n,c){if(reduceM||!init())return;const P=at(who);live.push({t0:performance.now(),ms:900,L:[L.text({P,s:String(n),c,a:0,b:1,dy:P.h*.55,rise:10})],res:()=>{}});if(!raf)raf=requestAnimationFrame(loop)}
function end(){live.splice(0).forEach(e=>e.res());if(cx)cx.clearRect(0,0,GW,GH);cancelAnimationFrame(raf);raf=0}
/* draws one still frame of an effect: used by the test suite */
function still(name,t){if(!init())return 0;const r=S(at("psprite"),at("esprite"))[name];if(!r)return 0;cx.clearRect(0,0,GW,GH);r.L.forEach(f=>f(t));return r.ms}
return{play,num,end,still,spell:s=>SPELLFX[s[0]]||SCHOOLFX[s[2]]||"guidance",FONT};
})();
