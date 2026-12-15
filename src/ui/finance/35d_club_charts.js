/* ===== 구단 기록·차트 (owner 12-06: "실제 구단이 쓸만하게, 이쁜걸로"): front-office analytics view for our club (club:charts) and other clubs (teamProfile 'stats') =====
 Data: clubChartData (engine 89c_club_charts, viewMemo). Look modelled on stat-site team pages: KPI tiles, percentile bubbles (blue 0 → grey 50 → red 100),
 thin smoothed lines with soft fills, dumbbells against the league. Plain HTML + inline SVG: lines draw in a stretched SVG with non-scaling strokes and every
 label is HTML so text stays readable at 390px. Every mark carries a title tooltip; every advanced metric has an (i) explanation (hiI). Read-only, no RNG. */
const CCH_C1='#338ced', CCH_C2='#e76624', CCH_C3='#00a888', CCH_GOOD='var(--good)', CCH_BAD='var(--bad)';
/* percentile colour, stat-site style: 0 blue, 50 grey, 100 red */
function cchPctC(p){ const A=[47,111,220], M=[92,100,112], B=[220,60,61], t=Math.max(0,Math.min(100,p))/50, a=t<=1?A:M, b=t<=1?M:B, u=t<=1?t:t-1;
  return `rgb(${a.map((x,i)=>Math.round(x+(b[i]-x)*u)).join(',')})`; }
/* number formats like stat sites: .262 · 4.30 · 23.4% · +29 */
function cchF(v,f){ if(v==null||!Number.isFinite(v))return '-'; v=v+0; if(Math.abs(v)<1e-9)v=0; if(f==='r3'){ const s=Math.abs(v).toFixed(3); return (v<0?'-':'')+(s.startsWith('0')?s.slice(1):s); }
  if(f==='f2')return v.toFixed(2); if(f==='f1'||f==='kmh')return v.toFixed(1); if(f==='p1')return v.toFixed(1)+'%'; return Math.round(v).toLocaleString('ko-KR'); }
const cchSg=(v,dp)=>{ const x=dp?(+v).toFixed(dp):String(Math.round(v)); return (v>0?'+':'')+x; };
const cchMD=d=>{ const o=dobj(d); return `${o.m}/${o.d}`; };
const cchPctS=v=>v==null?'-':cchF(v,'r3');
const cchKey=L=>`<div class="cch-key">${L.map(([c,l,k])=>`<span><i class="${k||''}" style="--c:${c}"></i>${l}</span>`).join('')}</div>`;
const cchCard=(t,sub,body,cls,tip)=>`<section class="card cch-c${cls?' '+cls:''}"><header class="cch-hd"><h3>${t}${tip?hiI(tip):''}</h3>${sub?`<small>${sub}</small>`:''}</header>${body}</section>`;
const cchNone=t=>`<p class="fx-none cch-none">${t}</p>`;
/* monotone cubic path through [x,y] points (no overshoot) */
function cchPath(P){ const n=P.length; if(!n)return ''; if(n===1)return `M${P[0][0]} ${P[0][1]}`; const d=[], m=[];
  for(let i=0;i<n-1;i++){ const h=P[i+1][0]-P[i][0]||1e-6; d[i]=(P[i+1][1]-P[i][1])/h; }
  m[0]=d[0]; m[n-1]=d[n-2]; for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){ if(d[i]===0){ m[i]=0; m[i+1]=0; continue; } const a=m[i]/d[i], b=m[i+1]/d[i], s=a*a+b*b; if(s>9){ const t=3/Math.sqrt(s); m[i]=t*a*d[i]; m[i+1]=t*b*d[i]; } }
  const f=v=>v.toFixed(2); let s=`M${f(P[0][0])} ${f(P[0][1])}`;
  for(let i=0;i<n-1;i++){ const h=(P[i+1][0]-P[i][0])/3; s+=`C${f(P[i][0]+h)} ${f(P[i][1]+m[i]*h)} ${f(P[i+1][0]-h)} ${f(P[i+1][1]-m[i+1]*h)} ${f(P[i+1][0])} ${f(P[i+1][1])}`; }
  return s; }
/* nice axis ticks inside [lo,hi] (steps 1·2·2.5·5 × 10^k) */
function cchNice(lo,hi,k){ const raw=(hi-lo)/(k||4); if(!(raw>0))return [lo]; const e=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/e, st=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e, out=[]; for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+1e-9;v+=st)out.push(Math.round(v/st)*st); return out; }
/* x labels: about k evenly spaced [index, label] */
const cchXl=(n,lab,k)=>{ k=k||5; const out=[]; if(!n)return out; const st=Math.max(1,Math.round((n-1)/(k-1))); for(let i=0;i<n;i+=st)out.push([i,lab(i)]); if(out[out.length-1][0]!==n-1){ if(n-1-out[out.length-1][0]<st/2)out.pop(); out.push([n-1,lab(n-1)]); } return out; };
/* line chart. o: {n, S:[{v:[..|null],c,name,w,area,smooth}], lo,hi,inv,ticks,fmt,refs:[{v,l}],base(area baseline),xl,notes:[{i,v,t,c,dn}],tip(i),aria,h} */
function cchPlot(o){ const n=o.n; if(n<2)return cchNone('점이 두 개 이상 쌓이면 그려집니다.'); const fmt=o.fmt||(v=>String(v));
  const V=o.S.flatMap(s=>s.v).filter(Number.isFinite).concat((o.refs||[]).map(r=>r.v)); let lo=o.lo!=null?o.lo:Math.min(...V), hi=o.hi!=null?o.hi:Math.max(...V);
  if(hi===lo){ hi+=1; lo-=1; } if(o.lo==null||o.hi==null){ const pd=(hi-lo)*.1; if(o.hi==null)hi+=pd; if(o.lo==null)lo-=pd; }
  const X=i=>i/(n-1)*100, Y=v=>(o.inv?(v-lo)/(hi-lo):(hi-v)/(hi-lo))*100, w=100/n;
  const ticks=o.ticks||cchNice(Math.min(lo,hi),Math.max(lo,hi),o.tk||4).filter(v=>!(o.refs||[]).some(r=>Math.abs(Y(r.v)-Y(v))<8));
  const segs=s=>{ const out=[]; let cur=[]; s.v.forEach((v,i)=>{ if(Number.isFinite(v))cur.push([X(i),Y(v)]); else if(cur.length){ out.push(cur); cur=[]; } }); if(cur.length)out.push(cur); return out; };
  const base=o.base!=null?Y(o.base):100;
  const svg=o.S.map(s=>segs(s).map(P=>{ const d=s.smooth===false?'M'+P.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join('L'):cchPath(P);
    return `${s.area?`<path d="${d}L${P[P.length-1][0].toFixed(2)} ${base.toFixed(2)}L${P[0][0].toFixed(2)} ${base.toFixed(2)}Z" fill="${s.c}" fill-opacity=".13" stroke="none"/>`:''}<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w||2}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"${s.dash?' stroke-dasharray="4 3"':''}/>`; }).join('')).join('');
  const lastOf=s=>{ for(let i=s.v.length-1;i>=0;i--)if(Number.isFinite(s.v[i]))return i; return -1; };
  return `<div class="cch-ln" role="img" aria-label="${esc(o.aria||'')}" style="${o.h?`--h:${o.h}px`:''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ticks.map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" class="cch-g"/>`).join('')}${(o.refs||[]).map(r=>`<line x1="0" x2="100" y1="${Y(r.v).toFixed(2)}" y2="${Y(r.v).toFixed(2)}" class="cch-ref"/>`).join('')}${svg}</svg>`
    +ticks.map(v=>`<span class="cch-y" style="top:${Y(v).toFixed(1)}%">${fmt(v)}</span>`).join('')
    +(o.refs||[]).filter(r=>r.l).map(r=>`<span class="cch-rl" style="top:${Y(r.v).toFixed(1)}%">${esc(r.l)}</span>`).join('')
    +(()=>{ /* end labels: keep them >=11% apart (about 14px at the smallest plot height) so close values never overlap */
      const E=o.S.filter(s=>!s.nolast).map(s=>{ const i=lastOf(s); return i<0?null:{s,i,y:Y(s.v[i]),t:Y(s.v[i])}; }).filter(Boolean).sort((a,b)=>a.y-b.y), gap=11;
      for(let pass=0;pass<4;pass++) for(let k=1;k<E.length;k++){ if(E[k].t-E[k-1].t<gap){ const m=(E[k].t+E[k-1].t)/2; E[k-1].t=m-gap/2; E[k].t=m+gap/2; } }
      if(E.length){ const lo=E[0].t, hi=E[E.length-1].t; if(lo<0)E.forEach(e=>e.t-=lo); else if(hi>100)E.forEach(e=>e.t-=hi-100); }
      return E.map(({s,i,y,t})=>`<i class="cch-dot" style="left:${X(i).toFixed(1)}%;top:${y.toFixed(1)}%;--c:${s.c}"></i><span class="cch-v" style="left:${X(i).toFixed(1)}%;top:${t.toFixed(1)}%;--c:${s.c}">${fmt(s.v[i])}</span>`).join(''); })()
    +(o.notes||[]).map(a=>`<i class="cch-an" style="left:${X(a.i).toFixed(1)}%;top:${Y(a.v).toFixed(1)}%;--c:${a.c||'var(--ink)'}"></i><span class="cch-at${a.dn?' dn':''}${X(a.i)>80?' rt':X(a.i)<20?' lf':''}" style="left:${X(a.i).toFixed(1)}%;top:${Y(a.v).toFixed(1)}%">${esc(a.t)}</span>`).join('')
    +Array.from({length:n},(_,i)=>{ const l0=Math.max(0,X(i)-w/2), w0=Math.min(100,X(i)+w/2)-l0, cx=((X(i)-l0)/w0*100).toFixed(1); return `<b class="cch-hit" style="left:${l0.toFixed(2)}%;width:${w0.toFixed(2)}%;--cx:${cx}%" title="${esc(o.tip?o.tip(i):'')}">${o.S.map(s=>Number.isFinite(s.v[i])?`<i style="top:${Y(s.v[i]).toFixed(1)}%;--c:${s.c}"></i>`:'').join('')}</b>`; }).join('')
    +(o.xl||[]).map(([i,l],j,a)=>`<span class="cch-x${j===a.length-1&&a.length>1?' end':j===0?' st':''}" style="left:${X(i).toFixed(1)}%">${esc(l)}</span>`).join('')+`</div>`; }
/* grouped columns. G: [{l, v:[..], t:[titles], c?:[..]}] */
function cchCols(G0,cols,o){ o=o||{}; if(!G0.length)return cchNone('기록이 없습니다.'); const V=G0.flatMap(g=>g.v).filter(Number.isFinite); let hi=Math.max(0,...V), lo=Math.min(0,...V); if(hi===lo)hi=1; hi*=1.12;
  const Y=v=>(hi-v)/(hi-lo)*100, fmt=o.fmt||(v=>cchF(v,'i'));
  return `<div class="cch-cols" role="img" aria-label="${esc(o.aria||'')}"><div class="cch-cz" style="top:${Y(0).toFixed(1)}%"></div>${G0.map(g=>`<div class="cch-cg">${g.v.map((v,j)=>{ const a=Y(Math.max(v,0)), b=Y(Math.min(v,0)), k=g.v.length, wd=(k>1?80:52)/k; return `<i title="${esc(g.t[j])}" style="--c:${(g.c&&g.c[j])||cols[j]};top:${a.toFixed(1)}%;height:${Math.max(.8,b-a).toFixed(1)}%;left:${((100-wd*k)/2+j*wd+.8).toFixed(1)}%;width:${(wd-1.6).toFixed(1)}%" class="${v<0?'neg':''}"></i>`; }).join('')}${o.val?`<em style="top:${Y(Math.max(0,...g.v)).toFixed(1)}%">${fmt(g.v[0])}</em>`:''}<span>${g.lh||esc(g.l)}</span></div>`).join('')}</div>`; }
/* stat-site percentile row: label (i) · track with bubble at the percentile · value */
function cchBubble(x){ const c=cchPctC(x.pct), t=`${x.l} ${cchF(x.v,x.f)} · 리그 ${x.rank}위/${x.n}구단 · 백분위 ${x.pct} · 리그 평균 ${cchF(x.lg,x.f)}${x.dir<0?' (낮을수록 좋음)':''}`;
  return `<div class="cch-pr" title="${esc(t)}"><span class="cch-pl">${esc(x.l)}${x.tip?hiI(x.tip):''}</span><span class="cch-pt"><i class="cch-pf" style="width:${x.pct}%;--c:${c}"></i><em style="left:50%"></em><b class="cch-pb" style="left:${x.pct}%;--c:${c}">${x.pct}</b></span><span class="cch-pv">${cchF(x.v,x.f)}</span></div>`; }
/* metric tile: value, league average, rank */
function cchTile(x,big){ if(!x)return ''; const good=x.rank<=Math.ceil(x.n/4), bad=x.rank>x.n-Math.ceil(x.n/4);
  return `<div class="cch-t${big?' big':''}" title="${esc(`${x.l} ${cchF(x.v,x.f)} · 리그 평균 ${cchF(x.lg,x.f)} · ${x.rank}위/${x.n}`)}"><span>${esc(x.l)}${x.tip?hiI(x.tip):''}</span><b>${cchF(x.v,x.f)}</b><small><i class="${good?'up':bad?'dn':''}">${x.rank}위</i> · 평균 ${cchF(x.lg,x.f)}</small></div>`; }
/* dumbbell rows: team dot vs league dot on one shared scale. R: [{l, v, lg, f, t, dir}] */
function cchDumb(R,o){ o=o||{}; if(!R.length)return cchNone('기록이 없습니다.'); const xs=R.flatMap(r=>[r.v,r.lg]); let lo=o.lo!=null?o.lo:Math.min(...xs), hi=o.hi!=null?o.hi:Math.max(...xs); const pd=(hi-lo)*.12||.01; lo-=pd; hi+=pd; const P=v=>(v-lo)/(hi-lo)*100;
  return `<div class="cch-db">${R.map(r=>{ const a=P(Math.min(r.v,r.lg)), b=P(Math.max(r.v,r.lg)), better=(r.dir||1)>0?r.v>=r.lg:r.v<=r.lg; return `<div class="cch-dr" title="${esc(r.t||'')}"><span class="cch-dl">${r.lh||esc(r.l)}</span><span class="cch-dt"><i class="cch-dk" style="left:${a.toFixed(1)}%;width:${(b-a).toFixed(1)}%"></i><i class="cch-dg" style="left:${P(r.lg).toFixed(1)}%"></i><i class="cch-dm" style="left:${P(r.v).toFixed(1)}%;--c:${better?CCH_C1:CCH_C2}"></i></span><b>${cchF(r.v,r.f)}</b></div>`; }).join('')}</div>`; }
/* diverging bars around zero. R: [{l, v, t, sub}] */
function cchDiv(R,o){ o=o||{}; if(!R.length)return cchNone('기록이 없습니다.'); const m=Math.max(.1,...R.map(r=>Math.abs(r.v))), fmt=o.fmt||(v=>cchSg(v,1));
  return `<div class="cch-dv">${R.map(r=>{ const w=Math.abs(r.v)/m*50; return `<div class="cch-dvr" title="${esc(r.t||'')}"><span class="cch-dl">${r.lh||esc(r.l)}${r.sub?`<small>${esc(r.sub)}</small>`:''}</span><span class="cch-dvt"><em></em><i style="${r.v>=0?`left:50%`:`left:${(50-w).toFixed(1)}%`};width:${Math.max(.6,w).toFixed(1)}%;--c:${r.v>=0?CCH_C1:CCH_C2}"></i></span><b class="${r.v>0?'up':r.v<0?'dn':''}">${fmt(r.v)}</b></div>`; }).join('')}</div>`; }
/* W-L rows with optional run differential. R: [{l,lh,w,l2,t,rs,ra,tt}] */
function cchWLRows(R,rd){ if(!R.length)return cchNone('기록이 없습니다.'); const m=rd?Math.max(1,...R.map(r=>Math.abs(r.rs-r.ra))):1;
  return `<div class="cch-wlt${rd?' rd':''}">${R.map(r=>{ const g=r.w+r.l2+r.t||1, d=r.rs-r.ra, w=Math.abs(d)/m*50; return `<div class="cch-wlr" title="${esc(`${r.tt||r.l} ${r.w}승 ${r.l2}패${r.t?` ${r.t}무`:''} · 승률 ${r.w+r.l2?cchPctS(r.w/(r.w+r.l2)):'-'} · 득점 ${r.rs} 실점 ${r.ra} (${cchSg(d)})`)}"><span class="cch-dl">${r.lh||esc(r.l)}</span><span class="cch-wl"><i class="w" style="width:${(r.w/g*100).toFixed(1)}%"></i>${r.t?`<i class="t" style="width:${(r.t/g*100).toFixed(1)}%"></i>`:''}<i class="l" style="width:${(r.l2/g*100).toFixed(1)}%"></i><em></em></span><b>${r.w}-${r.l2}${r.t?'-'+r.t:''}</b>${rd?`<span class="cch-dvt sm"><em></em><i style="${d>=0?'left:50%':`left:${(50-w).toFixed(1)}%`};width:${Math.max(.6,w).toFixed(1)}%;--c:${d>=0?CCH_C1:CCH_C2}"></i></span><b class="${d>0?'up':d<0?'dn':''}">${cchSg(d)}</b>`:''}</div>`; }).join('')}</div>`; }
/* scatter. P: [{x,y,c,r,t,l,hl}], o: {fx,fy,xr:[{v,l}],yr:[{v,l}],zones:[{a,b,l}],trend,xt,yt,aria} */
function cchScatter(P,o){ if(P.length<2)return cchNone(o.empty||'점이 두 개 이상 쌓이면 그려집니다.'); const xs=P.map(p=>p.x), ys=P.map(p=>p.y).concat((o.yr||[]).map(r=>r.v));
  let x0=o.x0!=null?o.x0:Math.min(...xs), x1=o.x1!=null?o.x1:Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys); if(x1===x0){x1+=1;x0-=1;} if(y1===y0){y1+=1;y0-=1;}
  if(o.x0==null){ const px=(x1-x0)*.06; x0-=px; x1+=px; } const py=(y1-y0)*.1; y0-=py; y1+=py; const X=v=>(v-x0)/(x1-x0)*100, Y=v=>(y1-v)/(y1-y0)*100;
  let tr=''; if(o.trend&&P.length>=3){ const n=P.length, mx=avg(xs), my=avg(P.map(p=>p.y)), sxx=sum(xs.map(x=>(x-mx)*(x-mx))); if(sxx>0){ const b=sum(P.map(p=>(p.x-mx)*(p.y-my)))/sxx, a=my-b*mx; tr=`<line x1="0" x2="100" y1="${Y(a+b*x0).toFixed(2)}" y2="${Y(a+b*x1).toFixed(2)}" class="cch-tr"/>`; } }
  const yt=cchNice(y0,y1,4);
  return `<div class="cch-ln cch-sc" role="img" aria-label="${esc(o.aria||'')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${(o.zones||[]).map((z,i)=>`<rect x="${X(z.a).toFixed(2)}" width="${(X(z.b)-X(z.a)).toFixed(2)}" y="0" height="100" class="cch-zn${i%2?' alt':''}"/>`).join('')}${yt.map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" class="cch-g"/>`).join('')}${(o.yr||[]).map(r=>`<line x1="0" x2="100" y1="${Y(r.v).toFixed(2)}" y2="${Y(r.v).toFixed(2)}" class="cch-ref"/>`).join('')}${(o.xr||[]).map(r=>`<line y1="0" y2="100" x1="${X(r.v).toFixed(2)}" x2="${X(r.v).toFixed(2)}" class="cch-ref"/>`).join('')}${tr}</svg>`
    +(o.zones||[]).map(z=>`<span class="cch-zl" style="left:${((X(z.a)+X(z.b))/2).toFixed(1)}%">${esc(z.l)}</span>`).join('')
    +yt.map(v=>`<span class="cch-y" style="top:${Y(v).toFixed(1)}%">${o.fy(v)}</span>`).join('')
    +P.slice().sort((a,b)=>(a.hl?1:0)-(b.hl?1:0)).map(p=>`<i class="cch-sp${p.hl?' hl':''}" style="left:${X(p.x).toFixed(1)}%;top:${Y(p.y).toFixed(1)}%;--c:${p.c||CCH_C1};--r:${p.r||9}px" title="${esc(p.t)}"></i>${p.l?`<span class="cch-sl" style="left:${X(p.x).toFixed(1)}%;top:${Y(p.y).toFixed(1)}%">${esc(p.l)}</span>`:''}`).join('')
    +`<span class="cch-x st" style="left:0">${o.fx(x0+(o.x0!=null?0:(x1-x0)*.06))}</span><span class="cch-x end" style="left:100%">${o.fx(x1-(o.x0!=null?0:(x1-x0)*.06))}</span>${o.xt?`<span class="cch-xt">${esc(o.xt)}</span>`:''}</div>`; }
/* 100% stacked bar. S: [{v,c,l}] */
function cchStack(lab,S,tip){ const t=sum(S.map(s=>s.v))||1; return `<div class="cch-st" title="${esc(tip||'')}"><span class="cch-dl">${esc(lab)}</span><span class="cch-sb">${S.map(s=>{ const p=s.v/t*100; return `<i style="width:${p.toFixed(2)}%;--c:${s.c}" title="${esc(`${lab} ${s.l} ${p.toFixed(1)}%`)}">${p>=12?p.toFixed(0)+'%':''}</i>`; }).join('')}</span></div>`; }
const cchRankNow=(D,tid)=>{ const R=D.flow&&D.flow.rank; return R&&R.length?R[R.length-1].rk:null; };
/* KPI tiles on top of every view */
function cchKpi(D,tid){ const F=D.flow; if(!F)return `<div class="cch-kpi">${`<div class="cch-k"><span>${D.sy||G.year}시즌</span><b>개막 전</b><small>정규시즌 경기를 치르면 채워집니다</small></div>`}</div>`;
  const K=F.kpi, rk=cchRankNow(D,tid), W=D.war, st=K.streak, l10=K.l10;
  const tiles=[
    ['성적',`${K.w}-${K.l}${K.t?'-'+K.t:''}`,`승률 ${cchPctS(K.pct)}${rk?` · ${rk}위`:''}`,''],
    ['득실차',`<span class="${K.rd>0?'up':K.rd<0?'dn':''}">${cchSg(K.rd)}</span>`,`득점 ${K.rs} · 실점 ${K.ra}`,''],
    ['피타고리안 승패',`${Math.round(K.pyW)}-${Math.round(K.pyL)}`,`운 <span class="${K.luck>0?'up':K.luck<0?'dn':''}">${cchSg(K.luck,1)}승</span>`,'득점과 실점으로 본 기대 승률 = 득점^1.83/(득점^1.83+실점^1.83). 실제 승수에서 기대 승수를 뺀 값이 "운"입니다. +면 접전을 많이 잡아 실력보다 더 이겼다는 뜻으로, 시즌이 길어질수록 0 쪽으로 돌아오는 경향이 있습니다.'],
    ['흐름',st.s>0?`${st.n}연승`:st.s<0?`${st.n}연패`:`${st.n}무`,`최근 ${l10.g}경기 ${l10.w}-${l10.l}${l10.t?'-'+l10.t:''}`,''],
    ...(W?[['팀 WAR',cchF(W.tot,'f1'),`리그 평균 ${cchF(W.lgTot,'f1')}`,'대체 선수 대비 승리 기여(WAR)를 이 구단에서 뛴 1군 선수만 더한 값.']]:[])];
  return `<div class="cch-kpi">${tiles.map(([l,b,s,t])=>`<div class="cch-k"><span>${l}${t?hiI(t):''}</span><b>${b}</b><small>${s}</small></div>`).join('')}</div>`; }
function cchFlowTab(D,tid){ const F=D.flow; if(!F)return cchNone(`${D.sy||G.year}시즌 정규시즌 경기를 치르면 시즌 흐름이 그려집니다.`);
  const g=F.games, n=g.length, xl=cchXl(n,i=>cchMD(g[i].d)), ev=F.ev, notes=[];
  if(ev.win)notes.push({i:ev.win.b,v:g[ev.win.b].pct,t:`${ev.win.n}연승`,c:CCH_C1});
  if(ev.lose)notes.push({i:ev.lose.b,v:g[ev.lose.b].pct,t:`${ev.lose.n}연패`,c:CCH_C2,dn:true});
  const pct=cchPlot({n,S:[{v:g.map(x=>x.pct),c:CCH_C1,name:'시즌 승률',area:true,w:2.2},{v:g.map(x=>x.roll),c:CCH_C2,name:'최근 10경기',w:1.4,nolast:true}],refs:[{v:.5,l:'.500'}],base:.5,lo:Math.max(0,Math.min(.3,...g.map(x=>x.pct??.5),...g.map(x=>x.roll??.5))),hi:Math.min(1,Math.max(.7,...g.map(x=>x.pct??.5),...g.map(x=>x.roll??.5))),fmt:cchPctS,xl,notes,
    tip:i=>`${g[i].i}경기째 ${cchMD(g[i].d)} · ${g[i].r>0?'승':g[i].r<0?'패':'무'} ${g[i].rs}-${g[i].ra} ${tnick(g[i].op)}전 · 시즌 ${g[i].w}-${g[i].l} (${cchPctS(g[i].pct)})${g[i].roll!=null?` · 최근 10경기 ${cchPctS(g[i].roll)}`:''}`,aria:'시즌 승률과 최근 10경기 승률 추이'});
  const py=cchPlot({n,S:[{v:g.map(x=>x.w),c:CCH_C1,name:'실제 승수',w:2.2},{v:g.map(x=>x.xw),c:CCH_C2,name:'기대 승수',w:1.6,dash:true}],fmt:v=>cchF(v,Math.abs(v-Math.round(v))>.05?'f1':'i'),xl,lo:0,tk:3,
    tip:i=>`${g[i].i}경기째 ${cchMD(g[i].d)} · 실제 ${g[i].w}승 · 피타고리안 기대 ${g[i].xw.toFixed(1)}승 (${cchSg(g[i].w-g[i].xw,1)})`,aria:'실제 승수와 피타고리안 기대 승수'});
  const R=F.rank, rnotes=[]; if(ev.peak)rnotes.push({i:R.findIndex(x=>x===ev.peak||x.d===ev.peak.d),v:ev.peak.rk,t:`최고 ${ev.peak.rk}위`,c:CCH_C1,dn:true});
  const rk=R.length>=2?cchPlot({n:R.length,S:[{v:R.map(x=>x.rk),c:CCH_C1,w:2,smooth:false}],lo:1,hi:F.n,inv:true,ticks:[1,Math.round((1+F.n)/2),F.n],fmt:v=>Math.round(v)+'위',xl:cchXl(R.length,i=>cchMD(R[i].d)),notes:rnotes,tip:i=>`${cchMD(R[i].d)} · ${R[i].rk}위`,aria:'날짜별 순위'}):cchNone('날짜별 순위가 두 번 이상 쌓이면 그려집니다.');
  const mo=cchCols(F.months.map(m=>({l:m.m+'월',lh:`${m.m}월<small class="${m.rs>m.ra?'up':m.rs<m.ra?'dn':''}">${cchSg(m.rs-m.ra)}</small>`,v:[m.rs/m.g,m.ra/m.g],t:[`${m.m}월 경기당 득점 ${(m.rs/m.g).toFixed(2)} (${m.g}경기 ${m.rs}점)`,`${m.m}월 경기당 실점 ${(m.ra/m.g).toFixed(2)} (${m.g}경기 ${m.ra}점)`]})),[CCH_C1,CCH_C2],{aria:'월별 경기당 득점과 실점'});
  return `<div class="cch-grid">${cchCard('승률 추이',`${F.y}시즌 · ${n}경기`,cchKey([[CCH_C1,'시즌 승률'],[CCH_C2,'최근 10경기']])+pct,'',`파란 선은 개막부터 누적 승률, 주황 선은 직전 10경기 승률(10경기째부터)입니다. 점선은 5할. 가장 긴 연승·연패가 끝난 경기에 표시가 붙습니다.`)}${cchCard('실제 승수 vs 기대 승수',`운 ${cchSg(F.kpi.luck,1)}승`,cchKey([[CCH_C1,'실제'],[CCH_C2,'피타고리안 기대','dash']])+py,'','기대 승수 = 그때까지의 누적 득점·실점으로 본 피타고리안 승률 × 승패 경기 수. 실제 선이 위에 있으면 득실보다 더 이긴 것입니다.')}${cchCard('순위 변화',ev.peak?`최고 ${ev.peak.rk}위 · 최저 ${ev.low.rk}위`:'',rk)}${cchCard('월별 경기당 득점·실점','',cchKey([[CCH_C1,'득점'],[CCH_C2,'실점']])+mo,'','막대는 경기당 평균, 월 아래 숫자는 그달 득실차입니다.')}</div>`; }
function cchPctTab(D,tid){ const M=D.m; if(!M)return cchNone('비교할 시즌 기록이 아직 없습니다.'); const lab=D.lg.y===D.sy?`${D.lg.y}시즌 현재`:`${D.lg.y}시즌 최종`;
  const cards=CCH_GROUPS.map(([k,t,keys])=>{ const L=keys.map(x=>M[x]).filter(Boolean); return L.length?cchCard(t,`${lab} · ${D.lg.n}개 구단`,`<div class="cch-pl0"><span>낮음</span><span>평균</span><span>높음</span></div>`+L.map(cchBubble).join('')):''; }).join('');
  return `<div class="cch-grid cch-g3">${cards}</div><p class="small muted cch-note">숫자는 리그 구단 가운데 백분위(100 = 1위, 0 = 최하위)입니다. 빨강일수록 좋고 파랑일수록 나쁩니다. 평균자책점처럼 낮을수록 좋은 지표는 뒤집어 계산했습니다.${D.lg.live?'':' 끝난 시즌 보관 기록에는 타구·수비 세부 자료가 없어 그 항목은 빠집니다.'}</p>`; }
function cchBatTab(D,tid){ const M=D.m; if(!M)return cchNone('비교할 시즌 기록이 아직 없습니다.');
  const tiles=`<div class="cch-tiles">${['wrc','woba','opsp','iso','babip','kp','bbp','obp','slg'].map((k,i)=>cchTile(M[k],i<2)).join('')}</div>`;
  const S=D.spl, L={L:'좌투수 상대',R:'우투수 상대',H:'홈',A:'원정'};
  const spl=S?cchDumb(S.rows.map(r=>({l:L[r.k],v:r.me.ops,lg:r.lg.ops,f:'r3',t:`${L[r.k]} · ${r.me.pa}타석 · 타율 ${cchPctS(r.me.avg)} 출루 ${cchPctS(r.me.obp)} 장타 ${cchPctS(r.me.slg)} · OPS ${cchPctS(r.me.ops)} (리그 ${cchPctS(r.lg.ops)}) · K% ${r.me.kp.toFixed(1)} BB% ${r.me.bbp.toFixed(1)} · 홈런 ${r.me.hr}`})))
    +`<div class="cch-mini">${S.rows.map(r=>`<span><b>${L[r.k]}</b> ${r.me.pa}타석 · K% ${r.me.kp.toFixed(1)} · BB% ${r.me.bbp.toFixed(1)}</span>`).join('')}</div>`:cchNone('이번 시즌 좌우·홈원정 기록이 아직 없습니다.');
  const X=D.lg.mix, BB=['땅볼','라인드라이브','뜬공','내야 뜬공'], BC=[CCH_C1,CCH_C3,CCH_C2,'#9887ef'];
  const q=M.ev?`<div class="cch-tiles c3">${['ev','hh','brl'].map(k=>cchTile(M[k])).join('')}</div>`+(X?cchStack('우리',X.me.map((v,i)=>({v,c:BC[i],l:BB[i]})),'타구 유형 비율')+cchStack('리그',X.lg.map((v,i)=>({v,c:BC[i],l:BB[i]})),'리그 전체 타구 유형 비율')+cchKey(BB.map((l,i)=>[BC[i],l])):''):cchNone('끝난 시즌 보관 기록에는 타구 자료가 없습니다.');
  return `<div class="cch-grid">${cchCard('득점 생산',`${D.lg.y}시즌 · 리그 평균 대비`,tiles,'cch-wide')}${cchCard('좌우·홈원정 OPS',S?`${S.n}명 기준`:'',cchKey([[CCH_C1,'우리(평균 이상)'],[CCH_C2,'우리(평균 미만)'],['var(--muted)','리그','ring']])+spl,'','상대 투수 손과 홈·원정으로 나눈 OPS(출루율+장타율). 올해 이 구단에서만 뛴 타자의 기록만 더해 다른 구단에서 친 몫이 섞이지 않게 했습니다. 회색 원은 리그 전체 같은 상황 OPS입니다.')}${cchCard('타구 질','',q,'','평균 타구 속도·강한 타구%·배럴%와 타구 유형(땅볼·라인드라이브·뜬공·내야 뜬공) 비율입니다.')}</div>`; }
function cchPitTab(D,tid){ const M=D.m; if(!M)return cchNone('비교할 시즌 기록이 아직 없습니다.');
  const tiles=`<div class="cch-tiles">${['era','fip','xfip','eram','fipm','kbb','hr9','lob','whip'].map((k,i)=>cchTile(M[k],i<2)).join('')}</div>`;
  const R=D.roles; let roles=cchNone('선발·불펜 구분은 이번 시즌 경기 기록에서만 나옵니다.');
  if(R){ const row=(l,f,k,dir)=>{ const a=R.sp[k], b=R.rp[k]; return `<div class="cch-rr"><span>${l}</span><b class="${a!=null&&b!=null&&(dir>0?a>b:a<b)?'up':''}">${cchF(a,f)}</b><b class="${a!=null&&b!=null&&(dir>0?b>a:b<a)?'up':''}">${cchF(b,f)}</b></div>`; };
    const parts=[{v:R.sp.outs,c:CCH_C1,l:'선발'},{v:R.rp.outs,c:CCH_C2,l:'불펜'}];
    if(R.unknown?.g)parts.push({v:R.unknown.outs,c:CCH_C3,l:'미분류'});
    roles=cchStack('이닝 비중',parts,parts.map(x=>x.l+' '+ipStr(x.v)+'이닝').join(' · '))
      +(R.unknown?.g?`<p class="small muted keep">미분류 ${ipStr(R.unknown.outs)}이닝 · ${R.unknown.g}회 등판은 보직별 기록이 없어 아래 비교에서 제외했습니다.</p>`:'')
      +`<div class="cch-rt"><div class="cch-rr h"><span></span><b style="color:${CCH_C1}">선발</b><b style="color:${CCH_C2}">불펜</b></div>${row('평균자책점','f2','era',-1)}${row('FIP','f2','fip',-1)}${row('K−BB%','p1','kbb',1)}${row('WHIP','f2','whip',-1)}<div class="cch-rr"><span>이닝</span><b>${ipStr(R.sp.outs)}</b><b>${ipStr(R.rp.outs)}</b></div><div class="cch-rr"><span>승-패</span><b>${R.sp.w}-${R.sp.l}</b><b>${R.rp.w}-${R.rp.l}</b></div><div class="cch-rr"><span>세이브 · 홀드</span><b>-</b><b>${R.rp.sv} · ${R.rp.hld}</b></div></div>`; }
  const fd=D.field, field=`<div class="cch-tiles c3">${['der','fpct','e'].map(k=>cchTile(M[k])).join('')}</div>`+(fd&&fd.length?cchDumb(fd.map(x=>({l:x.l,v:x.v,lg:x.lg,f:'r3',t:`${x.l} 수비율 ${cchPctS(x.v)} (리그 ${cchPctS(x.lg)}) · 실책 ${x.e} · 수비 기회 ${x.ch}`}))):'');
  const X=D.lg.mix, BB=['땅볼','라인드라이브','뜬공','내야 뜬공'], BC=[CCH_C1,CCH_C3,CCH_C2,'#9887ef'];
  const q=M.eva?`<div class="cch-tiles c3">${['eva','hha','gbp'].map(k=>cchTile(M[k])).join('')}</div>`+(X?cchStack('우리',X.meP.map((v,i)=>({v,c:BC[i],l:BB[i]})),'맞은 타구 유형 비율')+cchStack('리그',X.lgP.map((v,i)=>({v,c:BC[i],l:BB[i]})),'리그 전체')+cchKey(BB.map((l,i)=>[BC[i],l])):''):'';
  return `<div class="cch-grid">${cchCard('투수력',`${D.lg.y}시즌 · 리그 평균 대비`,tiles,'cch-wide',`FIP 상수 ${D.lg.C.toFixed(2)}${D.lg.hrFB!=null?` · 리그 뜬공당 홈런 ${(D.lg.hrFB*100).toFixed(1)}%`:''}. 블론세이브는 경기 기록에 따로 남지 않아 넣지 않았습니다.`)}${cchCard('선발 vs 불펜',R?`${D.sy}시즌`:'',roles,'','이번 시즌 투수 경기 기록을 선발 등판과 구원 등판으로 나눠 더했습니다. 경기 기록에 사구가 없어 여기 FIP는 사구를 빼고 계산합니다. 초록은 두 쪽 가운데 나은 값.')}${cchCard('수비',fd?'포지션별 수비율 · 회색 = 리그':'',field,'','DER(수비 효율)은 인플레이 타구를 아웃으로 만든 비율, 수비율은 (자살+보살)/(자살+보살+실책)입니다.')}${q?cchCard('맞은 타구','',q):''}</div>`; }
function cchRosterTab(D,tid){ const W=D.war; if(!W||!W.all.length)return cchNone('선수 기록이 아직 없습니다.');
  const pos=cchDiv(W.pos.map(p=>({l:p.pos,v:Math.round((p.war-p.lg)*10)/10,sub:`${p.war.toFixed(1)}`,t:`${p.pos} WAR ${p.war.toFixed(1)} · 리그 구단 평균 ${p.lg.toFixed(1)} (${cchSg(p.war-p.lg,1)})`})));
  const ages=W.all.filter(x=>x.age!=null), amin=Math.min(20,...ages.map(x=>x.age)), amax=Math.max(38,...ages.map(x=>x.age));
  const sc=cchScatter(ages.map(x=>({x:x.age,y:x.war,c:x.isP?CCH_C2:CCH_C1,r:Math.round(6+Math.min(8,(x.isP?x.outs/3/20:x.pa/60))),l:x.war>=Math.max(1,W.all[Math.min(4,W.all.length-1)].war)?x.name:'',t:`${x.name} · ${x.age}세 · ${x.pos} · WAR ${x.war.toFixed(2)} · ${x.isP?ipStr(x.outs)+'이닝':x.pa+'타석'}${x.sal?` · 연봉 ${money(x.sal)}`:''}`})),
    {fx:v=>Math.round(v)+'세',fy:v=>v.toFixed(1),yr:[{v:0}],zones:[{a:amin-1,b:25.5,l:'유망'},{a:25.5,b:30.5,l:'전성기'},{a:30.5,b:amax+1,l:'베테랑'}],x0:amin-1,x1:amax+1,aria:'선수 나이와 WAR'});
  const top=W.all.slice(0,12), m=Math.max(.5,...top.map(x=>Math.abs(x.war)));
  const bars=`<div class="cch-hb">${top.map(x=>`<div class="cch-hr" title="${esc(`${x.name} · ${x.pos} · WAR ${x.war.toFixed(2)} · ${x.isP?ipStr(x.outs)+'이닝':x.pa+'타석'}`)}"><span class="cch-dl"><button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button><small>${esc(x.pos)}</small></span><span class="cch-ht"><i style="width:${(Math.max(0,x.war)/m*100).toFixed(1)}%;--c:${x.isP?CCH_C2:CCH_C1}"></i></span><b>${x.war.toFixed(1)}</b></div>`).join('')}</div>`;
  const ppw=`<div class="cch-tiles c3"><div class="cch-t"><span>WAR당 연봉${hiI('1군에 나선 선수(국내·외국인)의 그 시즌 연봉 합계 ÷ 팀 WAR. 같은 승리를 얼마나 싸게 샀는지 보여 줍니다. 팀 WAR이 0.5 이하면 계산하지 않습니다.')}</span><b>${W.ppw!=null?money(Math.round(W.ppw)):'-'}</b><small>${W.ppwRank?`<i class="${W.ppwRank<=3?'up':W.ppwRank>W.ppwN-3?'dn':''}">${W.ppwRank}위</i> · `:''}평균 ${W.lgPpw!=null?money(Math.round(W.lgPpw)):'-'}</small></div><div class="cch-t"><span>1군 연봉 합계</span><b>${money(W.pay)}</b><small>${W.all.length}명 출전</small></div><div class="cch-t"><span>팀 WAR</span><b>${W.tot.toFixed(1)}</b><small>평균 ${W.lgTot.toFixed(1)}</small></div></div>`;
  return `<div class="cch-grid">${cchCard('포지션별 WAR vs 리그 평균',`팀 합계 ${W.tot.toFixed(1)}`,pos,'','자리별 WAR 합계에서 리그 구단 평균을 뺀 값. 오른쪽(파랑)이면 리그보다 강한 자리, 왼쪽(주황)이면 약한 자리입니다. 오른쪽 작은 숫자는 실제 WAR.')}${cchCard('나이 vs WAR',`${W.y}시즌`,cchKey([[CCH_C1,'타자'],[CCH_C2,'투수']])+sc,'','점 크기는 타석·이닝. 25세 이하 유망, 26~30세 전성기, 31세 이상 베테랑 구간으로 나눴습니다.')}${cchCard('WAR 상위',`${W.all.length}명 중 12명`,bars)}${cchCard('연봉 효율','',ppw)}</div>`; }
function cchOppTab(D,tid){ const F=D.flow; if(!F)return cchNone('정규시즌 경기를 치르면 상대·상황별 성적이 나옵니다.'); const S=F.split, r=(l,x)=>({l,w:x.w,l2:x.l,t:x.t,rs:x.rs,ra:x.ra});
  const opp=cchWLRows(F.opp.slice().sort((a,b)=>(b.rs-b.ra)-(a.rs-a.ra)||(b.w-b.l)-(a.w-a.l)||a.tid-b.tid).map(o=>({l:tnick(o.tid),tt:tnick(o.tid)+'전',lh:`<span class="ch-op">${badge(o.tid,14)}${esc(tnick(o.tid))}</span>`,w:o.w,l2:o.l,t:o.t,rs:o.rs,ra:o.ra})),true);
  const sit=cchWLRows([r('홈',S.home),r('원정',S.away),r('1점 차',S.one),r('5점 차 이상',S.blow),r('홈런 친 경기',S.hr),r('홈런 없는 경기',S.nohr)].filter(x=>x.w+x.l2+x.t>0),true);
  const mon=cchWLRows(F.months.map(m=>({l:m.m+'월',w:m.w,l2:m.l,t:m.t,rs:m.rs,ra:m.ra})),true);
  return `<div class="cch-grid cch-g3">${cchCard('상대 구단별',`득실차 순`,cchKey([[CCH_GOOD,'승'],[CCH_BAD,'패']])+opp)}${cchCard('상황별','',sit,'','1점 차·5점 차 이상은 최종 점수 차 기준입니다. 연장전 여부는 경기 기록에 따로 남지 않아 넣지 않았습니다.')}${cchCard('월별','',mon)}</div>`; }
function cchHistTab(D,tid){ const H=D.hist; if(!H.length)return cchNone('끝난 시즌 기록이 아직 없습니다.');
  const n=Math.max(...H.map(h=>h.n)), xl=cchXl(H.length,i=>String(H[i].y),6), notes=[]; { let b=null; H.forEach((h,i)=>{ if(!b||h.fin<b.h.fin)b={h,i}; }); if(b&&H.length>=2)notes.push({i:b.i,v:b.h.fin,t:b.h.champ?`${b.h.y} 우승`:`최고 ${b.h.fin}위`,c:CCH_C1,dn:true}); }
  const rk=H.length>=2?cchPlot({n:H.length,S:[{v:H.map(h=>h.fin),c:CCH_C1,w:2,smooth:false},{v:H.map(h=>h.reg),c:'var(--muted)',w:1.2,dash:true,smooth:false,nolast:true}],lo:1,hi:n,inv:true,ticks:[1,Math.round((1+n)/2),n],fmt:v=>Math.round(v)+'위',xl,notes,tip:i=>`${H[i].y}년 최종 ${H[i].fin}위 · 정규시즌 ${H[i].reg}위 · ${H[i].w}승 ${H[i].l}패${H[i].champ?' · 우승':''}`,aria:'연도별 최종 순위'}):cchNone(`${H[0].y}년 최종 ${H[0].fin}위 · 시즌이 두 번 이상 끝나면 선으로 이어집니다.`);
  const wins=cchCols(H.map(h=>({l:String(h.y).slice(2)+'년',v:[h.w],c:[h.champ?'#d28e05':CCH_C1],t:[`${h.y}년 ${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''} · 정규시즌 ${h.reg}위${h.champ?' · 우승':''}`]})),[CCH_C1],{val:true,aria:'연도별 승수'});
  const A=D.histAll.filter(h=>h.pay!=null), mine=A.filter(h=>h.tid===tid);
  const pay=cchScatter(A.map(h=>({x:h.pay,y:h.w,c:h.tid===tid?CCH_C1:'var(--muted)',hl:h.tid===tid,r:h.tid===tid?11:7,l:h.tid===tid?String(h.y).slice(2)+'년':'',t:`${h.y}년 ${tnick(h.tid)} · 선수 연봉 ${moneyY(h.pay,h.y)} · ${h.w}승 · 최종 ${h.fin}위`})),{fx:v=>money(Math.round(v)),fy:v=>Math.round(v)+'승',trend:true,aria:'구단별 선수 연봉과 승수',empty:'결산 장부가 쌓이면(첫 시즌을 마친 뒤) 그려집니다.'});
  const AT=H.filter(h=>h.att!=null), att=AT.length?cchCols(AT.map(h=>({l:String(h.y).slice(2)+'년',v:[h.att],t:[`${h.y}년 시즌 관중 ${h.att.toLocaleString('ko-KR')}명`]})),[CCH_C3],{val:true,fmt:v=>(v/1e4).toFixed(0)+'만',aria:'연도별 시즌 관중'}):cchNone('결산 관중 기록이 아직 없습니다.');
  return `<div class="cch-grid">${cchCard('순위 궤적',`${H.length}시즌 · 우승 ${H.filter(h=>h.champ).length}회`,cchKey([[CCH_C1,'최종 순위'],['var(--muted)','정규시즌','dash']])+rk)}${cchCard('연도별 승수','',cchKey([[CCH_C1,'승수'],['#d28e05','우승한 해']])+wins)}${cchCard('선수 연봉 vs 승수',`리그 전 구단 · ${A.length}시즌${mine.length?` · 우리 ${mine.length}`:''}`,cchKey([[CCH_C1,esc(tnick(tid))],['var(--muted)','다른 구단'],['var(--ink)','추세선','dash']])+pay,'','결산 장부의 국내·외국인 선수 연봉 합계와 그해 승수. 모든 구단·시즌을 점으로 찍고 이 구단을 강조했습니다. 추세선보다 위면 연봉에 비해 많이 이긴 시즌입니다.')}${cchCard('시즌 관중','결산 장부',att)}</div><p class="small muted cch-note">끝난 시즌만 넣습니다. 처음 시즌처럼 결산 장부가 없는 해는 연봉·관중에서 빠집니다.</p>`; }
const CCH_TABS=[['flow','시즌 흐름'],['pct','팀 백분위'],['bat','타격'],['pit','투구·수비'],['roster','로스터'],['opp','상대·상황'],['hist','연도별']];
function clubChartsView(tid){ if(tid==null||!team(tid))return cchNone('구단 정보가 없습니다.'); let D; try{ D=clubChartData(tid); }catch(e){ console.error(e); return cchNone('기록을 불러오지 못했습니다.'); }
  const it=inTabs('cchart',CCH_TABS,'flow'); let body; try{ body={flow:cchFlowTab,pct:cchPctTab,bat:cchBatTab,pit:cchPitTab,roster:cchRosterTab,opp:cchOppTab,hist:cchHistTab}[it.cur](D,tid); }catch(e){ console.error(e); body=cchNone('차트를 그리지 못했습니다.'); }
  return `<div class="cch" data-club-id="${tid}">${cchKpi(D,tid)}${it.bar}<div class="cch-body">${body}</div></div>`; }
