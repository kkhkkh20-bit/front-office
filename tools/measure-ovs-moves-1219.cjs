/* 12-19 cross-league moves: measure only. Seeded multi-season headless run (check-dynasty-1206 step() runner) on dist/engine.js.
   Per overseas year: Rule 5 picks and returns (G.ovr.r5), and every compact-world move by kind from the people's move logs:
   Japan -> US (posting, overseas FA), US -> Japan, qualifying offers, Japan FA compensation.
   Usage: node tools/measure-ovs-moves-1219.cjs [--seeds 11,22,33] [--seasons 3] [--out dir]   ENGINE=<engine.js> for another build. */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const argv=process.argv.slice(2), opt=(k,d)=>{ const i=argv.indexOf(k); return i>=0?argv[i+1]:d; };
function runSeed(seed,seasons){
const dyn=fs.readFileSync(path.join(__dirname,'check-dynasty-1206.cjs'),'utf8');
const head=dyn.slice(dyn.indexOf('String.raw`')+11, dyn.indexOf('const U=()=>'));
const TAIL=String.raw`
const y0=G.year; let n=0;
while(true){ if(n++>(SEASONS+1)*500)throw Error('runaway'); if(!step()){ const b=typeof blocker==='function'?blocker():null; throw Error('stuck at '+G.year+' '+dmd(G.day)+(b?' · '+String(b).slice(0,120):'')); }
  if(G.year>=y0+SEASONS&&period()==='season'&&G.day>=G.cal.open)break; }
const people=[...(G.wps?.L||[]),...(G.ovr?.L||[]),...(G.ovr?.A||[]),...(G.ovr?.AA||[])], seen=new Set(), moves=[];
for(const e of people){ if(!e||seen.has(e.i))continue; seen.add(e.i); for(const m of e.moves||[])moves.push({id:e.i,a:e.a,...m}); }
return {seed:SEED,y0,y1:G.year,r5:G.ovr?.r5||[],xfer:G.ovgm?.xlog||[],moves};})();`;
const src=fs.readFileSync(ENGINE,'utf8');
return new Function('SEED','SEASONS','STRONG',src+head+TAIL)(seed,seasons,0);
}
const seeds=opt('--seeds','11,22,33').split(',').map(Number), seasons=+opt('--seasons','3'), dir=opt('--out',path.join(ROOT,'tools/out'));
fs.mkdirSync(dir,{recursive:true});
for(const s of seeds){ const t0=Date.now(); const M=runSeed(s,seasons); fs.writeFileSync(path.join(dir,`ovs-moves-1219-seed${s}.json`),JSON.stringify(M));
  const by={}; const add=(y,k)=>{ (by[y]??={})[k]=(by[y][k]||0)+1; };
  for(const r of M.r5){ add(r.y,'룰5 지명'); if(r.back)add(r.y,'룰5 반환'); }
  for(const m of M.moves){ const jp=m.from==='NPB', us=m.to==='MLB'||m.to==='AAA';
    if(jp&&us)add(m.y,'일본→미국'); if((m.from==='MLB'||m.from==='AAA')&&m.to==='NPB')add(m.y,'미국→일본'); }
  for(const x of M.xfer)add(x.y,x.k);
  console.log(`seed ${s}: ${M.y0}->${M.y1}, ${Math.round((Date.now()-t0)/1000)}s`); for(const y of Object.keys(by).sort())console.log('  '+y+' '+JSON.stringify(by[y])); }
