'use strict';
/* Summarize tools/check-delegate-1212.cjs output: node tools/lib/delegate-summary-1212.cjs <run.json> [label]
   Per seed and season: user club vs AI median/rank on the same measures, plus forced actions (gaps). */
const fs=require('node:fs');
const [file,label='']=process.argv.slice(2); const runs=JSON.parse(fs.readFileSync(file,'utf8'));
const med=a=>{ const b=a.filter(x=>x!=null).sort((x,y)=>x-y); if(!b.length)return null; const m=b.length>>1; return b.length%2?b[m]:(b[m-1]+b[m])/2; };
const f1=x=>x==null?'-':Number.isInteger(x)?String(x):x.toFixed(1);
const rows=[]; const tot={forced:{},gaps:0};
for(const r of runs){
  if(r.error){ rows.push(`seed ${r.seed}: ERROR ${String(r.error).slice(0,200)}`); continue; }
  const fy=r.unempAt&&+(/(\d{4})시즌/.exec(r.unempAt.msg||'')||[])[1]||null; /* GM fired: later seasons are AI-run */
  const u=r.user; for(const [k,v] of Object.entries(r.forced||{}))tot.forced[k]=(tot.forced[k]||0)+v;
  for(const y of Object.keys(r.snap).sort()){
    const S=r.snap[y]; if(!S.open||!S.end)continue; const ids=Object.keys(S.end).map(Number), ai=ids.filter(t=>t!==u);
    const o=t=>S.open[t]||{}, e=t=>S.end[t]||{}, inj=t=>(r.injAudit[y]||{})[t]||0, KL=t=>(r.keyLostY[y]||{})[t], kl=t=>{ const v=KL(t); return Array.isArray(v)?v.length:v?v.key.length:0; }, wo=t=>(KL(t)||{}).warOut||0, wi=t=>(KL(t)||{}).warIn||0;
    const wp=t=>{ const x=e(t); return x.w+x.l?x.w/(x.w+x.l):null; };
    const bl=(r.backlog||[]).filter(b=>String(b.y)===y);
    const row={seed:r.seed,y:fy&&+y>fy?y+' (AI)':fy&&+y===fy?y+' 경질':y,
      wins:`${e(u).w} (AI med ${f1(med(ai.map(t=>e(t).w)))})`, rank:`${e(u).rank}/${ids.length}`,
      trust:f1(e(u).trust), fgn:`${o(u).fgn}/${o(u).fgnMax} (AI med ${f1(med(ai.map(t=>o(t).fgn)))})`,
      roster:`${o(u).roster}${o(u).rosterOk?'':' !'}`, entry:`${o(u).entry}/${o(u).entryLim}`,
      draft:`${o(u).draftJoined}/${o(u).drafted} (AI med ${f1(med(ai.map(t=>o(t).drafted)))})`,
      str:`${f1(o(u).str)} (AI med ${f1(med(ai.map(t=>o(t).str)))})`, keyLost:`${kl(u)} (AI med ${f1(med(ai.map(kl)))})`, warNet:`${f1(wi(u)-wo(u))} (AI med ${f1(med(ai.map(t=>wi(t)-wo(t))))})`, injE:`${inj(u)} (AI med ${f1(med(ai.map(inj)))})`,
      cash:`${f1(e(u).cash)} (AI med ${f1(med(ai.map(t=>e(t).cash)))})`,
      unread:bl.length?Math.max(...bl.map(b=>b.unread)):'-', events:bl.length?Math.max(...bl.map(b=>b.ev)):'-'};
    rows.push(row);
  }
}
const cols=['seed','y','wins','rank','trust','fgn','roster','entry','draft','str','keyLost','warNet','injE','cash','unread','events'];
let out=`## ${label}\n\n| ${cols.join(' | ')} |\n|${cols.map(()=>'---').join('|')}|\n`;
for(const r of rows)out+=typeof r==='string'?`| ${r} |\n`:`| ${cols.map(c=>r[c]).join(' | ')} |\n`;
out+=`\nForced actions (Continue was blocked): ${JSON.stringify(tot.forced)}\n`;
for(const r of runs)if(r.gaps&&r.gaps.length)out+=`\nseed ${r.seed} gaps: `+r.gaps.slice(0,12).map(g=>`${g.date} ${g.k}`).join('; ')+'\n';
process.stdout.write(out);
