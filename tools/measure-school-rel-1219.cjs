/* Living world stage 4 (12-19): how a club's relation with a high school changes undrafted ('ud') 육성 signings.
   Worlds: SEEDS played headless with the BASE engine; a save is cut on each of the first SEASONS draft days (G.draft opens).
   Each save is then played by BASE and NEW (ENGINE) from that draft to the tryout close (Jan 20), so both see the same world.
   The user club acts like an AI club in the tryout (withDelegateAiOffice), so every club is measured under one rule.
   Logged per ud offer: club, relation of the club with his high school, answer. Per window: each club's ud signings and how many came
   from a school the club is close to (60+).
   Use: BASE=<main engine.js> ENGINE=dist/engine.js SEEDS=11,22,33 SEASONS=3 JOBS=3 SAVES=<dir> OUT=<file.json> node tools/measure-school-rel-1219.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), os = require('node:os');
const ROOT = path.resolve(__dirname, '..');
const env = (k, d) => (process.env[k] || d);
const NEW = path.resolve(env('ENGINE', path.join(ROOT, 'dist/engine.js'))), BASE = path.resolve(env('BASE', NEW));
const SAVES = path.resolve(env('SAVES', path.join(os.tmpdir(), 'school-rel-saves')));
const H = require('./lib/headless-season.cjs'); const PLAY = H.play, STEP = PLAY.slice(PLAY.indexOf('const replyFA'));

function makeSaves(seed, seasons, dir) {
  const src = fs.readFileSync(BASE, 'utf8');
  const body = H.measure + String.raw`
const out=[]; let n=0, y=null;
const until=c=>{ while(!c()&&n++<4000){ if(!step())throw new Error('stuck '+dmd(G.day)); } };
for(let k=0;k<SEASONS;k++){ until(()=>G.draft&&!G.draft.done&&G.draft.y!==y&&G.draft.cur===0); y=G.draft.y; out.push([y,JSON.stringify(G)]); until(()=>G.draft&&G.draft.done); }
return out;`;
  const out = new Function('SEED', 'SEASONS', src + body)(seed, seasons);
  for (const [y, s] of out) fs.writeFileSync(path.join(dir, `s${seed}_${y}.json`), s);
}

function window(file, engine) {
  const src = fs.readFileSync(engine, 'utf8'), STR = fs.readFileSync(file, 'utf8');
  const body = 'let calls=0; FO_RNG=null;\n' + STEP + String.raw`
G=JSON.parse(STR); worldReset(); const y=G.draft.y; let n=0;
const mul=s=>{ let v=s|0; return ()=>{ v|=0; v=v+0x6D2B79F5|0; let t=Math.imul(v^v>>>15,1|v); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
FO_RNG=mul(rngHash('school-rel',FILE));
const school=p=>p&&(p.hs4School||(!p.college&&p.school))||null, relOf=(p,tid)=>{ const S=school(p)&&(G.schools||{})[school(p)]; return S?(S.rel&&S.rel[tid]!=null?S.rel[tid]:schRel0(S,tid)):null; };
const log=[]; const T0=trySign; trySign=function(id,tid,ys){ const p=G.players[id], ud=p&&tryKindOf(p)==='ud', r=ud?relOf(p,tid):null, pre=ud?tryWhy(p,tid??G.user,!!ys):'x';
  const res=T0(id,tid,ys); if(ud&&!pre)log.push([tid,r,res?0:1,p.college?1:0]); return res; };
const A0=tryAiDay; tryAiDay=u=>withDelegateAiOffice(()=>A0(u));
while(G.day<=tryCloseD(y)&&n++<300){ if(!step())break; }
return {y,user:G.user,log};`;
  return new Function('STR', 'FILE', src + ';' + body)(STR, path.basename(file));
}

function runChild(args) {
  return new Promise((ok, no) => { const c = cp.fork(__filename, args, { execArgv: ['--max-old-space-size=6144'], stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
    let msg = null; c.on('message', m => { msg = m; }); c.on('exit', code => code === 0 ? ok(msg) : no(new Error('child ' + args.join(' ') + ' exit ' + code))); });
}
async function pool(jobs, n) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const j = i++; out[j] = await jobs[j](); } })); return out; }

if (process.argv[2] === '--make') { makeSaves(+process.argv[3], +process.argv[4], process.argv[5]); process.send && process.send({ ok: 1 }); }
else if (process.argv[2] === '--window') { const r = window(process.argv[3], process.argv[4]); process.send ? process.send(r) : console.log(JSON.stringify(r)); }
else (async () => {
  const seeds = env('SEEDS', '11,22,33').split(',').map(Number), seasons = +env('SEASONS', '3'), jobs = +env('JOBS', '3');
  fs.mkdirSync(SAVES, { recursive: true });
  const need = seeds.filter(s => fs.readdirSync(SAVES).filter(f => f.startsWith(`s${s}_`)).length < seasons);
  if (need.length) { console.log('making saves', need.join(',')); await pool(need.map(s => () => runChild(['--make', String(s), String(seasons), SAVES])), jobs); }
  const files = fs.readdirSync(SAVES).filter(f => seeds.some(s => f.startsWith(`s${s}_`))).sort().map(f => path.join(SAVES, f));
  const work = []; for (const f of files) for (const [tag, eng] of [['before', BASE], ['after', NEW]]) work.push(() => runChild(['--window', f, eng]).then(r => ({ f: path.basename(f), tag, r })));
  const all = await pool(work, jobs);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all));
  report(all);
})().catch(e => { console.error(e); process.exit(1); });

function band(r) { return r == null ? '-' : r >= 80 ? '80+' : r >= 60 ? '60-79' : r >= 40 ? '40-59' : '<40'; }
function report(all) {
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
  for (const tag of ['before', 'after']) {
    const R = all.filter(x => x.tag === tag), acc = {}, club = {};
    for (const { r, f } of R) {
      for (const [tid, rel, ok] of r.log) { const b = band(rel), o = acc[b] || (acc[b] = [0, 0]); o[0] += ok; o[1]++; }
      for (const [tid, rel, ok] of r.log) if (ok) { const who = tid === r.user ? 'user' : 'ai', c = club[who] || (club[who] = { n: 0, close: 0, clubs: new Set(), w: 0 }); c.n++; if (rel != null && rel >= 60) c.close++; c.clubs.add(f + ':' + tid); }
    }
    console.log(`== ${tag} (${R.length} windows)`);
    console.log('  ud offer acceptance by relation with his high school: ' + Object.keys(acc).sort().map(b => `${b} ${pct(acc[b][0], acc[b][1])} (n=${acc[b][1]})`).join(' · '));
    for (const who of ['user', 'ai']) { const c = club[who]; if (!c) continue; console.log(`  ${who}: ud signings ${c.n} in ${c.clubs.size} club-windows (${(c.n / c.clubs.size).toFixed(2)} each), from close (60+) schools ${pct(c.close, c.n)}`); }
  }
}
