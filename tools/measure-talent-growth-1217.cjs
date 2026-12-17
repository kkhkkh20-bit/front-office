'use strict';
/* League growth vs rookie quality (cafe 12-17: after expansion, round-1 picks 6-7 were only 3.5-4 stars).
   Spectator world, expansion pace 'fast' (or PACE=manual... not used), N seasons per seed. Per draft:
   clubs, class size, true potential counts 63+ (4.5 stars) / 66+ (5 stars), per club, and round-1 pick potential by slot (non-priority picks).
   Usage: node tools/measure-talent-growth-1217.cjs [--seeds 1,2,3] [--seasons 18] [--engine dist/engine.js] [--out f.json]
          node tools/measure-talent-growth-1217.cjs --in a.json[,b.json]  (summary only) */
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');
const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2,3' }, seasons: { type: 'string', default: '18' }, engine: { type: 'string', default: '' }, out: { type: 'string', default: '' }, in: { type: 'string', default: '' }, pace: { type: 'string', default: 'fast' } } });

const src = `
  const sim0=simGame; simGame=(day,home,away,po,cfg)=>sim0(day,home,away,po,{...cfg,pitchRecords:false});
  DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
  expPaceSet(pace,true);
  const y0=G.year, drafts={};
  const sd0=startDraft; startDraft=function(){ const r=sd0.apply(this,arguments); try{ if(!drafts[G.year]){ const L=draftBoardPool();
      drafts[G.year]={clubs:G.teams.length,n:L.length,hs:L.filter(p=>!p.college).length,pot:L.map(p=>+(+p.pot).toFixed(1)).sort((a,b)=>b-a)}; } }catch(e){ drafts[G.year]={err:String(e)}; } return r; };
  const fd0=finishDraft; finishDraft=function(){ try{ const d=G.draft, D=drafts[G.year]; if(D&&d&&!D.r1){ D.r1=d.picks.filter(k=>k.rd===1&&!k.pri&&!k.terr).map(k=>k.pid>0&&G.players[k.pid]?+(+G.players[k.pid].pot).toFixed(1):null); D.pri=d.picks.filter(k=>k.pri).map(k=>k.pid>0&&G.players[k.pid]?+(+G.players[k.pid].pot).toFixed(1):null); save({y0,drafts}); } }catch(e){} return fd0.apply(this,arguments); };
  let stall=0, lastD=G.day;
  while(G.year<y0+seasons){ advance('day'); if(G.day===lastD){ if(++stall>5) throw Error('stall '+(blocker()||'')); } else stall=0; lastD=G.day; }
  return {y0,drafts,born:G.teams.filter(t=>t.born).map(t=>t.born)};
`;

function run() {
  const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);
  const b = build({ write: false, embedded3d: false });
  const engine = values.engine ? fs.readFileSync(values.engine, 'utf8') : b.engine;
  const fn = new Function('Math', 'seasons', 'pace', 'save', engine + src);
  const seededRandom = new Function(b.core + '\nreturn FrontOfficeCore.createSeededRandom;')();
  const out = { seeds, seasons, runs: [] };
  for (const seed of seeds) {
    const math = Object.create(Math); math.random = seededRandom(seed);
    const t0 = Date.now();
    const save = r => { if (values.out) fs.writeFileSync(values.out + '.part', JSON.stringify({ seeds, seasons, runs: [...out.runs, { seed, ...r }] })); };
    out.runs.push({ seed, ...fn(math, seasons, values.pace, save) });
    console.error('seed', seed, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
    if (values.out) fs.writeFileSync(values.out, JSON.stringify(out));
  }
  return out;
}

const out = values.in ? { runs: values.in.split(',').flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).runs) } : run();
const f = (x, d = 2) => x == null || Number.isNaN(x) ? '-' : x.toFixed(d);
console.log('\n| seed | year | clubs | class | 63+ | 66+ | 63+/club | r1 slot1-3 | slot4-7 | slot8-10 | slot11+ | priority |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const grp = {}; const m = a => { a = a.filter(x => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
for (const R of out.runs) for (const y of Object.keys(R.drafts).sort()) { const d = R.drafts[y]; if (d.err || !d.pot) continue;
  const a = d.pot.filter(v => v >= 63).length, b = d.pot.filter(v => v >= 66).length, r1 = d.r1 || [];
  console.log(`| ${R.seed} | ${y} | ${d.clubs} | ${d.n} | ${a} | ${b} | ${f(a / d.clubs)} | ${f(m(r1.slice(0, 3)), 1)} | ${f(m(r1.slice(3, 7)), 1)} | ${f(m(r1.slice(7, 10)), 1)} | ${f(m(r1.slice(10)), 1)} | ${f(m(d.pri || []), 1)} |`);
  const k = d.clubs <= 10 ? '10' : d.clubs <= 12 ? '11-12' : '13+'; const G = grp[k] = grp[k] || { n: 0, cls: 0, a: 0, b: 0, pc: 0, s: [[], [], [], []], top: [] };
  G.n++; G.cls += d.n / d.clubs; G.a += a; G.b += b; G.pc += a / d.clubs; G.s[0].push(m(r1.slice(0, 3))); G.s[1].push(m(r1.slice(3, 7))); G.s[2].push(m(r1.slice(7, 10))); G.s[3].push(m(r1.slice(10)));
  G.top.push(m(d.pot.slice(0, d.clubs))); }
console.log('\n| clubs | drafts | class per club | 63+ per draft | 66+ per draft | 63+ per club | best-N (N=clubs) mean | r1 1-3 | 4-7 | 8-10 | 11+ |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const k of ['10', '11-12', '13+']) { const G = grp[k]; if (!G) continue;
  console.log(`| ${k} | ${G.n} | ${f(G.cls / G.n, 1)} | ${f(G.a / G.n)} | ${f(G.b / G.n)} | ${f(G.pc / G.n)} | ${f(m(G.top), 1)} | ${G.s.map(s => f(m(s), 1)).join(' | ')} |`); }
