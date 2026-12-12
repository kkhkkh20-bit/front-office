'use strict';
/* Rookie strength probe (cafe 12-11: top picks show 50-60 at the draft but post poor first seasons).
   Spectator world (all clubs AI), N seasons per seed. Collects, per draft class and pick:
   rating at the draft (true and display), opening-day rating each later season, 1군/퓨처스 usage and stats
   (ERA/FIP/OPS/WAR) for the first 3 seasons, and every player-season's opening rating + 1군 stats so rookies
   can be compared with veterans of the same rating.
   Usage: node tools/measure-rookie-1211.cjs [--seeds 1,2,3] [--seasons 8] [--out file.json]
          node tools/measure-rookie-1211.cjs --in a.json[,b.json] (summary only) */
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');
const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2,3' }, seasons: { type: 'string', default: '8' }, out: { type: 'string', default: '' }, in: { type: 'string', default: '' } } });

const src = `
  const sim0=simGame; simGame=(day,home,away,po,cfg)=>sim0(day,home,away,po,{...cfg,pitchRecords:false});
  DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
  const y0=G.year; const picks={}; const open={}; const lines={};
  const agg=(L)=>{ const a={}; for(const h of L)for(const k in h)if(typeof h[k]==='number'&&k!=='y')a[k]=(a[k]||0)+h[k]; return a; };
  const takeLines=(y)=>{ const S=lines[y]={}; for(const p of Object.values(G.players)){ if(!p.hist)continue; const H=p.hist.filter(h=>h&&h.y===y&&!h.pre&&!h.y2); if(!H.length)continue;
      const one=H.filter(h=>h.lvl==='1군'), fut=H.filter(h=>h.lvl==='퓨처스'); if(!one.length&&!fut.length)continue;
      let war=0, fip=null; try{ war=one.reduce((s,h)=>s+warOf(h,p),0); }catch(e){}
      try{ if(p.isP){ const o=one.reduce((s,h)=>s+(h.outs||0),0); if(o){ let f=0; for(const h of one){ const v=fipOf(h); if(v!=null)f+=v*(h.outs||0); } fip=f/o; } } }catch(e){}
      S[p.id]={P:p.isP?1:0,a:p.age,one:agg(one),fut:agg(fut),war:+war.toFixed(2),fip:fip==null?null:+fip.toFixed(2)}; } };
  const takeOpen=(y)=>{ const S=open[y]={}; for(const p of Object.values(G.players)){ if(p.retired||p.prospect||p.team==null)continue; if(p.joinY!=null&&p.joinY>y)continue;
      S[p.id]={o:+ovr(p).toFixed(2),a:p.age,P:p.isP?1:0,f:p.foreign?1:0,t:p.team,dy:p.draft?p.draft.y:null,rd:p.draft?p.draft.rd:null,pt:+(p.pot||0).toFixed(1),rk:p.realK??null}; } };
  let lastY=G.year, stall=0, lastD=G.day, openedY=null;
  while(G.year<y0+seasons){ advance('day'); if(G.day===lastD){ if(++stall>5) throw Error('stall '+(blocker()||'')); } else stall=0; lastD=G.day;
    if(G.cal&&G.day>=G.cal.open&&openedY!==G.year){ openedY=G.year; takeOpen(G.year); }
    const d=G.draft; if(d&&d.done&&d.y&&!picks[d.y]){ const L=[]; for(const pk of d.picks||[]){ if(pk.pid==null)continue; const p=G.players[pk.pid]; if(!p)continue;
        L.push({id:p.id,rd:pk.rd,no:pk.no,terr:pk.terr?1:0,tid:pk.tid,P:p.isP?1:0,a:p.age,c:p.college?1:0,o:+ovr(p).toFixed(2),pt:+p.pot.toFixed(2),ready:p.ready?1:0,blue:p.blue?1:0,dt:p.dt||null,r:{...p.r}}); }
      picks[d.y]=L; }
    if(G.year!==lastY){ takeLines(lastY); lastY=G.year; } }
  takeLines(lastY);
  return {y0,picks,open,lines};
`;

function run() {
  const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);
  const { engine, core } = build({ write: false, embedded3d: false });
  const fn = new Function('Math', 'seasons', engine + src);
  const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
  const out = { seeds, seasons, runs: [] };
  for (const seed of seeds) {
    const math = Object.create(Math); math.random = seededRandom(seed);
    const t0 = Date.now();
    out.runs.push({ seed, ...fn(math, seasons) });
    console.error('seed', seed, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
    if (values.out) fs.writeFileSync(values.out, JSON.stringify(out));
  }
  return out;
}

const out = values.in ? { runs: values.in.split(',').flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).runs) } : run();
const { core } = build({ write: false, embedded3d: false });
const dvF = new Function(core + '\nreturn FrontOfficeCore.dv;')();
const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null;
const pct = (n, d) => d ? Math.round(n / d * 100) + '%' : '-';
const era = s => s.outs ? s.er * 27 / s.outs : null;
const ops = s => { if (!s.pa) return null; const ab = s.ab || 0, h = s.h || 0; const obp = (h + (s.bb || 0) + (s.hbp || 0)) / Math.max(1, s.pa); const tb = h + (s.d || 0) + 2 * (s.tr || 0) + 3 * (s.hr || 0); return obp + (ab ? tb / ab : 0); };
const sumS = (L, k) => L.reduce((s, x) => s + (x[k] || 0), 0);
const poolP = L => { const outs = sumS(L.map(x => x.one), 'outs'), er = sumS(L.map(x => x.one), 'er'); const fo = L.filter(x => x.fip != null && x.one.outs); const fip = fo.length ? sumS(fo.map(x => ({ v: x.fip * x.one.outs })), 'v') / sumS(fo.map(x => x.one), 'outs') : null;
  return { ip: outs / 3, era: outs ? er * 27 / outs : null, fip, war: sumS(L, 'war') }; };
const poolB = L => { const s = {}; for (const x of L) for (const k in x.one) s[k] = (s[k] || 0) + x.one[k]; return { pa: s.pa || 0, ops: ops(s), war: sumS(L, 'war') }; };
const f2 = v => v == null ? '-' : v.toFixed(2), f3 = v => v == null ? '-' : v.toFixed(3).replace(/^0/, '');

/* ---- regular level: display rating of 1군 regulars at the opening (domestic, >=300 PA or >=90 IP that season) */
const reg = { P: [], B: [] };
for (const R of out.runs) for (const y in R.open) { const L = R.lines[y] || {}; for (const id in R.open[y]) { const o = R.open[y][id], l = L[id]; if (!l || o.f) continue;
  if (o.P && (l.one.outs || 0) >= 270) reg.P.push(dvF(o.o)); if (!o.P && (l.one.pa || 0) >= 300) reg.B.push(dvF(o.o)); } }
const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(f * (s.length - 1))]; };
console.log('== domestic 1군 regulars (opening display): P n', reg.P.length, 'p25', q(reg.P, .25), 'median', q(reg.P, .5), '| B n', reg.B.length, 'p25', q(reg.B, .25), 'median', q(reg.B, .5));
const regP25 = { P: q(reg.P, .25), B: q(reg.B, .25) };

/* ---- draft picks: display at draft */
const picks = []; for (const R of out.runs) for (const y in R.picks) for (const p of R.picks[y]) picks.push({ ...p, y: +y, R });
const grp = [['1차/우선(rd0)', p => p.rd === 0], ['1R', p => p.rd === 1], ['2R', p => p.rd === 2], ['3-5R', p => p.rd >= 3 && p.rd <= 5], ['6R+', p => p.rd >= 6]];
console.log('== at draft (display): n, mean, p75, max, share >= regular p25 (P ' + regP25.P + ' / B ' + regP25.B + '), ready-now flag share');
for (const [lab, f] of grp) { const L = picks.filter(f); if (!L.length) continue; const d = L.map(p => dvF(p.o));
  console.log(`${lab}: n ${L.length} mean ${mean(d)} p75 ${q(d, .75)} max ${Math.max(...d)} >=reg ${pct(L.filter(p => dvF(p.o) >= regP25[p.P ? 'P' : 'B']).length, L.length)} >=55 ${pct(d.filter(v => v >= 55).length, L.length)} >=60 ${pct(d.filter(v => v >= 60).length, L.length)} ready ${pct(L.filter(p => p.ready).length, L.length)} HS ${pct(L.filter(p => !p.c).length, L.length)}`); }

/* ---- first 3 seasons */
console.log('== first seasons after draft (k=1 is the season right after the draft): share of picks with any 1군 play, 1군 IP/PA per pick, pooled ERA/FIP | OPS, WAR per pick, mean opening display');
for (const [lab, f] of grp.slice(0, 3).concat([['1R+rd0', p => p.rd <= 1]])) for (const P of [1, 0]) { const L = picks.filter(p => f(p) && p.P === P); if (!L.length) continue;
  const row = []; for (let k = 1; k <= 3; k++) { const S = L.filter(p => p.R.lines[p.y + k]); if (!S.length) continue; const ls = S.map(p => p.R.lines[p.y + k][p.id] || { one: {}, fut: {}, war: 0, fip: null });
    const op = S.map(p => p.R.open[p.y + k] && p.R.open[p.y + k][p.id]).filter(Boolean).map(o => dvF(o.o));
    const used = ls.filter(l => (P ? l.one.outs : l.one.pa) > 0).length;
    if (P) { const s = poolP(ls); row.push(`y${k} n${S.length} disp ${mean(op)} 1군 ${pct(used, S.length)} IP/pick ${(s.ip / S.length).toFixed(0)} ERA ${f2(s.era)} FIP ${f2(s.fip)} WAR/pick ${(s.war / S.length).toFixed(2)}`); }
    else { const s = poolB(ls); row.push(`y${k} n${S.length} disp ${mean(op)} 1군 ${pct(used, S.length)} PA/pick ${(s.pa / S.length).toFixed(0)} OPS ${f3(s.ops)} WAR/pick ${(s.war / S.length).toFixed(2)}`); } }
  console.log(`${lab} ${P ? 'P' : 'B'}: ${row.join(' | ')}`); }

/* ---- same opening display: rookies (seasons 1-3 after draft) vs veterans (age >= 27) */
console.log('== same opening display band, 1군 stats per player-season: rookie (1-3 seasons after draft) vs veteran (domestic, age 27+)');
const bands = [[40, 47], [48, 52], [53, 57], [58, 62], [63, 70], [71, 100]];
const rows = []; for (const R of out.runs) for (const y in R.open) { const L = R.lines[y] || {}; for (const id in R.open[y]) { const o = R.open[y][id]; if (o.f) continue; const l = L[id]; if (!l) continue;
  const k = o.dy != null ? +y - o.dy : null; rows.push({ ...o, l, k, d: dvF(o.o) }); } }
for (const P of [1, 0]) for (const [lo, hi] of bands) { const B = rows.filter(r => r.P === P && r.d >= lo && r.d <= hi);
  const rk = B.filter(r => r.k != null && r.k >= 1 && r.k <= 3), vt = B.filter(r => r.a >= 27);
  const f = (L) => { if (!L.length) return 'n0'; const ls = L.map(r => r.l); const used = ls.filter(l => (P ? l.one.outs : l.one.pa) > 0).length;
    if (P) { const s = poolP(ls); return `n${L.length} 1군 ${pct(used, L.length)} IP/ps ${(s.ip / L.length).toFixed(0)} ERA ${f2(s.era)} FIP ${f2(s.fip)} WAR/100IP ${s.ip ? (s.war / s.ip * 100).toFixed(2) : '-'}`; }
    const s = poolB(ls); return `n${L.length} 1군 ${pct(used, L.length)} PA/ps ${(s.pa / L.length).toFixed(0)} OPS ${f3(s.ops)} WAR/600PA ${s.pa ? (s.war / s.pa * 600).toFixed(2) : '-'}`; };
  console.log(`${P ? 'P' : 'B'} disp ${lo}-${hi}: rookie ${f(rk)} || veteran ${f(vt)}`); }
/* league 1군 baseline */
for (const R of out.runs) { const ys = Object.keys(R.lines); const all = ys.flatMap(y => Object.values(R.lines[y])); const pp = poolP(all.filter(l => l.P)), bb = poolB(all.filter(l => !l.P));
  console.log('seed', R.seed, 'league 1군 ERA', f2(pp.era), 'FIP', f2(pp.fip), 'OPS', f3(bb.ops)); }
