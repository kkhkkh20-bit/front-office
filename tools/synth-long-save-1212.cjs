/* Synthetic very long save for memory profiling only (cafe 12-12: ~75-season iPhone save). NOT a playable or balanced save.
   Takes a real autopilot snapshot (tools/perf-long-save-1204.cjs SNAP=...) and pads its history to SEASONS seasons by copying the
   seasons it has, shifted to earlier years: every object keyed only by years (pitchY, batPY, hs4.years, clubHist rows, ...),
   every list whose rows carry a year field y (club history, moves, awards, ...), and the retired-player archive (new ids).
   The current season, players and world stay as they are, so the save loads and the inbox works; sizes match a long save.
   Usage: node tools/synth-long-save-1212.cjs <snapshot.json> <out.json> [earlier-snapshot.json]   env SEASONS (75)
   With an earlier snapshot of the same run, only the top-level keys that still grew between the two are padded (capped books such as
   feats, chron, abroad, mail stay at their real size).
   Prints the size per top-level key before and after. */
const fs=require('fs');
const [IN,OUT,EARLY]=process.argv.slice(2); const N=+(process.env.SEASONS||75); if(!IN||!OUT){ console.error('usage: node tools/synth-long-save-1212.cjs <snapshot.json> <out.json>'); process.exit(2); }
const G=JSON.parse(fs.readFileSync(IN,'utf8')); const y1=G.year-1, y0=Math.min(...Object.keys(G.pitchY||{[y1]:1}).map(Number),y1), span=y1-y0+1, mul=Math.max(1,Math.ceil(N/span));
const cp=x=>JSON.parse(JSON.stringify(x)), sz=x=>x===undefined?0:JSON.stringify(x).length, before=Object.fromEntries(Object.keys(G).map(k=>[k,sz(G[k])]));
const isY=k=>/^\d{4}$/.test(k)&&+k>=y0-1&&+k<=G.year;
const yk=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length>0&&Object.keys(o).every(isY);
const ya=L=>Array.isArray(L)&&L.length>=3&&L.filter(x=>x&&typeof x==='object'&&Number.isInteger(x.y)&&x.y>=y0-1&&x.y<=G.year).length>=L.length*.8;
const SKIP=new Set(['players','arch','teams','cal','games','gamesOff','mail','evs','fa','draft']);
const GROW=EARLY?(()=>{ const E=JSON.parse(fs.readFileSync(EARLY,'utf8')); return new Set(Object.keys(G).filter(k=>sz(G[k])>sz(E[k])*1.05+2000)); })():null;
const grow=(o,depth)=>{ if(!o||typeof o!=='object'||depth>4)return;
  for(const k of Object.keys(o)){ const v=o[k];
    if(yk(v)){ const ks=Object.keys(v); for(let m=1;m<mul;m++)for(const y of ks){ const ny=+y-span*m; if(ny>=G.year-N&&!(ny in v))v[ny]=cp(v[y]); } }
    else if(ya(v)){ const L=v.slice(), add=[]; for(let m=mul-1;m>=1;m--)for(const x of L){ const ny=x.y-span*m; if(ny<G.year-N)continue; const c=cp(x); c.y=ny; if(typeof c.id==='string')c.id+='s'+m; else if(typeof c.id==='number'&&!('pid' in c))c.id+=1e7*m; if(typeof c.d==='number')c.d-=365*span*m; add.push(c); } o[k]=add.concat(L); }
    else if(v&&typeof v==='object'&&!Array.isArray(v)&&!(depth===0&&SKIP.has(k)))grow(v,depth+1); } };
if(GROW){ for(const k of GROW)if(!SKIP.has(k)){ const w={[k]:G[k]}; grow(w,0); G[k]=w[k]; } console.log('grown keys: '+[...GROW].join(' ')); } else grow(G,0);
if(!GROW||GROW.has('arch')){ const A=Object.values(G.arch||{}); let nid=8e7; for(let m=1;m<mul;m++)for(const a of A){ const sh=-span*m; if((a.y||G.year)+sh<G.year-N)continue; const c=cp(a); c.id=nid++; for(const r of c.rows||[])if(typeof r.y==='number')r.y+=sh; for(const k of ['y','fy','retY','ry'])if(typeof c[k]==='number')c[k]+=sh; G.arch[c.id]=c; } }
G.startY=G.year-N; G.synthLong={from:IN.split('/').pop(),seasons:N,span,mul};
const after=Object.fromEntries(Object.keys(G).map(k=>[k,sz(G[k])]));
const rows=Object.keys(after).map(k=>[k,before[k]||0,after[k]]).sort((a,b)=>b[2]-a[2]).slice(0,25);
const j=JSON.stringify(G); fs.writeFileSync(OUT,j);
console.log(`synth: ${IN} span ${span} seasons x${mul} -> ~${N} seasons · ${(sz(cp(JSON.parse(fs.readFileSync(IN,'utf8'))))/1e6).toFixed(1)}MB -> ${(j.length/1e6).toFixed(1)}MB`);
console.log(rows.map(([k,a,b])=>`${k} ${(a/1e3|0)}K->${(b/1e3|0)}K`).join(' · '));
