'use strict';
/* 12-05b2 measurement: foreign hitter positions (market pool + signed) and
   pitcher/hitter performance vs rating by club context, in AI-only worlds.
   node tools/measure-foreign-pitch-1205.cjs [--engine dist/engine.js] [--seeds 1,2] [--seasons 4] [--out file.json]
   Ablation: --ablate defcoach|ana|battery|coachP|park|fielddef|all (diagnostic only). */
const fs = require('node:fs'), path = require('node:path');
const { parseArgs } = require('node:util');
const { values: A } = parseArgs({ options: {
  engine: { type: 'string', default: path.resolve(__dirname, '../dist/engine.js') },
  seeds: { type: 'string', default: '1,2' }, seasons: { type: 'string', default: '4' },
  out: { type: 'string', default: '' }, ablate: { type: 'string', default: '' } } });
const engine = fs.readFileSync(A.engine, 'utf8');
const core = engine.slice(0, engine.indexOf('const FO_RNG0'));
const body = String.raw`
return (()=>{
DEMO.on=false; newGame(0,{real:true}); const refused=resignGM(); if(refused||!G.unemp) throw Error(refused||'no spectator');
const AB=ablate.split(',').filter(Boolean);
if(AB.includes('defcoach')){ const f=coachDefenseV; coachDefenseV=t=>55; }
if(AB.includes('ana')){ const f=anaEff; anaEff=t=>{ const v=f(t); return {...v,bab:.0016,bat:.0012}; }; }
if(AB.includes('battery')){ coachBatteryPlan=t=>0; }
if(AB.includes('coachP')){ const f=coachBoost; coachBoost=p=>p.isP?0:f(p); }
if(AB.includes('coachB')){ const f=coachBoost; coachBoost=p=>p.isP?f(p):0; }
if(AB.includes('park')){ parkHRM=()=>1; }
const out={market:[],signed:[],pit:[],bat:[],teams:[]};
const y0=G.year; let snapY=null, midY=null; const R0={}, RM={}, CB={}, seenMk=new Set();
const fpos=p=>p.pos;
const mTeamCtx=()=>G.teams.map(t=>({tid:t.id,dc:coachDefenseV(t.id),bab:anaEff(t.id).bab,bat:anaEff(t.id).bat,bp:coachBatteryPlan(t.id),park:(parkHRM(t.id,'R')+parkHRM(t.id,'L'))/2}));
const offRun=offseason; offseason=()=>{ const y=G.year;
  const rows=y1Rows(y), agg={};
  for(const z of rows){ const h=z.h; if(h.id==null&&h.pid==null)continue; }
  for(const p of Object.values(G.players)){ for(const t of new Set(p.hist.filter(h=>h.y===y&&h.lvl==='1군'&&!h.y2).map(h=>h.t))){ if(t==null)continue; const s=seasonTotalT(p,y,'1군',t); if(!s)continue;
      const r0=R0[p.id], rm=RM[p.id]; const rat=r0!=null&&rm!=null?(r0+rm)/2:rm??r0??ovr(p);
      const st=G.standings?.[t]||null; const row={y,id:p.id,t,age:p.age,rat,def:p.r.def,cb:CB[p.id]??null,f:p.foreign||'',pos:p.pos};
      if(p.isP){ if(!s.outs)continue; Object.assign(row,{outs:s.outs,er:s.er,r:s.r,h:s.h,bb:s.bb,hbp:s.hbp||0,so:s.so,hr:s.hr,bf:s.bf||0,sp:isSPr(p)?1:0}); out.pit.push(row); }
      else { if(!s.pa)continue; Object.assign(row,{pa:s.pa,ab:s.ab,hh:s.h,d:s.d,tr:s.tr,hr:s.hr,bb:s.bb,hbp:s.hbp||0,so:s.so,sf:s.sf||0}); out.bat.push(row); } } }
  out.teams.push({y,ctx:mTeamCtx()});
  const res=offRun(); return res; };
let lastYear=G.year, guard=0;
while(G.year<y0+seasons||(G.year===y0+seasons&&period()!=='season')){
  const per=period(), o=dobj(G.day);
  if(per==='season'&&snapY!==G.year){ snapY=G.year; for(const p of Object.values(G.players))if(p.team!=null)R0[p.id]=ovr(p);
    for(const p of Object.values(G.players))if(p.team!=null&&p.foreign==='용병'&&!p.isP)out.signed.push({y:G.year,id:p.id,pos:p.pos,ovr:ovr(p),t:p.team,isNew:p.fy===G.year?1:0,src:p.ovRecruit?'overseasRoster':p.fkbo?'exKBO':p.fsrc||'other'}); }
  if(per==='season'&&midY!==G.year&&G.cal&&G.day>=G.cal.open+80){ midY=G.year; for(const p of Object.values(G.players))if(p.team!=null){ RM[p.id]=ovr(p); try{ CB[p.id]=coachBoost(p); }catch(e){} } }
  if((o.m===12&&(o.d===10||o.d===28))||(o.m===1&&o.d===20)||(o.m===2&&o.d===10)){ for(const id of G.fmarket||[]){ const p=G.players[id]; if(!p||p.foreign!=='용병'||p.isP||seenMk.has(id))continue; seenMk.add(id); out.market.push({y:G.year,m:o.m,id,pos:p.pos,ovr:ovr(p),src:p.fsrc||''}); } }
  const d0=G.day; advance('day'); if(G.day===d0&&++guard>5)throw Error('stall '+dstr(d0)+' '+(typeof blocker==='function'?blocker():'')); if(G.day!==d0)guard=0;
  if(G.year!==lastYear){ lastYear=G.year; log('year '+G.year); }
}
return out; })();`;
const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const all = { seeds: [], ablate: A.ablate };
for (const seed of A.seeds.split(',').map(Number)) {
  const math = Object.create(Math); math.random = seededRandom(seed);
  const t0 = Date.now();
  const res = new Function('Math', 'seasons', 'ablate', 'log', engine + body)(math, Number(A.seasons), A.ablate, m => console.error('seed', seed, m, ((Date.now() - t0) / 1000).toFixed(0) + 's'));
  all.seeds.push({ seed, ...res });
}
const file = A.out || path.join(process.env.TMPDIR || '/tmp', 'measure-1205.json');
fs.writeFileSync(file, JSON.stringify(all));
console.log('wrote', file);
