/* Usage (in the folder holding main-<seed>.json / new-<seed>.json from run.cjs): [NEWPFX=main WARRAW=1] node table.cjs */
const fs=require('fs'); const {calc,POS}=require('./an.cjs');
const K={'1B':.55,'2B':.85,'3B':.58,SS:.8,LF:.72,CF:.85,RF:.62};
const st=a=>{const n=a.length,m=a.reduce((s,x)=>s+x,0)/n;return{m,sd:Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/n)};};
const fmt=v=>(v>=0?'+':'')+v.toFixed(1);
const out=[], posT=[];
for(const seed of [11,22,33])for(const ver of ['main','new']){ const D=JSON.parse(fs.readFileSync(`${ver==="main"?"main":(process.env.NEWPFX||"new")}-${seed}.json`)); const warRaw=ver==="main"||process.env.WARRAW;
 D.seasons.forEach((S,si)=>{ const rows=[], pos={};
  for(const p of S.P){ const dz=Object.assign({},p.dz); if(p.fdC&&!dz.C)dz.C=[]; let o=0,ru=0,ch=0,war=0,top=null;
    for(const k in dz){ if(!POS.includes(k))continue; let x;
      if(ver==='main'){ const a=calc(dz[k],k,S.lg,p.fdC,'w'), b=calc(dz[k],k,S.lg,p.fdC,'raw'); x={...a,war:b.runs}; }
      else { const b=calc(dz[k],k,S.lg,p.fdC,"raw"), kk=K[k]??.8; const oaa=b.oaa*kk; x={...b,oaa,runs:.8*oaa+b.arm+b.cr}; x.war=warRaw?b.runs:x.runs; }
      o+=x.oaa; ru+=x.runs; war+=x.war; ch+=x.ch; if(!top||x.ch>top.ch)top=x; }
    rows.push({o,ru,ch,warDef:war/S.rpw,war:p.war||0,pa:p.pa,pos:top&&top.pos}); }
  for(const p of S.P)for(const r of p.rows)for(const k in r.dz){ if(!POS.includes(k)||k==='P')continue; const b=calc(r.dz[k],k,S.lg,null,'raw'); const v=ver==='main'?calc(r.dz[k],k,S.lg,null,'w').oaa:b.oaa*(K[k]??.8); pos[k]=(pos[k]||0)+v; }
  // league sum from the league table itself: sum(outs)-sum(expected) = 0 by construction; listed players only above
  const Q=rows.filter(r=>r.ch>=173).sort((a,b)=>b.o-a.o), O=st(Q.map(r=>r.o)), F=st(Q.map(r=>r.ru)), W=rows.filter(r=>r.pa>=446), wd=st(W.map(r=>r.warDef)), wt=st(W.map(r=>r.war));
  const sh=W.reduce((s,r)=>s+Math.abs(r.warDef),0)/W.reduce((s,r)=>s+Math.abs(r.war),0);
  out.push(`| ${seed} | ${si+1} | ${ver==='main'?'전':'후'} | ${Q.length} | ${fmt(Q[0].o)} (${Q[0].pos}) | ${fmt(Q.slice(0,10).reduce((s,r)=>s+r.o,0)/10)} | ${fmt(Q[Q.length-1].o)} | ${fmt(O.m)} | ${O.sd.toFixed(1)} | ${(Q.filter(r=>Math.abs(r.o)<=10).length/Q.length*100).toFixed(0)}% | ${fmt(Math.max(...Q.map(r=>r.ru)))} | ${F.sd.toFixed(1)} | ${W.length} | ${wd.sd.toFixed(2)} | ${fmt(Math.max(...W.map(r=>r.warDef)))} | ${(sh*100).toFixed(0)}% |`);
  posT.push(`| ${seed} | ${si+1} | ${ver==='main'?'전':'후'} | `+['C','1B','2B','3B','SS','LF','CF','RF'].map(k=>fmt(pos[k]||0)).join(' | ')+' |'); }); }
console.log('| 시드 | 시즌 | 버전 | 대상 | OAA 1위 | 상위10 평균 | 최저 | 평균 | SD | ±10 이내 | FRV 1위 | FRV SD | WAR 대상 | WAR 수비 SD(승) | WAR 수비 최대(승) | WAR 중 수비 비중 |');
console.log('|'+' --- |'.repeat(16)); console.log(out.join('\n'));
console.log('\n| 시드 | 시즌 | 버전 | C | 1B | 2B | 3B | SS | LF | CF | RF |\n|'+' --- |'.repeat(11)); console.log(posT.join('\n'));
