/* Usage: node an.cjs s11.json s22.json s33.json  (DRS 12-12: league distribution with the run values below; same formula as 46d dzCalc) */
const fs=require('fs');
const RK=JSON.parse(process.env.RK||'{}'), ARM=+(process.env.ARM||1), RPO=.8, ERV=+(process.env.ERV||.75), DPV=+(process.env.DPV||.45), K={'1B':.55,'2B':.85,'3B':.58,SS:.8,LF:.72,CF:.85,RF:.62};
const MIN=+(process.env.MIN||173), POS=['C','1B','2B','3B','SS','LF','CF','RF'];
const out={pos:{},top:[],bot:[],sum:{}}; const all=[];
for(const f of process.argv.slice(2)){ const D=JSON.parse(fs.readFileSync(f)); const seed=f.match(/\d+/)[0];
  for(const S of D.seasons)for(const p of S.P){ let tot=0, oaa=0, parts={rng:0,err:0,dpr:0,arm:0,cr:0}; const main=p.rows.slice().sort((a,b)=>b.ch+(b.sb+b.cs)*3-a.ch-(a.sb+a.cs)*3)[0];
    for(const r of p.rows){ const rk=RK[r.pos]??K[r.pos]??.8; const v={rng:RPO*rk*r.ex,err:ERV*(r.xe-r.e),dpr:DPV*r.dpr1,arm:ARM*r.arm,cr:r.cr}; const drs=v.rng+v.err+v.dpr+v.arm+v.cr;
      const A=out.sum[r.pos]||(out.sum[r.pos]={n:0,drs:0,rng:0,err:0,dpr:0,arm:0,cr:0}); A.n++; A.drs+=drs; for(const k in v)A[k]+=v[k];
      if(r.ch>=MIN||r.pos==='C'&&r.sb+r.cs>=40){ const P=out.pos[r.pos]||(out.pos[r.pos]=[]); P.push({drs,...v,oaa:r.oaa}); }
      tot+=drs; oaa+=r.oaa; for(const k in v)parts[k]+=v[k]; }
    all.push({seed,name:p.name,pos:main.pos,ch:p.rows.reduce((s,r)=>s+r.ch,0),drs:tot,oaa,...parts,war:p.war,fieldRaw:p.fieldRaw,rpw:S.rpw,pa:p.pa}); } }
const sd=a=>{ const m=a.reduce((s,x)=>s+x,0)/a.length; return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length); };
const f1=v=>(v>0?'+':'')+v.toFixed(1);
console.log('| 포지션 | 규정 수비 행 | DRS SD | 범위 SD | 실책 SD | 병살 SD | 송구 SD | 도루저지 SD | DRS 최고 | DRS 최저 | 리그 합/행 |'); console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const pos of POS){ const P=out.pos[pos]||[]; if(!P.length)continue; const S=out.sum[pos]; const m=k=>sd(P.map(x=>x[k])).toFixed(1);
  console.log(`| ${pos} | ${P.length} | ${m('drs')} | ${m('rng')} | ${m('err')} | ${m('dpr')} | ${m('arm')} | ${m('cr')} | ${f1(Math.max(...P.map(x=>x.drs)))} | ${f1(Math.min(...P.map(x=>x.drs)))} | ${(S.drs).toFixed(2)}/${S.n} |`); }
const reg=all.filter(x=>x.ch>=MIN||x.pos==='C'); reg.sort((a,b)=>b.drs-a.drs);
const row=x=>`| ${x.seed} | ${x.name} | ${x.pos} | ${x.ch} | ${f1(x.oaa)} | **${f1(x.drs)}** | ${f1(x.rng)} | ${f1(x.err)} | ${f1(x.dpr)} | ${f1(x.arm)} | ${f1(x.cr)} |`;
const hd='| 시드 | 선수 | 주 포지션 | 기회 | OAA | DRS | 범위 | 실책 | 병살 | 송구 | 도루저지 |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|';
console.log('\nTOP10\n'+hd); reg.slice(0,10).forEach(x=>console.log(row(x)));
console.log('\nBOTTOM10\n'+hd); reg.slice(-10).reverse().forEach(x=>console.log(row(x)));
const inner=reg.filter(x=>x.ch>=MIN); const w5=inner.filter(x=>Math.abs(x.drs)<=5).length; console.log(`\n규정 야수 ${inner.length}명 중 |DRS|<=5: ${w5} (${(w5/inner.length*100).toFixed(0)}%), 중앙값 |DRS| ${inner.map(x=>Math.abs(x.drs)).sort((a,b)=>a-b)[inner.length>>1].toFixed(1)}`);
/* WAR what-if: replace the raw fielding runs inside WAR by DRS (WAR itself is not changed in the game) */
const W=all.filter(x=>x.war!=null&&x.pa>=446).map(x=>({...x,dB:x.fieldRaw/x.rpw,dA:x.drs/x.rpw,warA:x.war-x.fieldRaw/x.rpw+x.drs/x.rpw})).sort((a,b)=>b.war-a.war);
console.log('\nWAR TOP20 (446 PA+)\n| 시드 | 선수 | 주 포지션 | WAR 현재 | 수비 WAR 현재(원시 수비 점수) | 수비 WAR(DRS) | WAR(DRS로 교체) | 순위 변화 |\n|---|---|---|---:|---:|---:|---:|---:|');
const rkA=W.slice().sort((a,b)=>b.warA-a.warA); W.slice(0,20).forEach((x,i)=>console.log(`| ${x.seed} | ${x.name} | ${x.pos} | ${x.war.toFixed(1)} | ${f1(x.dB)} | ${f1(x.dA)} | ${x.warA.toFixed(1)} | ${i+1}→${rkA.indexOf(x)+1} |`));
console.log(`\n446타석+ ${W.length}명: 수비 WAR SD 현재 ${sd(W.map(x=>x.dB)).toFixed(2)} → DRS ${sd(W.map(x=>x.dA)).toFixed(2)}, Σ|수비WAR|/Σ|WAR| 현재 ${(W.reduce((s,x)=>s+Math.abs(x.dB),0)/W.reduce((s,x)=>s+Math.abs(x.war),0)*100).toFixed(1)}% → ${(W.reduce((s,x)=>s+Math.abs(x.dA),0)/W.reduce((s,x)=>s+Math.abs(x.warA),0)*100).toFixed(1)}%`);
