'use strict';
/* Draft class / rookie growth probe (cafe 12-03 다찌리찌·pjunon). Spectator world (all clubs AI), N seasons per seed.
   Reports per draft class: display ovr/pot by HS vs college (mean, top-10, counts 40+/50+), round 1-2 HS share,
   and growth of drafted players after 1-5 seasons by round group and HS/college, share reaching display 60+ by age 24/27,
   plus league-wide domestic display 70+/80+ counts per season.
   Usage: node tools/measure-draft-growth-1203.cjs [--seeds 1,2] [--seasons 6] [--out file.json] */
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');
const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2' }, seasons: { type: 'string', default: '6' }, out: { type: 'string', default: '' } } });
const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);

const src = `
  const sim0=simGame; simGame=(day,home,away,po,cfg)=>sim0(day,home,away,po,{...cfg,pitchRecords:false});
  DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
  const D=x=>FrontOfficeCore.dv(x); const y0=G.year; const classes={}; const snaps={}; const league={};
  const snapYear=()=>{ const y=G.year; const S=snaps[y]={}; for(const p of Object.values(G.players)){ if(p.retired||p.foreign||p.prospect)continue; if((p.draft&&classes[p.draft.y])||(p.team!=null&&p.age<=30))S[p.id]={a:p.age,o:+ovr(p).toFixed(2),t:p.team,c:p.college?1:0,rd:p.draft?p.draft.rd:null,dy:p.draft?p.draft.y:null,pt:+p.pot.toFixed(1)}; }
    const dom=Object.values(G.players).filter(p=>!p.foreign&&!p.retired&&!p.prospect&&p.team!=null).map(p=>D(ovr(p)));
    league[y]={n:dom.length,d60:dom.filter(v=>v>=60).length,d70:dom.filter(v=>v>=70).length,d80:dom.filter(v=>v>=80).length}; };
  let lastY=G.year, stall=0, lastD=G.day;
  while(G.year<y0+seasons){ advance('day'); if(G.day===lastD){ if(++stall>5) throw Error('stall '+(blocker()||'')); } else stall=0; lastD=G.day;
    const d=G.draft; if(d&&d.done&&d.y&&!classes[d.y]){ const L=[]; for(const id of d.cls){ const p=G.players[id]; if(!p)continue; const pk=p.draft&&p.draft.y===d.y?p.draft:null;
        L.push({id,c:p.college&&!p.ovsRet?1:0,ovs:p.ovsRet?1:0,a:p.age,o:+ovr(p).toFixed(2),pt:+p.pot.toFixed(2),rd:pk?pk.rd:null,no:pk?pk.no:null,st:p.starT?1:0,rk:p.realK??null}); }
      classes[d.y]=L; }
    if(G.year!==lastY){ lastY=G.year; snapYear(); } }
  snapYear();
  /* realK is rolled at the first winter after the draft: attach it */
  for(const y in classes)for(const r of classes[y]){ const p=G.players[r.id]; if(p){ r.rk=p.realK??null; r.pb=p.potB??null; r.ptNow=p.pot; r.dt=p.dt; } }
  return {y0,classes,snaps,league};
`;
const { engine, core } = build({ write: false, embedded3d: false });
const run = new Function('Math', 'seasons', engine + src);
const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const dvF = new Function(core + '\nreturn FrontOfficeCore.dv;')();
const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : null;
const out = { seeds, seasons, runs: [] };
for (const seed of seeds) {
  const math = Object.create(Math); math.random = seededRandom(seed);
  const t0 = Date.now();
  const r = run(math, seasons);
  console.error('seed', seed, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  out.runs.push({ seed, ...r });
}
if (values.out) fs.writeFileSync(values.out, JSON.stringify(out));

/* ---- summary ---- */
const all = [];  // per drafted/undrafted prospect rows with seed
for (const R of out.runs) for (const y in R.classes) for (const p of R.classes[y]) all.push({ ...p, y: +y, seed: R.seed, R });
const dom = all.filter(p => !p.ovs);
const grp = (name, L) => {
  const d = L.map(p => dvF(p.o)).sort((a, b) => b - a), pp = L.map(p => dvF(p.pt)).sort((a, b) => b - a);
  const nCls = new Set(L.map(p => p.seed + ':' + p.y)).size || 1;
  return `${name}: n/class ${(L.length / nCls).toFixed(0)} ovr mean ${mean(d)} top10/class ${mean(d.slice(0, 10 * nCls))} 40+/class ${(d.filter(v => v >= 40).length / nCls).toFixed(1)} 50+/class ${(d.filter(v => v >= 50).length / nCls).toFixed(1)} | pot mean ${mean(pp)} top10 ${mean(pp.slice(0, 10 * nCls))}`;
};
console.log('== draft class (display, 100 scale)');
console.log(grp('HS ', dom.filter(p => !p.c)));
console.log(grp('COL', dom.filter(p => p.c)));
const nCls = new Set(dom.map(p => p.seed + ':' + p.y)).size;
for (const [lo, hi, lab] of [[1, 1, 'rd1'], [2, 2, 'rd2'], [3, 5, 'rd3-5'], [6, 11, 'rd6+']]) {
  const L = dom.filter(p => p.rd >= lo && p.rd <= hi);
  console.log(`${lab}: picks/class ${(L.length / nCls).toFixed(1)} HS share ${(L.filter(p => !p.c).length / Math.max(1, L.length) * 100).toFixed(0)}% draft ovr HS ${mean(L.filter(p => !p.c).map(p => dvF(p.o)))} COL ${mean(L.filter(p => p.c).map(p => dvF(p.o)))} pot HS ${mean(L.filter(p => !p.c).map(p => dvF(p.pt)))} COL ${mean(L.filter(p => p.c).map(p => dvF(p.pt)))}`);
}
console.log('== growth of drafted players (display ovr change from draft; mean, by seasons after draft)');
const drafted = dom.filter(p => p.rd != null);
for (const [lo, hi, lab] of [[1, 1, 'rd1'], [2, 2, 'rd2'], [3, 5, 'rd3-5'], [6, 11, 'rd6+']]) for (const c of [0, 1]) {
  const L = drafted.filter(p => p.rd >= lo && p.rd <= hi && p.c === c); const row = [];
  for (let k = 1; k <= 5; k++) { const v = []; for (const p of L) { const s = p.R.snaps[p.y + k]; if (s && s[p.id]) v.push(dvF(s[p.id].o) - dvF(p.o)); } row.push(v.length ? `+${k}:${mean(v)}(${v.length})` : `+${k}:-`); }
  console.log(`${lab} ${c ? 'COL' : 'HS '} ${row.join(' ')}`);
}
console.log('== share reaching display 60+ (of drafted players observed at that age)');
for (const c of [0, 1]) for (const age of [22, 24, 27]) {
  for (const [lo, hi, lab] of [[1, 1, 'rd1'], [2, 3, 'rd2-3'], [4, 11, 'rd4+']]) {
    const L = drafted.filter(p => p.c === c && p.rd >= lo && p.rd <= hi); let n = 0, h = 0, h55 = 0; const v = [];
    for (const p of L) { const e = Object.values(p.R.snaps).map(s => s[p.id]).find(x => x && x.a === age); if (!e) continue; n++; const d = dvF(e.o); v.push(d); if (d >= 60) h++; if (d >= 55) h55++; }
    if (n) console.log(`${c ? 'COL' : 'HS '} age ${age} ${lab}: n ${n} mean ${mean(v)} 55+ ${(h55 / n * 100).toFixed(0)}% 60+ ${(h / n * 100).toFixed(0)}%`);
  }
}
console.log('== realK (rolled at first winter) mean HS/COL', mean(drafted.filter(p => !p.c && p.rk != null).map(p => p.rk)), mean(drafted.filter(p => p.c && p.rk != null).map(p => p.rk)));
console.log('== league domestic players by age (all, incl. start world): mean display / 55+ / 60+ share, last season of each run');
for (const age of [20, 22, 24, 27]) { const v = []; for (const R of out.runs) { const ys = Object.keys(R.snaps).map(Number).sort((a, b) => a - b); const S = R.snaps[ys[ys.length - 1]]; for (const id in S) if (S[id].a === age && S[id].t != null) v.push(dvF(S[id].o)); }
  console.log(`age ${age}: n ${v.length} mean ${mean(v)} 55+ ${(v.filter(x => x >= 55).length / Math.max(1, v.length) * 100).toFixed(0)}% 60+ ${(v.filter(x => x >= 60).length / Math.max(1, v.length) * 100).toFixed(0)}%`); }
console.log('== league domestic display counts (60+/70+/80+) per season');
for (const R of out.runs) console.log('seed', R.seed, Object.entries(R.league).map(([y, l]) => `${y}:${l.d60}/${l.d70}/${l.d80}`).join(' '));
