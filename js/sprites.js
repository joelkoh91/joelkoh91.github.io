/* Pixel art: one character per pixel, drawn with crisp rects. Also sets the 9-slice window frames. */
/* pixel window frames, drawn once as 12x12 sprites and used as 9-slice border images */
const FR=["..KKKKKKKK..",".KGGGGGGGGK.","KGGDDDDDDGGK","KGDSSSSSSDGK","KGDSSSSSSDGK","KGDSSSSSSDGK","KGDSSSSSSDGK","KGDSSSSSSDGK","KGDSSSSSSDGK","KGGDDDDDDGGK",".KGGGGGGGGK.","..KKKKKKKK.."];
const svg=(pal)=>{let r="";FR.forEach((row,y)=>{let x=0;while(x<row.length){const c=row[x];let n=1;while(row[x+n]===c)n++;if(pal[c])r+=`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${pal[c]}"/>`;x+=n}});
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges">${r}</svg>`)}")`};
const s=document.documentElement.style;
s.setProperty("--fs",svg({K:"#000",G:"#d4a944",D:"#7d5f1f",S:"#2b241b"}));
s.setProperty("--fp",svg({K:"#000",G:"#6b4a1e",D:"#b8955a",S:"#ecdcb4"}));
/* ===== pixel sprites: one character per pixel ===== */
const PAL={h:"#1b1820",q:"#3d3647",J:"#e2ab7c",j:"#b97e55",O:"#2a1a0c",H:"#e8e0c8",L:"#dfe5ec",l:"#9aa4b0",d:"#5d6672",K:"#2a1a0c",k:"#000",G:"#f5c542",g:"#a7801f",S:"#f0c8a0",B:"#3a5fd0",b:"#24408f",R:"#b32828",r:"#6e1010",W:"#ecdcb4",w:"#b8955a",N:"#5c7a45",n:"#3a5530",T:"#6b4a1e",M:"#d6bf8c",m:"#a88d5a",F:"#fff8e6",A:"#7fb0cc",P:"#ecdcb4",E:"#4cc47c",V:"#9b6be0",Y:"#f1d27a"};
const SPR={
hero:[".......h.hh....K..","......hhqhqh..KLK.","......hJJJJh.KLLlK","......JkJJkJ..KlK.",".......JJJJ....K..",".......KjjK....G..","KKKKKKKKKKKKKK.T..","KBBBBKLWWWWllK.T..","KBGGBKdWGGWddK.T..","KGGGGKdGGGGddK.T..","KBGGBKdWGGWddKKTK.","KBBBBKdWWWWddK.T..",".KBBKdKTGGTKdK.T..","..KKKddWWWWddK.G..","......LlKKLl......","......LlKKLl......",".....KddKKddK.....",".....KKK..KKK....."],
keep:["KKKK..KKKK..KKKK","KWWK..KWWK..KwwK","KWWKKKKWWKKKKwwK","KWWWWWWWWWWWwwwK","KWWWWWWWWWWWwwwK","KwwwwwwwwwwwwwwK","KWWWOOWWWWOOWwwK","KWWWOOWWWWOOWwwK","KWWWWWWWWWWWWwwK","KWWWWWKKKKWWWwwK","KWWWWKTTTTKWWwwK","KWWWWKTTTTKWWwwK","KWWWWKTTTTKWWwwK","KWWWWKTTTTKWWwwK","KKKKKKKKKKKKKKKK"],
flag:["KRRRR","KRRRr","KRRR.","K....","K....","K...."],
mtn:[".....K.....","....KFK....","...KFFmK...","..KMMFmmK..",".KMMMMmmmK.","KMMMMMmmmmK"],
tree:["..K..",".KNK.",".KNnK","KNNnK","KNNnnK".slice(0,5),"..T..","..T.."],
crest:["KKKKKKKKKKKKKK","KRRRRRRRRRRRRK","KRRRRRYYRRRRRK","KRRRRYYYYRRRRK","KRRRRRYYRRRRRK","KRRRRRRRRRRRRK","KRRYRRRRRRYRRK","KRRRYRRRRYRRRK","KRRRRYRRYRRRRK","KRRRRRYYRRRRRK",".KRRRRRRRRRRK.",".KRRRRYYRRRRK.","..KRRRRRRRRK..","...KRRRRRRK...","....KKKKKK...."],
map:["KKKKKKKKK","KWWKWWWWK","KWRKWWRWK","KWWRWRWWK","KWWKRWWWK","KWWKWWWWK","KKKKKKKKK"],
shield:["KKKKKKKKK","KGGGGGGGK","KGRRGRRGK","KGRRGRRGK","KGGGGGGGK",".KGRGRGK.","..KGGGK..","...KKK..."],
book:["KKKK.KKKK","KWWWKWWWK","KWKWKWKWK","KWWWKWWWK","KWKWKWKWK","KWWWKWWWK","KKKKKKKKK"],
die:["....K....","...KRK...","..KRYRK..",".KRYYYRK.","KRYYYYYRK",".KRRRRRK.","..KKKKK.."],
gate:["...KKK...","..KGGGK..",".KGKKKGK.","KGK...KGK","KGK...KGK","KGK...KGK","KKK...KKK"],
banner:["K........","KRRRRRRR.","KRRYRRRR.","KRRRRRR..","KRRRRRRR.","K........","K........"],
mug:["KKKKKK...","KFFFFK...","KGGGGKKK.","KGGGGK.K.","KGGGGKKK.","KGGGGK...","KKKKKK..."],
abj:["KKKKKKK","KAAAAAK","KAFAAAK","KAAAAAK",".KAAAK.","..KAK..","...K..."],
con:["...K...","..KVK..","KKKVKKK","KVVFVVK","KKKVKKK","..KVK..","...K..."],
div:[".KKKKK.","KFFFFFK","KFFkkFK","KFkkkFK","KFFkkFK","KFFFFFK",".KKKKK."],
enc:[".KK.KK.","KRRKRRK","KRFRRRK","KRRRRRK",".KRRRK.","..KRK..","...K..."],
swords:["K.......K","KLK...KLK",".KLK.KLK.","..KLKLK..","...KLK...","..KTKTK..",".KTK.KTK.","KGK...KGK"],
trophy:["KKKKKKK","GKGGGKG","GKGGGKG",".KGGGK.","..KGK..","..KGK..",".KKKKK."],
beast:["..K..........K..",".KHK........KHK.",".KHHK......KHHK.","..KHKKKKKKKKHK..","...KMMMMMMMMK...","..KMMMMMMMMMMK..",".KMMYYMMMMYYMmK.",".KMMYkMMMMYkMmK.","KMMMMMMMMMMMMmmK","KMMMKHKHKHKMMmmK","KMMMMKKKKKKMMmmK",".KMMMMMMMMMMmmK.","..KMMK....KMmK..","..KKKK....KKKK.."],
tra:["..KKK..",".KEEEK.","KEEKEEK","KEK.KEK","KEEKEEK",".KEEEK.","..KKK.."],
evo:["...R...","..RYR..","..RYR..",".RYFYR.",".RYYYR.","..RRR..","......."],
nec:[".KKKKK.","KFFFFFK","KFkFkFK","KFFFFFK",".KFFFK.","..KFK..","......."],
cd:["...G...",".G.G.G.","..GGG..","GGGYGGG","..GGG..",".G.G.G.","...G..."],
dom:["KKKKKKK","KBBBBBK","KBGGGBK","KBGGGBK",".KBGBK.","..KBK..","...K..."]
};
const pxsvg=(rows,s,extra)=>{const w=rows[0].length,h=rows.length;let r="";rows.forEach((row,y)=>{let x=0;while(x<row.length){const c=row[x];let n=1;while(row[x+n]===c)n++;const col=(extra&&extra[c])||PAL[c];if(c!=="."&&col)r+=`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${col}"/>`;x+=n}});return`<svg class="pxi" width="${w*s}" height="${h*s}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${r}</svg>`};
