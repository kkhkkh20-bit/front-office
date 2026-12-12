/* Usage: node skill.cjs <run.json>...  per position: raw OAA spread explained by def/spd ratings vs binomial noise */
/* how much of raw OAA per chance is explained by def/spd rating; residual vs binomial noise */
const fs=require('fs'); const {calc}=require('./an.cjs'); const A={};
for(const f of process.argv.slice(2)){ const D=JSON.parse(fs.readFileSync(f)); for(const S of D.seasons)for(const p of S.P)for(const pos in p.dz){ if(!['1B','2B','3B','SS','LF','CF','RF'].includes(pos))continue;
  const x=calc(p.dz[pos],pos,S.lg,null,'raw'); if(x.ch<150)continue; (A[pos]=A[pos]||[]).push({d:p.r.def,s:p.r.spd,e:x.oaa/x.ch,ch:x.ch,v:x.var,oaa:x.oaa}); } }
for(const pos in A){ const L=A[pos],n=L.length; // OLS e ~ d + s
  const X=L.map(x=>[1,x.d,x.s]), y=L.map(x=>x.e); const XtX=[[0,0,0],[0,0,0],[0,0,0]],Xty=[0,0,0]; for(let i=0;i<n;i++)for(let a=0;a<3;a++){Xty[a]+=X[i][a]*y[i];for(let b=0;b<3;b++)XtX[a][b]+=X[i][a]*X[i][b];}
  const inv=m=>{const[a,b,c]=m[0],[d,e,f]=m[1],[g,h,k]=m[2];const det=a*(e*k-f*h)-b*(d*k-f*g)+c*(d*h-e*g);return[[e*k-f*h,c*h-b*k,b*f-c*e],[f*g-d*k,a*k-c*g,c*d-a*f],[d*h-e*g,b*g-a*h,a*e-b*d]].map(r=>r.map(v=>v/det));};
  const I=inv(XtX), B=I.map(r=>r[0]*Xty[0]+r[1]*Xty[1]+r[2]*Xty[2]);
  const fit=L.map(x=>(B[0]+B[1]*x.d+B[2]*x.s)*x.ch), res=L.map((x,i)=>x.oaa-fit[i]);
  const sd=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length), m=L.reduce((s,x)=>s+x.oaa,0)/n;
  console.log(pos.padEnd(3),'n',n,'OAA sd',sd(L.map(x=>x.oaa-m)).toFixed(1),'fit(def,spd) sd',sd(fit.map(v=>v-m)).toFixed(1),'resid sd',sd(res).toFixed(1),'binomial',Math.sqrt(L.reduce((s,x)=>s+x.v,0)/n).toFixed(1),'def coef/chance per 10pt',(B[1]*10).toFixed(3),'spd',(B[2]*10).toFixed(3),'def range',Math.min(...L.map(x=>x.d)).toFixed(0)+'-'+Math.max(...L.map(x=>x.d)).toFixed(0)); }
