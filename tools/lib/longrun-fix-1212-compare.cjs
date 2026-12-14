'use strict';
/* Before/after tables for the long-run fix (12-12). Input: per-seed run files written by tools/measure-longrun-1212.cjs (out-<seed>-runs/seed-<seed>.json).
   node tools/lib/longrun-fix-1212-compare.cjs --before a.json,b.json --after c.json,d.json [--seasons 20]  -> markdown on stdout. Read only. */
const fs=require('node:fs');const {parseArgs}=require('node:util');
const {values:o}=parseArgs({options:{before:{type:'string'},after:{type:'string'},seasons:{type:'string',default:'99'},club:{type:'string',default:'창원'}}});
const load=L=>L.split(',').filter(Boolean).map(f=>{const d=JSON.parse(fs.readFileSync(f,'utf8'));return d.runs?d.runs[0]:d;});
const N=+o.seasons;
const inc=(S,re)=>(S.inc||[]).filter(x=>re.test(x[0])).reduce((n,x)=>n+x[1],0);
function clubs(run){const rows=(run.rows||[]).filter(r=>r.finance&&r.index<=N);const by=new Map();
 for(const r of rows){const reg=new Map(((r.regular||{}).teams||[]).map(x=>[x.tid,x]));
  for(const t of r.finance.teams){if(!t.settlement)continue;const g=reg.get(t.id)||{};const S=t.settlement;const e={y:r.year,cash:S.cash,capR:t.capRatio,parent:inc(S,/^모기업/),rank:g.rank,w:g.w,l:g.l,n:r.finance.teams.length,exp:!!g.expansion,first:g.firstActiveYear};
   if(!by.has(t.name))by.set(t.name,[]);by.get(t.name).push(e);}}
 return {rows,by};}
const streak=a=>{let m=0,c=0;for(const x of a){c=x<0?c+1:0;m=Math.max(m,c);}return m;};
const avg=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:NaN;const f1=x=>Number.isFinite(x)?x.toFixed(1):'—';const f3=x=>Number.isFinite(x)?x.toFixed(3).replace(/^0/,''):'—';const pct=x=>Number.isFinite(x)?(x*100).toFixed(1)+'%':'—';const eok=x=>Number.isFinite(x)?(x/100).toFixed(1):'—';
function clubRow(label,run){const {by}=clubs(run);const k=[...by.keys()].find(n=>n.includes(o.club));const a=k?by.get(k):[];const c=a.map(x=>x.cash);
 return `| ${label} | ${run.seed} | ${a.length} | ${c.filter(x=>x<0).length}/${a.length} | ${streak(c)} | ${eok(Math.min(...c))} | ${eok(c[c.length-1])} | ${pct(avg(a.map(x=>x.capR)))} | ${eok(avg(a.map(x=>x.parent)))} | ${f3(avg(a.map(x=>x.w/(x.w+x.l))))} | ${f1(avg(a.map(x=>x.rank)))} |`;}
function leagueRow(label,run){const {rows,by}=clubs(run);let neg=0,tot=0,maxS=0,who='';for(const [n,a] of by){const c=a.map(x=>x.cash);neg+=c.filter(x=>x<0).length;tot+=c.length;const s=streak(c);if(s>maxS){maxS=s;who=n;}}
 const all=[...by.values()].flat();const champs=rows.map(r=>r.champion).filter(x=>x!=null);const cnt={};for(const c of champs)cnt[c]=(cnt[c]||0)+1;const top3=Object.values(cnt).sort((a,b)=>b-a).slice(0,3).reduce((n,x)=>n+x,0);
 return `| ${label} | ${run.seed} | ${rows.length} | ${neg}/${tot} | ${maxS} (${who}) | ${eok(avg(all.map(x=>x.cash)))} | ${pct(avg(all.map(x=>x.capR)))} | ${Object.keys(cnt).length} | ${champs.length?pct(top3/champs.length):'—'} |`;}
function expRows(label,run){const {by}=clubs(run);const out=[];for(const [n,a] of by){if(!a.some(x=>x.exp))continue;const s=a.filter(x=>x.rank!=null);const y3=s.slice(0,3),y46=s.slice(3,6);
 out.push(`| ${label} | ${run.seed} | ${n} | ${s[0]?s[0].y:'—'} | ${s.map(x=>x.rank+'/'+x.n).join(' · ')} | ${f3(avg(y3.map(x=>x.w/(x.w+x.l))))} | ${f1(avg(y3.map(x=>x.rank)))} | ${y46.length?f3(avg(y46.map(x=>x.w/(x.w+x.l)))):'—'} | ${y46.length?f1(avg(y46.map(x=>x.rank))):'—'} | ${pct(avg(y3.map(x=>x.capR)))} | ${a.map(x=>x.cash).filter(x=>x<0).length}/${a.length} |`);}
 return out.length?out:[`| ${label} | ${run.seed} | (no expansion within ${run.rows.filter(r=>r.index<=N).length} seasons) | | | | | | | | |`];}
const B=load(o.before||''),A=load(o.after||'');const sets=[['before',B],['after',A]];
const L=[];L.push(`### ${o.club} — settlement cash\n`,'| run | seed | seasons | negative settlement cash | longest run | lowest (억) | last (억) | avg cap use | avg parent inflow (억/yr) | win% | avg rank |','|---|---|---|---|---|---|---|---|---|---|---|');for(const [k,R] of sets)for(const r of R)L.push(clubRow(k,r));
L.push('\n### League economy and balance\n','| run | seed | seasons | negative club-seasons | longest club streak | avg settlement cash (억) | avg cap use | champions (distinct) | top-3 title share |','|---|---|---|---|---|---|---|---|---|');for(const [k,R] of sets)for(const r of R)L.push(leagueRow(k,r));
L.push('\n### Expansion clubs\n','| run | seed | club | first season | rank by season | win% yrs 1-3 | avg rank 1-3 | win% yrs 4-6 | avg rank 4-6 | cap use yrs 1-3 | negative cash seasons |','|---|---|---|---|---|---|---|---|---|---|---|');for(const [k,R] of sets)for(const r of R)L.push(...expRows(k,r));
console.log(L.join('\n'));
