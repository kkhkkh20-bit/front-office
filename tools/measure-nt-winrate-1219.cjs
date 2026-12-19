/* National-team win rates (owner 12-19): Korea against Japan, the US, Taiwan, Cuba and the rest, and tournament finishes,
   played by the real engine through the real daily flow (preliminary roster -> final roster -> call-up -> games: ntDaily).
   Worlds: SEEDS (default 6) played headless to each STOP (default 2026 opening and 2027 new year), cached in SAVES.
   Every tournament is played on a fresh copy of the saved world with its own seeded RNG, so a save and the main RNG of a
   real game are never touched. REPS tournaments per event per world.
   Use:  node tools/measure-nt-winrate-1219.cjs                    (builds dist engine first if ENGINE is unset? no: uses ENGINE or dist/engine.js)
         SEEDS=11,22,33,44,55,66 STOPS=open,newYear REPS=12 EVENTS=wbc,p12,ag,oly JOBS=3 SAVES=<dir> OUT=<file.json> node tools/measure-nt-winrate-1219.cjs
   Saves are reused when SAVES already holds them; MAKE_ONLY=1 only makes saves. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), os = require('node:os');
const ROOT = path.resolve(__dirname, '..');
const ENGINE = path.resolve(process.env.ENGINE || path.join(ROOT, 'dist/engine.js'));
const SAVES = path.resolve(process.env.SAVES || path.join(os.tmpdir(), 'nt-winrate-saves'));
const env = (k, d) => (process.env[k] || d);

/* ---------- child: make one save ---------- */
function makeSave(seed, stops, outDir) {
  const H = require('./lib/headless-season.cjs');
  const src = fs.readFileSync(ENGINE, 'utf8');
  const body = H.measure + String.raw`
const out={}, y0=G.year; let n=0;
const until=c=>{ while(!c()&&n++<2400){ if(!step())throw new Error('stuck '+dmd(G.day)); } };
const want=STOPS;
until(()=>period()==='season'&&G.day>=G.cal.open); if(want.includes('open'))out.open=JSON.stringify(G);
if(want.some(s=>s!=='open')){ until(()=>G.ps&&G.ps.done); if(want.includes('seasonEnd'))out.seasonEnd=JSON.stringify(G);
  until(()=>G.year>y0); if(want.includes('newYear'))out.newYear=JSON.stringify(G);
  if(want.includes('newYear2')){ until(()=>G.year>y0+1); out.newYear2=JSON.stringify(G); } }
return out;`;
  const out = new Function('SEED', 'STOPS', src + body)(seed, stops);
  for (const k in out) fs.writeFileSync(path.join(outDir, `s${seed}_${k}.json`), out[k]);
}

/* ---------- child: play tournaments on one save ---------- */
function measure(file, events, reps) {
  const src = fs.readFileSync(ENGINE, 'utf8');
  const STR = fs.readFileSync(file, 'utf8');
  const body = String.raw`
const mul=s=>{ let v=s|0; return ()=>{ v|=0; v=v+0x6D2B79F5|0; let t=Math.imul(v^v>>>15,1|v); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
const res={games:[],tours:[],str:[]}; const yr0={}; for(const k in NT_EV)yr0[k]=NT_EV[k].yr;
/* PEN="JP:6,US:4": measurement only, a uniform rating cut on those countries' real players (the response curve) */
if(PEN){ for(const k of EVENTS){ const o=NT_EPEN[k]||(NT_EPEN[k]={}); for(const [c,v] of PEN.split(',').map(x=>x.split(':')))o[c]=(o[c]||0)+(+v); } }
for(const k of EVENTS){ for(let rep=0;rep<REPS;rep++){
  G=JSON.parse(STR); FO_RNG=mul(rngHash('nt-wr',FILE,k,rep));
  for(const x in NT_EV)NT_EV[x].yr=x===k?()=>true:()=>false;
  try{
    const e=NT_EV[k], D=a=>KD(a[0],a[1]); G.nt=null; G.ntPre=null; if(G.ntw)delete G.ntw.kr;
    if(e.pre){ G.day=D(e.pre); ntDaily(G.day); } G.day=D(e.ann); ntDaily(G.day);
    for(let d=D(e.from);d<=D(e.to);d++){ G.day=d; ntDaily(d); recoverAll(1); } /* the real day: milDaily runs ntDaily, then recoverAll(1) */
    const N=G.nt, T=N&&N.tour; if(!T){ res.tours.push([k,'none']); continue; }
    for(const g of T.games)if(g.done&&!g.ff){ const kr=g.hc==='KR'?'h':g.ac==='KR'?'a':null;
      if(kr)res.games.push([k,kr==='h'?g.ac:g.hc,g.win===kr?1:0,g.st,kr==='h'?g.hs:g.as,kr==='h'?g.as:g.hs]);
      else res.games.push([k,g.hc+'-'+g.ac,g.win==='h'?1:0,g.st,g.hs,g.as]); }
    res.tours.push([k,T.res||'?']);
    if(rep===0){ const mean=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length*10)/10:null; const S={};
      const kr=(N.ids||[]).map(id=>G.players[id]).filter(Boolean); S.KR={b:mean(kr.filter(p=>!p.isP).map(ovr)),p:mean(kr.filter(p=>p.isP).map(ovr)),ovs:(N.ovs||[]).length,ref:Math.round(ntKRef()*10)/10};
      for(const c in T.sq){ const L=T.sq[c].map(ntFindPl).filter(Boolean), pen=T.pen[c]||0, pw=T.pw&&T.pw[c]!=null;
        S[c]={b:mean(L.filter(x=>!x.P).map(ntPlO)),p:mean(L.filter(x=>x.P).map(ntPlO)),real:L.filter(x=>x.w).length,n:L.length,pen,pw:pw?T.pw[c]:null}; }
      res.str.push([k,G.year,S]); }
  }catch(err){ res.tours.push([k,'err:'+String(err&&err.message).slice(0,80)]); }
} }
return res;`;
  return new Function('STR', 'EVENTS', 'REPS', 'FILE', 'PEN', src + ';' + body)(STR, events, reps, path.basename(file), process.env.PEN || '');
}

/* ---------- parent ---------- */
function runChild(args) {
  return new Promise((ok, no) => { const c = cp.fork(__filename, args, { execArgv: ['--max-old-space-size=6144'], stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
    let msg = null; c.on('message', m => { msg = m; }); c.on('exit', code => code === 0 ? ok(msg) : no(new Error('child ' + args.join(' ') + ' exit ' + code))); });
}
async function pool(jobs, n) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const j = i++; out[j] = await jobs[j](); } })); return out; }
const pct = (w, n) => n ? (100 * w / n).toFixed(1) : '-';
function report(all) {
  const G = {}, Tr = {}, other = {};
  for (const r of all) { for (const [k, o, w, st] of r.games) { if (o.includes('-')) { const kk = k + ' ' + o; (other[kk] = other[kk] || [0, 0]); other[kk][0] += w; other[kk][1]++; continue; }
      for (const key of [k + ' ' + o, 'ALL ' + o]) { const x = G[key] || (G[key] = [0, 0]); x[0] += w; x[1]++; } }
    for (const [k, t] of r.tours) { const x = Tr[k] || (Tr[k] = {}); x[t] = (x[t] || 0) + 1; } }
  const lines = [];
  lines.push('Korea head-to-head (win%, games):');
  for (const key of Object.keys(G).sort()) lines.push(`  ${key.padEnd(10)} ${pct(G[key][0], G[key][1]).padStart(5)}%  n=${G[key][1]}`);
  lines.push('Korea finish:'); for (const k in Tr) { const n = Object.values(Tr[k]).reduce((s, x) => s + x, 0); lines.push(`  ${k}: ` + Object.entries(Tr[k]).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${t} ${pct(c, n)}%`).join(' · ') + ` (n=${n})`); }
  const big = ['JP-US', 'US-JP', 'JP-TW', 'TW-JP', 'US-DOM', 'DOM-US'];
  const o2 = Object.entries(other).filter(([kk]) => big.some(b => kk.endsWith(b)));
  if (o2.length) { lines.push('Other pairs (home win%):'); for (const [kk, [w, n]] of o2) lines.push(`  ${kk.padEnd(14)} ${pct(w, n)}% n=${n}`); }
  return lines.join('\n');
}
async function main() {
  const seeds = env('SEEDS', '11,22,33,44,55,66').split(',').map(Number), stops = env('STOPS', 'open,newYear').split(','), reps = +env('REPS', '12');
  const events = env('EVENTS', 'wbc,p12,ag,oly').split(','), jobs = +env('JOBS', '3');
  fs.mkdirSync(SAVES, { recursive: true });
  const need = seeds.filter(s => stops.some(st => !fs.existsSync(path.join(SAVES, `s${s}_${st}.json`))));
  if (need.length) { console.error(`making saves for seeds ${need.join(',')} (${stops.join(',')}) in ${SAVES}`); const t0 = Date.now();
    await pool(need.map(s => () => runChild(['--make', String(s), stops.join(','), SAVES])), jobs); console.error(`saves made in ${Math.round((Date.now() - t0) / 1000)}s`); }
  if (process.env.MAKE_ONLY) return;
  const files = seeds.flatMap(s => stops.map(st => path.join(SAVES, `s${s}_${st}.json`)));
  const t0 = Date.now(); const all = await pool(files.map(f => () => runChild(['--measure', f, events.join(','), String(reps)])), jobs);
  console.log(`engine ${path.relative(ROOT, ENGINE) || ENGINE} · seeds ${seeds.join(',')} · worlds ${stops.join(',')} · ${reps} tournaments per event per world (${Math.round((Date.now() - t0) / 1000)}s)`);
  const str = {}; for (const r of all) for (const [k, y, S] of r.str) for (const c in S) { const key = k + ' ' + c; (str[key] = str[key] || []).push(S[c]); }
  console.log('Squad strength (mean ovr of bats / arms; real = overseas-league players):');
  for (const key of Object.keys(str).filter(k => / (KR|JP|US|TW|CUB|DOM|JPA)$/.test(k)).sort()) { const L = str[key], m = f => (L.reduce((s, x) => s + (f(x) || 0), 0) / L.length).toFixed(1);
    console.log(`  ${key.padEnd(9)} bat ${m(x => x.b)} pit ${m(x => x.p)}${key.endsWith('KR') ? ` ref ${m(x => x.ref)} ovs ${m(x => x.ovs)}` : ` real ${m(x => x.real)}/${m(x => x.n)} pen ${m(x => x.pen)}`}`); }
  console.log(report(all));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all));
}
if (process.argv[2] === '--make') { makeSave(+process.argv[3], process.argv[4].split(','), process.argv[5]); process.send && process.send('ok'); }
else if (process.argv[2] === '--measure') { const r = measure(process.argv[3], process.argv[4].split(','), +process.argv[5]); process.send(r); }
else main().catch(e => { console.error(e); process.exit(1); });
