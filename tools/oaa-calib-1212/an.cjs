/* node an.cjs files... : distribution table of current formulas (raw, weighted) */
const fs=require('fs');
const POS=['P','C','1B','2B','3B','SS','LF','CF','RF'];
const RPO=.8,KR=.8,HR=.2,CSR=.65,W=.8,CW=.45;
function calc(r,pos,T,fdC,mode){ const d=T.d[pos]; const i0=Math.max(0,POS.indexOf(pos)-6)*3, a=(T.a||[]).slice(i0,i0+3), c=T.c||[0,0];
  const rates={s:a[0]?a[1]/a[0]:0,k:a[1]?a[2]/a[1]:0,cs:c[0]+c[1]?c[1]/(c[0]+c[1]):0};
  const corner=(pos==='1B'||pos==='3B'); let ch=0,xo=0,hE=0,v=0;
  for(let i=0;i<12;i++){ const n=r[i]||0, e=d&&d[i]?n*d[12+i]/d[i]:0; ch+=n; xo+=e; if(i%6>=3)hE+=e; const p=d&&d[i]?d[12+i]/d[i]:0; v+=n*p*(1-p); }
  const dm=r[12]||0, ex=dm-xo; let oaa=ex;
  if(mode==='w'){ oaa=W*ex; if(corner){ const hx=(r[19]||0)-hE; oaa=CW*(ex-hx)+W*hx; } }
  const ad=r[20]||0,as=r[21]||0,ak=r[22]||0, arm=ad?KR*(ak-as*rates.k)+HR*(ad*rates.s-as):0;
  const sb=pos==='C'&&fdC?fdC.sb:0, cs=pos==='C'&&fdC?fdC.cs:0, cr=pos==='C'&&sb+cs?CSR*(cs-(sb+cs)*rates.cs):0;
  return {pos,ch,oaa,runs:RPO*oaa+arm+cr,var:v,arm,cr}; }
const st=a=>{ const n=a.length,m=a.reduce((s,x)=>s+x,0)/n; return {n,m,sd:Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/n)}; };
module.exports={calc,st,POS};
if(require.main===module)for(const f of process.argv.slice(2)){ const D=JSON.parse(fs.readFileSync(f));
  for(const S of D.seasons){ console.log(`== ${f} ${S.y}`);
    for(const mode of ['raw','w']){ const rows=[]; const posSum={};
      for(const p of S.P){ let oaa=0,runs=0,ch=0,v=0,top=null; const dz=Object.assign({},p.dz); if(p.fdC&&!dz.C)dz.C=[];
        for(const pos in dz){ if(!POS.includes(pos))continue; const x=calc(dz[pos],pos,S.lg,p.fdC,mode); oaa+=x.oaa; runs+=x.runs; ch+=x.ch; v+=x.var; posSum[pos]=(posSum[pos]||0)+x.oaa; if(!top||x.ch>top.ch)top=x; }
        rows.push({name:p.name,pos:top&&top.pos,oaa,runs,ch,v,pa:p.pa}); }
      const Q=rows.filter(r=>r.ch>=173); Q.sort((a,b)=>b.oaa-a.oaa); const o=st(Q.map(r=>r.oaa)), fr=st(Q.map(r=>r.runs)), nz=Math.sqrt(Q.reduce((s,r)=>s+r.v,0)/Q.length);
      console.log(mode.padEnd(4),`q=${Q.length} OAA lead ${Q[0].oaa.toFixed(1)}(${Q[0].pos}) top10 ${Q.slice(0,10).map(r=>r.oaa.toFixed(0)).join(',')} min ${Q[Q.length-1].oaa.toFixed(1)} sd ${o.sd.toFixed(1)} noiseSD ${nz.toFixed(1)} | FRV max ${Math.max(...Q.map(r=>r.runs)).toFixed(1)} sd ${fr.sd.toFixed(1)} | possum ${Object.entries(posSum).map(([k,v])=>k+':'+v.toFixed(1)).join(' ')}`); } } }
