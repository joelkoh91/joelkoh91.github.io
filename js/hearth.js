/* The tavern hearth: a pixel-art stone fireplace with low flames, a slow ember glow and embers drifting up.
   Flames are a small cellular fire; it runs only while the hearth is on screen and the tab is visible,
   and draws one still frame when the visitor prefers reduced motion. */
"use strict";
(()=>{
  const cv=document.getElementById("hearth");if(!cv)return;
  const W=cv.width,H=cv.height,cx=cv.getContext("2d");
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* opening of the hearth, and the coal bed the fire grows from */
  const OX=38,OY=30,OW=52,OH=40,COAL=OY+OH-8;
  const rnd=n=>Math.floor(Math.random()*n);
  /* fixed scenery, drawn once */
  const bg=document.createElement("canvas");bg.width=W;bg.height=H;const g=bg.getContext("2d");
  const px=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  px("#221b14",0,0,W,H);
  for(let y=0;y<H-10;y+=6)for(let x=-(y/6%2)*6;x<W;x+=12){px("#2c2419",x+1,y+1,10,4);px("#352b1e",x+1,y+1,10,1)}
  px("#3b2a17",0,H-10,W,10);for(let x=0;x<W;x+=16){px("#2a1d0f",x,H-10,1,10)}px("#4a3520",0,H-10,W,1);
  /* stone surround */
  const stones=[];for(let y=OY-14;y<OY+OH+2;y+=7)for(let x=OX-12;x<OX+OW+12;x+=(y/7%2?9:11)){if(x>=OX-2&&x<OX+OW+1&&y>=OY-1)continue;stones.push([x,y])}
  stones.forEach(([x,y],k)=>{const c=["#6b6255","#5d5549","#776d5e","#655c4f"][k%4];px("#1b1611",x,y,10,7);px(c,x+1,y+1,8,5);px("#8a8070",x+1,y+1,8,1);px("#4a4339",x+1,y+5,8,1)});
  /* arch shading and the dark firebox */
  px("#0b0705",OX,OY,OW,OH);for(let k=0;k<6;k++)px("#151009",OX+k,OY+k,OW-2*k,1);
  px("#1d150e",OX,OY,2,OH);px("#1d150e",OX+OW-2,OY,2,OH);
  /* mantel with a mug and a candle stub */
  px("#2a1a0c",OX-18,OY-20,OW+36,7);px("#6b4524",OX-17,OY-19,OW+34,5);px("#8a5a2e",OX-17,OY-19,OW+34,1);px("#4a2e15",OX-17,OY-15,OW+34,1);
  px("#1b1611",OX-12,OY-26,7,6);px("#b98a46",OX-11,OY-25,5,5);px("#f1e6c8",OX-11,OY-26,5,1);px("#1b1611",OX-6,OY-24,2,3);
  px("#e9dfc4",OX+OW+6,OY-25,3,5);px("#1b1611",OX+OW+5,OY-20,5,1);
  /* hearthstone, then the logs and the coal heap */
  px("#4f483e",OX-6,OY+OH,OW+12,3);px("#6b6255",OX-6,OY+OH,OW+12,1);
  /* ash and charred logs sit in front of the flames, drawn on their own layer */
  const fg=document.createElement("canvas");fg.width=W;fg.height=H;const f=fg.getContext("2d");
  const fp=(c,x,y,w=1,h=1)=>{f.fillStyle=c;f.fillRect(x,y,w,h)};
  for(let k=0;k<70;k++){const x=OX+6+rnd(OW-12),y=OY+OH-3+rnd(3);fp(["#3a3631","#4a453e","#2a2622"][k%3],x,y,2,1)}
  [[OX+9,COAL+4,20,3],[OX+24,COAL+3,20,3],[OX+15,COAL+6,24,2]].forEach(([x,y,w,h],k)=>{fp("#0d0805",x-1,y-1,w+2,h+2);fp(["#2d1b0d","#24160a","#36210f"][k],x,y,w,h);fp("#4a2e15",x,y,w,1);fp("#7a3a12",x+w-2,y,2,h)});
  /* fire field: heat values 0..36 over the opening */
  const FW=OW,FH=OH,heat=new Uint8Array(FW*FH);
  const PAL=["#0b0705","#1a0805","#2e0b06","#430f07","#5a1407","#701a08","#86220a","#9b2b0b","#ad350c","#bd400d","#cb4b0f","#d65712","#df6315","#e66f19","#ec7b1e","#f08725","#f4932d","#f69f36","#f8aa40","#f9b44b","#fbbd57","#fcc663","#fdcf71","#fdd77f","#fee08e","#fee79d","#ffeeae","#fff3bf","#fff7d0","#fffadd","#fffce8","#fffdf0","#fffef6","#fffefa","#fffffc","#fffffe","#ffffff"];
  let base=30;
  function seed(t){/* the bed breathes slowly, like a bonfire that never quite flares */
    base=17+Math.round(3*Math.sin(t/1700)+1.5*Math.sin(t/430));
    for(let x=0;x<FW;x++){const edge=Math.min(x,FW-1-x),fall=edge<16?(16-edge)*1.4:0;heat[(FH-1)*FW+x]=Math.max(0,Math.round(base-fall-rnd(5)))}}
  function spread(){for(let x=0;x<FW;x++)for(let y=1;y<FH;y++){const i=y*FW+x,h=heat[i];
    if(h===0){heat[i-FW]=0;continue}const r=rnd(4),d=(r&1)+(rnd(3)===0?1:0),nx=Math.min(FW-1,Math.max(0,x-r+1));heat[(y-1)*FW+nx]=Math.max(0,h-d)}}
  /* embers: rise slowly, sway, cool from gold to red, and some drift out over the mantel */
  const E=[];
  function ember(){E.push({x:OX+10+Math.random()*(OW-20),y:COAL-2,vx:(Math.random()-.5)*.15,vy:-(.18+Math.random()*.3),ph:Math.random()*6,life:0,max:140+rnd(160)})}
  const EC=["#fff3bf","#ffd27a","#f8aa40","#ec7b1e","#c43d10","#7a1c08"];
  function frame(t){
    cx.drawImage(bg,0,0);
    seed(t);spread();
    for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const h=heat[y*FW+x];if(h>1){cx.fillStyle=PAL[Math.min(24,h)];cx.fillRect(OX+x,OY+y,1,1)}}
    cx.drawImage(fg,0,0);
    /* embers smoulder in the logs and ash, and the candle on the mantel flickers */
    for(let k=0;k<18;k++){const x=OX+9+rnd(OW-18),y=COAL+2+rnd(7);cx.fillStyle=rnd(3)?"#c8400f":"#ff9a3a";cx.fillRect(x,y,1,1)}
    cx.fillStyle=rnd(4)?"#ffb347":"#ffe08a";cx.fillRect(OX+OW+7,OY-27,1,2-(rnd(3)?0:1));
    /* warm light on the stone and the floor, swelling and fading */
    const glow=.16+.06*Math.sin(t/1300)+.03*Math.sin(t/310);
    cx.save();cx.globalCompositeOperation="lighter";
    const gr=cx.createRadialGradient(OX+OW/2,COAL,4,OX+OW/2,COAL,62);gr.addColorStop(0,`rgba(255,140,50,${glow})`);gr.addColorStop(1,"rgba(255,90,20,0)");
    cx.fillStyle=gr;cx.fillRect(0,0,W,H);cx.restore();
    if(E.length<26&&Math.random()<.35)ember();
    for(let k=E.length-1;k>=0;k--){const e=E[k];e.life++;e.ph+=.05;e.x+=e.vx+Math.sin(e.ph)*.12;e.y+=e.vy;
      const u=e.life/e.max;if(u>=1||e.y<1){E.splice(k,1);continue}
      cx.fillStyle=EC[Math.min(EC.length-1,Math.floor(u*EC.length))];cx.fillRect(Math.round(e.x),Math.round(e.y),1,1)}
  }
  /* warm up so the first frame already looks lit */
  for(let k=0;k<60;k++){seed(k*80);spread()}
  for(let k=0;k<200;k++){if(Math.random()<.35)ember();E.forEach(e=>{e.life++;e.x+=e.vx;e.y+=e.vy});for(let j=E.length-1;j>=0;j--)if(E[j].life>=E[j].max||E[j].y<1)E.splice(j,1)}
  frame(0);if(still)return;
  let on=false,raf=0,last=0;
  const loop=t=>{raf=requestAnimationFrame(loop);if(t-last<70)return;last=t;frame(t)};
  const sync=()=>{const run=on&&!document.hidden;if(run&&!raf)raf=requestAnimationFrame(loop);if(!run&&raf){cancelAnimationFrame(raf);raf=0}};
  new IntersectionObserver(es=>{on=es[0].isIntersecting;sync()}).observe(cv);
  document.addEventListener("visibilitychange",sync);
})();
