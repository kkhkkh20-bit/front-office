'use strict';
/* Two-way rework probe (owner 12-13): spectator world (all clubs AI), N seasons per seed.
   Per season: two-way amateurs generated (G.twStat am), choices (P/B/two), active 이도류 count, conversions,
   and mean yearly growth (display scale) of 이도류 players on both sides vs one-way players from two-way classes.
   CTRL=1: controlled growth instead of a sim: the same 40 young pitchers of a fresh world are made 이도류 (other side 45/pot 62)
   and develop() runs 3 winters under a fixed seed, so two engines differ only by their growth rules.
   ONE=1 with CTRL=1: the same players stay one-way pitchers (reference).
   Usage: ENGINE=dist/engine.js node tools/measure-two-way-1213.cjs [--seeds 1,2,3] [--seasons 3] [--out file.json] */
const fs = require('node:fs'), path = require('node:path');
const { parseArgs } = require('node:util');
const HEADLESS = require('./lib/headless-season.cjs');
const { values } = parseArgs({ options: { seeds: { type: 'string', default: '1,2,3' }, seasons: { type: 'string', default: '3' }, out: { type: 'string', default: '' } } });
const seeds = values.seeds.split(',').map(Number), seasons = Number(values.seasons);
const ENGINE = process.env.ENGINE || path.join(__dirname, '..', 'dist/engine.js');
const src = `
${HEADLESS.rng}
  const sim0=simGame; simGame=(day,home,away,po,cfg)=>sim0(day,home,away,po,{...cfg,pitchRecords:false});
  DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
  const D=x=>FrontOfficeCore.dv(x); const y0=G.year; const snaps={}; const grow={two:[],two2:[],one:[]}; const census={};
  const snap=()=>{ const S={}; for(const id of G.twIds||[]){ const p=G.players[id]; if(!p||!p.tw||p.retired)continue; S[id]={m:p.tw.m,o:D(ovr(p)),o2:D(twOvr2(p)),isP:p.isP}; } return S; };
  let prev=snap(), lastY=G.year, stall=0, lastD=G.day;
  while(G.year<y0+seasons){ advance('day'); if(G.day===lastD){ if(++stall>5) throw Error('stall '+(blocker()||'')); } else stall=0; lastD=G.day;
    if(G.year!==lastY){ const cur=snap();
      for(const id in cur){ const a=prev[id], b=cur[id]; if(!a||a.m!==b.m||a.isP!==b.isP||a.m==='am'||a.m==='pend')continue;
        if(b.m==='two'){ grow.two.push(b.o-a.o); grow.two2.push(b.o2-a.o2); } else grow.one.push(b.o-a.o); }
      const c=twCensus(); census[lastY]={...c, sw:Object.values(G.players).filter(p=>p.tw&&p.tw.sw).length}; prev=cur; lastY=G.year; } }
  return {y0,stat:G.twStat||{},census,grow,calls};
`;
const ctrl = `
${HEADLESS.rng}
  DEMO.on=false; newGame(0,{real:true}); resignGM(); G.aiTruth=1; const D=x=>FrontOfficeCore.dv(x);
  const L=Object.values(G.players).filter(p=>p.team!=null&&p.isP&&!p.foreign&&p.age<=22).sort((a,b)=>a.id-b.id).slice(0,40); const g=[],g2=[];
  for(const p of L){ p.tw={m:ONE?'one':'two',r:{con:45,pow:45,eye:44,spd:50,def:45,vit:50},pot:62,potB:45,pos:'RF',hist:[],ch:{y:G.year,d:G.day,c:'two',by:'gm'}}; const o=D(ovr(p)), o2=D(twOvr2(p));
    for(let y=0;y<3;y++){ withRng(rngHash('twm',SEED,p.id,y),()=>develop(p)); p.age++; } g.push(D(ovr(p))-o); g2.push(D(twOvr2(p))-o2); }
  return {g,g2};`;
const engine = fs.readFileSync(ENGINE, 'utf8');
const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null;
const out = { engine: ENGINE, seeds, seasons, runs: [] };
if (process.env.CTRL) { for (const seed of seeds) { const r = new Function('SEED', 'ONE', fs.readFileSync(ENGINE, 'utf8') + ctrl)(seed, !!process.env.ONE); console.log(JSON.stringify({ seed, n: r.g.length, main3y: mean(r.g), other3y: mean(r.g2) })); } process.exit(0); }
for (const seed of seeds) {
  const t0 = Date.now();
  const r = new Function('SEED', 'seasons', engine + src)(seed, seasons);
  const row = { seed, stat: r.stat, census: r.census, n: { two: r.grow.two.length, one: r.grow.one.length }, g: { two: mean(r.grow.two), two2: mean(r.grow.two2), one: mean(r.grow.one) }, sec: Math.round((Date.now() - t0) / 1000) };
  out.runs.push(row); console.log(JSON.stringify(row));
}
if (values.out) fs.writeFileSync(values.out, JSON.stringify(out, null, 1));
