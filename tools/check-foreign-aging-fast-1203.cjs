'use strict';
/* Fast aging probe (owner 12-03 외국인 노화; slow full-season version: check-foreign-aging-1203.cjs).
   Start world, then N bare winters (develop + June decline, no games) for every league-club player 29+.
   With an elite value, players 31-35 are copied and set to that internal overall first (75 = display ~90).
   node tools/check-foreign-aging-fast-1203.cjs [seeds=1,2,3] [winters=5] [elite=0] */
const path = require('node:path');
const root = path.resolve(__dirname, '..'); const { build } = require('./build.cjs');
const seeds = (process.argv[2] || '1,2,3').split(',').map(Number), winters = Number(process.argv[3] || 5);
const src = `DEMO.on=false; newGame(0,{real:true});
const lg=new Set(G.teams.map(t=>t.id)); const L=Object.values(G.players).filter(p=>p.team!=null&&lg.has(p.team)&&!p.prospect&&p.age>=29);
const rows=[];
if(ELITE){ const E=[]; for(const p of L){ if(p.age<31||p.age>35)continue; const q=JSON.parse(JSON.stringify(p)); q.id=p.id+1e6; setOvr(q,ELITE); delete q.declP; q.pot=Math.max(q.pot,ovr(q)); G.players[q.id]=q; E.push(q); } L.length=0; L.push(...E); }
for(let w=0;w<winters;w++){ for(const p of L){ const o0=ovr(p), a=p.age; develop(p); const r={...p.r}; for(const k in (p.declP||{}))r[k]+=p.declP[k]; rows.push({f:p.foreign?1:0,a,o0,d:ovr({...p,r})-o0,disp:dvRaw(o0)}); }
  declApply(); G.year++; }
return rows;`;
const { engine, core } = build({ root, write: false, embedded3d: false });
const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const dv = new Function(core + '\nreturn FrontOfficeCore.dvRaw;')();
const ELITE=Number(process.argv[4]||0); const run = new Function('Math', 'winters','ELITE', engine + src);
const rows = []; for (const s of seeds) { const m = Object.create(Math); m.random = seededRandom(s); rows.push(...run(m, winters, ELITE)); }
const band = a => a <= 30 ? null : a <= 33 ? '31-33' : a <= 35 ? '34-35' : a <= 37 ? '36-37' : '38+';
const dvd = x => dv(x.o0 + x.d) - dv(x.o0);
const fmt = L => L && L.length ? `n=${String(L.length).padStart(4)} ${(L.reduce((s, x) => s + x.d, 0) / L.length).toFixed(2).padStart(6)} (disp ${(L.reduce((s, x) => s + dvd(x), 0) / L.length).toFixed(2).padStart(6)})` : 'n=   0';
const show = (t, R) => { console.log('\n== ' + t); for (const b of ['31-33', '34-35', '36-37', '38+']) { const B = R.filter(r => band(r.a) === b); console.log(b.padEnd(6) + ' foreign ' + fmt(B.filter(r => r.f)) + ' | domestic ' + fmt(B.filter(r => !r.f))); } };
show('all (internal ovr change per winter, display change in parens)', rows);
show('display 80+ before winter', rows.filter(r => r.disp >= 80));
show('display 85+ before winter', rows.filter(r => r.disp >= 85));
show('display 72-80', rows.filter(r => r.disp >= 72 && r.disp < 80));
show('display <72', rows.filter(r => r.disp < 72));
