'use strict';
/* Elite rookie talent frequency (owner 12-12, docs/claude/rookie-stars-1212.md). Spectator world, N seasons per seed.
   Per draft (startDraft, before the first pick): true potential counts of draftBoardPool() at 70/66/65/60/53+, plus elite-tier flags.
   Per season (just before offseason()): ovr mean of all active joined players, domestic, top-10 domestic, 1군 (e1).
   Usage: node tools/measure-rookie-stars-1212.cjs [--seeds 1,2,3,4,5] [--seasons 20] [--engine dist/engine.js] [--out f.json]
          node tools/measure-rookie-stars-1212.cjs --in a.json[,b.json]  (summary only) */
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');
const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2,3,4,5' }, seasons: { type: 'string', default: '20' }, engine: { type: 'string', default: '' }, out: { type: 'string', default: '' }, in: { type: 'string', default: '' } } });

const src = `
  const sim0=simGame; simGame=(day,home,away,po,cfg)=>sim0(day,home,away,po,{...cfg,pitchRecords:false});
  DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
  const y0=G.year, drafts={}, seasonsOut={};
  const sd0=startDraft; startDraft=function(){ const r=sd0.apply(this,arguments); try{ if(!drafts[G.year]){ const L=draftBoardPool();
      drafts[G.year]={n:L.length,pot:L.map(p=>+(+p.pot).toFixed(1)).filter(v=>v>=53).sort((a,b)=>b-a),st:L.filter(p=>p.starT===G.year).map(p=>({pot:+p.pot.toFixed(1),g:p.starG?1:0,c:p.college?1:0,hs4:p.hs4School?1:0}))}; } }catch(e){ drafts[G.year]={err:String(e)}; } return r; };
  const off0=offseason; offseason=function(){ try{ if(!seasonsOut[G.year]){ const A=Object.values(G.players).filter(p=>!p.retired&&!p.prospect&&p.team!=null&&!(p.joinY!=null&&p.joinY>G.year));
      const o=L=>L.map(p=>ovr(p)), m=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null; const D=A.filter(p=>!p.foreign), E=A.filter(p=>p.e1);
      const dT=o(D).sort((a,b)=>b-a);
      seasonsOut[G.year]={all:m(o(A)),dom:m(o(D)),top10:m(dT.slice(0,10)),domMax:dT[0],e1:m(o(E)),n:A.length,ne1:E.length}; } }catch(e){ seasonsOut[G.year]={err:String(e)}; } return off0.apply(this,arguments); };
  let stall=0, lastD=G.day;
  while(G.year<y0+seasons){ advance('day'); if(G.day===lastD){ if(++stall>5) throw Error('stall '+(blocker()||'')); } else stall=0; lastD=G.day; }
  return {y0,drafts,seasons:seasonsOut};
`;

function run() {
  const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);
  const b = build({ write: false, embedded3d: false });
  const engine = values.engine ? fs.readFileSync(values.engine, 'utf8') : b.engine;
  const fn = new Function('Math', 'seasons', engine + src);
  const seededRandom = new Function(b.core + '\nreturn FrontOfficeCore.createSeededRandom;')();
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
const TH = [70, 66, 65, 60, 53];
for (const [lab, from] of [['all drafts', 0], ['after the first draft (y0+1..)', 1]]) {
  console.log('\n' + lab + '\n| true pot >= | total | per season | zero seasons | longest gap (years) | per-seed longest |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  for (const t of TH) { let tot = 0, n = 0, zero = 0, gapMax = 0; const per = [];
    for (const R of out.runs) { let g = 0, gm = 0; for (const y of Object.keys(R.drafts).sort()) { const d = R.drafts[y]; if (!d.pot || +y < R.y0 + from) continue; const c = d.pot.filter(v => v >= t).length; tot += c; n++; if (!c) { zero++; g++; gm = Math.max(gm, g); } else g = 0; } per.push(gm); gapMax = Math.max(gapMax, gm); }
    console.log(`| ${t} | ${tot} | ${(tot / n).toFixed(2)} | ${zero}/${n} | ${gapMax} | ${per.join('/')} |`); } }
const yrs = {}; for (const R of out.runs) for (const y in R.seasons) { const s = R.seasons[y]; if (s.err) continue; (yrs[y] = yrs[y] || []).push(s); }
const avg = (L, k) => L.length ? (L.reduce((a, s) => a + s[k], 0) / L.length).toFixed(2) : '-';
const ys = Object.keys(yrs).sort(); const span = (a, b) => ys.filter(y => +y >= a && +y <= b).flatMap(y => yrs[y]);
console.log('\n| seasons | all mean | domestic mean | top-10 domestic | domestic max | 1군 mean |');
console.log('| --- | --- | --- | --- | --- | --- |');
if (ys.length) { const y0 = +ys[0], yl = +ys[ys.length - 1];
  for (const [a, b] of [[y0, y0], [y0, y0 + 4], [y0 + 5, y0 + 9], [y0 + 10, y0 + 14], [y0 + 15, yl], [yl, yl], [y0, yl]]) { const L = span(a, b); if (!L.length) continue;
    console.log(`| ${a}${b !== a ? '~' + b : ''} | ${avg(L, 'all')} | ${avg(L, 'dom')} | ${avg(L, 'top10')} | ${avg(L, 'domMax')} | ${avg(L, 'e1')} |`); } }
let st = 0, sg = 0, sc = 0, s4 = 0; for (const R of out.runs) for (const y in R.drafts) for (const s of R.drafts[y].st || []) { st++; sg += s.g; sc += s.c; s4 += s.hs4; }
console.log(`\nelite/star flags in boards: ${st} (generational ${sg}, college ${sc}, hs4 returnee ${s4})`);
