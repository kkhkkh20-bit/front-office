/* ===== 구단 기록·차트 (owner 12-06 "구단별 통계 등 다양한 차트"): one view for our club (club:charts) and other clubs (teamProfile 'stats') =====
 Data: clubChartData (engine 89c_club_charts, viewMemo). Charts are plain HTML/inline SVG: lines draw in a stretched SVG with non-scaling
 strokes, every label is HTML so it stays readable at 390px; every mark carries a title tooltip. Read-only, no RNG. */
const CCH_C1='var(--acc)', CCH_C2='#e6b93b';
const cchN=(v,dp)=>v==null||!Number.isFinite(v)?'-':dp===3?fmt3(v):dp?v.toFixed(dp):Math.round(v).toLocaleString('ko-KR');
const cchSg=v=>(v>0?'+':'')+v;
const cchMD=d=>{ const o=dobj(d); return `${o.m}/${o.d}`; };
const cchKey=L=>`<div class="cch-key">${L.map(([c,l,dash])=>`<span><i class="${dash?'dash':''}" style="--c:${c}"></i>${l}</span>`).join('')}</div>`;
const cchCard=(t,sub,body,cls)=>`<section class="card cch-c${cls?' '+cls:''}"><h3 class="cch-h">${t}${sub?` <small>${sub}</small>`:''}</h3>${body}</section>`;
const cchNone=t=>`<p class="fx-none">${t}</p>`;
/* line chart. P: [{v, t(title)}]; o: {lo,hi,inv(rank: 1 at top),fmt,xl:[[i,label]],zero,c} */
function cchLine(P,o){ o=o||{}; const n=P.length; if(n<2)return cchNone('점이 두 개 이상 쌓이면 그려집니다.'); const fmt=o.fmt||(v=>String(v)), V=P.map(p=>p.v);
  const dlo=Math.min(...V), dhi=Math.max(...V); let lo=o.lo!=null?o.lo:dlo, hi=o.hi!=null?o.hi:dhi; if(o.zero){ lo=Math.min(lo,0); hi=Math.max(hi,0); } if(hi===lo){ hi+=1; lo-=1; }
  if(o.lo==null&&o.hi==null){ const pd=(hi-lo)*.08; hi+=pd; lo-=pd; }
  const X=i=>i/(n-1)*100, Y=v=>(o.inv?(v-lo)/(hi-lo):(hi-v)/(hi-lo))*100, c=o.c||CCH_C1;
  const ticks=o.ticks||(()=>{ /* data max / 0 (or middle) / data min, rounded; drop a tick that would sit on top of a kept one */ const c0=o.zero&&lo<0&&hi>0?[0]:[]; const cand=c0.concat([Math.round(dhi),Math.round(dlo)],c0.length?[]:[Math.round((dhi+dlo)/2)]), out=[];
    for(const v of cand)if(!out.some(u=>Math.abs(Y(u)-Y(v))<14))out.push(v); return out; })();
  const pts=P.map((p,i)=>`${X(i).toFixed(2)},${Y(p.v).toFixed(2)}`).join(' '), w=100/n;
  const z=o.zero&&lo<0&&hi>0?`<line x1="0" x2="100" y1="${Y(0).toFixed(2)}" y2="${Y(0).toFixed(2)}" class="cch-z"/>`:'';
  const L=P[n-1];
  return `<div class="cch-ln" role="img" aria-label="${esc(o.aria||'')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ticks.map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" class="cch-g"/>`).join('')}${z}<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`
    +ticks.map(v=>`<span class="cch-y" style="top:${Y(v).toFixed(1)}%">${fmt(v)}</span>`).join('')
    +`<i class="cch-dot" style="left:${X(n-1).toFixed(1)}%;top:${Y(L.v).toFixed(1)}%;--c:${c}"></i><span class="cch-v" style="left:${X(n-1).toFixed(1)}%;top:${Y(L.v).toFixed(1)}%">${fmt(L.v)}</span>`
    +P.map((p,i)=>`<b class="cch-hit" style="left:${Math.max(0,X(i)-w/2).toFixed(2)}%;width:${w.toFixed(2)}%" title="${esc(p.t)}"><i style="top:${Y(p.v).toFixed(1)}%;--c:${c}"></i></b>`).join('')
    +(o.xl||[]).map(([i,l],j,a)=>`<span class="cch-x${j===a.length-1&&a.length>1?' end':j===0?' st':''}" style="left:${X(i).toFixed(1)}%">${esc(l)}</span>`).join('')+`</div>`; }
/* x labels: about k evenly spaced */
const cchXl=(n,lab,k)=>{ k=k||5; const out=[]; if(!n)return out; const st=Math.max(1,Math.round((n-1)/(k-1))); for(let i=0;i<n;i+=st)out.push([i,lab(i)]); if(out[out.length-1][0]!==n-1){ if(n-1-out[out.length-1][0]<st/2)out.pop(); out.push([n-1,lab(n-1)]); } return out; };
/* grouped columns (signed allowed). G: [{l, v:[..], t:[titles]}], cols: colors */
function cchCols(G0,cols,o){ o=o||{}; if(!G0.length)return cchNone('기록이 없습니다.'); const V=G0.flatMap(g=>g.v).filter(Number.isFinite); let hi=Math.max(0,...V), lo=Math.min(0,...V); if(hi===lo)hi=1;
  const Y=v=>(hi-v)/(hi-lo)*100, z=Y(0), fmt=o.fmt||(v=>cchN(v));
  return `<div class="cch-cols${o.cls?' '+o.cls:''}" role="img" aria-label="${esc(o.aria||'')}"><div class="cch-cz" style="top:${z.toFixed(1)}%"></div>${G0.map(g=>`<div class="cch-cg">${g.v.map((v,j)=>{ const a=Y(Math.max(v,0)), b=Y(Math.min(v,0)); const k=g.v.length, wd=(k>1?84:56)/k; return `<i title="${esc(g.t[j])}" style="--c:${(g.c&&g.c[j])||cols[j]};top:${a.toFixed(1)}%;height:${Math.max(.8,b-a).toFixed(1)}%;left:${((100-wd*k)/2+j*wd+.6).toFixed(1)}%;width:${(wd-1.2).toFixed(1)}%" class="${v<0?'neg':''}"></i>`; }).join('')}${o.val?`<em style="top:${Y(Math.max(0,...g.v)).toFixed(1)}%">${fmt(g.v[0])}</em>`:''}<span>${esc(g.l)}</span></div>`).join('')}</div>`; }
/* horizontal bars from a zero line (signed). R: [{l, v, t, c, sub}] */
function cchHBars(R,o){ o=o||{}; if(!R.length)return cchNone('기록이 없습니다.'); const V=R.map(r=>r.v); let hi=Math.max(0,...V), lo=Math.min(0,...V); if(hi===lo)hi=1; const P=v=>(v-lo)/(hi-lo)*100, z=P(0), fmt=o.fmt||(v=>v.toFixed(1));
  return `<div class="cch-hb">${R.map(r=>{ const a=Math.min(P(r.v),z), b=Math.max(P(r.v),z); return `<div class="cch-hr" title="${esc(r.t)}"><span class="cch-hl">${r.l}</span><span class="cch-ht">${lo<0?`<em style="left:${z.toFixed(1)}%"></em>`:''}<i style="left:${a.toFixed(1)}%;width:${Math.max(.8,b-a).toFixed(1)}%;--c:${r.c||CCH_C1}"></i></span><b>${fmt(r.v)}</b></div>`; }).join('')}</div>`; }
/* W-L bar rows. R: [{l, w, l2, t, sub}] */
function cchWLRows(R){ if(!R.length)return cchNone('기록이 없습니다.'); return `<div class="cch-hb">${R.map(r=>{ const g=r.w+r.l2+r.t||1; return `<div class="cch-hr" title="${esc(`${r.tt||r.l} ${r.w}승 ${r.l2}패${r.t?` ${r.t}무`:''} · 승률 ${r.w+r.l2?fmt3(r.w/(r.w+r.l2)):'-'}${r.rs!=null?` · 득점 ${r.rs} 실점 ${r.ra}`:''}`)}"><span class="cch-hl">${r.lh||esc(r.l)}</span><span class="cch-ht cch-wl"><i class="w" style="width:${(r.w/g*100).toFixed(1)}%"></i>${r.t?`<i class="t" style="width:${(r.t/g*100).toFixed(1)}%"></i>`:''}<i class="l" style="width:${(r.l2/g*100).toFixed(1)}%"></i><em></em></span><b>${r.w}-${r.l2}${r.t?'-'+r.t:''}</b></div>`; }).join('')}</div>`; }
/* stat rank row: bar = where this club sits between the league's worst and best club; tick = league average */
function cchRankRows(S,n){ return `<div class="cch-hb cch-rk">${S.map(s=>{ const span=s.hi-s.lo||1, pos=v=>s.dir>0?(v-s.lo)/span:(s.hi-v)/span, p=6+pos(s.v)*94, a=6+pos(s.avg)*94;
    const t=`${s.l} ${cchN(s.v,s.dp)} · 리그 ${s.rank}위/${s.n}구단 · 리그 평균 ${cchN(s.avg,s.dp)} · 최고 ${cchN(s.dir>0?s.hi:s.lo,s.dp)} · 최저 ${cchN(s.dir>0?s.lo:s.hi,s.dp)}${s.dir<0?' (낮을수록 좋음)':''}`;
    return `<div class="cch-hr" title="${esc(t)}"><span class="cch-hl">${s.l}</span><span class="cch-ht"><i style="left:0;width:${p.toFixed(1)}%;--c:${s.rank<=3?'var(--good)':s.rank>n-3?'var(--bad)':CCH_C1}"></i><em class="avg" style="left:${a.toFixed(1)}%"></em></span><b>${cchN(s.v,s.dp)}<small>${s.rank}위</small></b></div>`; }).join('')}</div>`; }
/* scatter (history payroll vs wins). P: [{x,y,l,t}] */
function cchScatter(P,o){ if(P.length<2)return cchNone('결산이 두 해 이상 쌓이면 그려집니다.'); const xs=P.map(p=>p.x), ys=P.map(p=>p.y); let x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys); if(x1===x0){x1+=1;x0-=1;} if(y1===y0){y1+=1;y0-=1;} const px=(x1-x0)*.08, py=(y1-y0)*.12; x0-=px; x1+=px; y0-=py; y1+=py;
  const X=v=>(v-x0)/(x1-x0)*100, Y=v=>(y1-v)/(y1-y0)*100;
  return `<div class="cch-ln cch-sc" role="img" aria-label="${esc(o.aria||'')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[y1,(y0+y1)/2,y0].map(v=>`<line x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}" class="cch-g"/>`).join('')}</svg>${[y1-py,y0+py].map(v=>`<span class="cch-y" style="top:${Y(v).toFixed(1)}%">${o.fy(v)}</span>`).join('')}${P.map(p=>`<i class="cch-sp" style="left:${X(p.x).toFixed(1)}%;top:${Y(p.y).toFixed(1)}%" title="${esc(p.t)}"></i><span class="cch-sl" style="left:${X(p.x).toFixed(1)}%;top:${Y(p.y).toFixed(1)}%">${esc(p.l)}</span>`).join('')}<span class="cch-x st" style="left:0">${o.fx(x0+px)}</span><span class="cch-x end" style="left:100%">${o.fx(x1-px)}</span></div>`; }
function cchFlowTab(D,tid){ const F=D.flow; if(!F)return cchNone(`${D.sy||G.year}시즌 정규시즌 경기를 치르면 시즌 흐름이 그려집니다.`);
  const g=F.games, T=F.tot, last=g[g.length-1], nm=esc(tnick(tid));
  const gap=cchLine(g.map(x=>({v:x.gap,t:`${x.i}경기째 ${cchMD(x.d)} · ${x.r>0?'승':x.r<0?'패':'무'} ${x.rs}-${x.ra} ${tnick(x.op)}전 · 승패 마진 ${cchSg(x.gap)}`})),{zero:true,fmt:cchSg,xl:cchXl(g.length,i=>cchMD(g[i].d)),aria:`${tnick(tid)} 승패 마진 추이, 마지막 ${cchSg(last.gap)}`});
  const rk=F.rank.length>=2?cchLine(F.rank.map(x=>({v:x.rk,t:`${cchMD(x.d)} · ${x.rk}위`})),{lo:1,hi:F.n,inv:true,ticks:[1,Math.round((1+F.n)/2),F.n],fmt:v=>Math.round(v)+'위',xl:cchXl(F.rank.length,i=>cchMD(F.rank[i].d)),aria:`${tnick(tid)} 날짜별 순위, 지금 ${F.rank[F.rank.length-1].rk}위`}):cchNone('날짜별 순위가 두 번 이상 쌓이면 그려집니다.');
  const rd=cchLine(g.map(x=>({v:x.rd,t:`${x.i}경기째 ${cchMD(x.d)} · 누적 득실 마진 ${cchSg(x.rd)}`})),{zero:true,fmt:cchSg,c:CCH_C2,xl:cchXl(g.length,i=>cchMD(g[i].d)),aria:`누적 득실 마진 ${cchSg(last.rd)}`});
  const mo=cchCols(F.months.map(m=>({l:m.m+'월',v:[m.rs,m.ra],t:[`${m.m}월 득점 ${m.rs} (${m.g}경기, 경기당 ${(m.rs/m.g).toFixed(1)})`,`${m.m}월 실점 ${m.ra} (${m.g}경기, 경기당 ${(m.ra/m.g).toFixed(1)})`]})),[CCH_C1,CCH_C2],{aria:'월별 득점과 실점'});
  const py=T.rs+T.ra?Math.pow(T.rs,1.83)/(Math.pow(T.rs,1.83)+Math.pow(T.ra,1.83)):.5;
  return `<div class="cch-grid">${cchCard('승패 마진',`${T.w}승 ${T.l}패${T.t?` ${T.t}무`:''} · 5할 ${cchSg(last.gap)}`,gap)}${cchCard('순위 변화',`${F.y}시즌 날짜별`,rk)}${cchCard('월별 득점·실점',`득점 ${T.rs} · 실점 ${T.ra}`,cchKey([[CCH_C1,'득점'],[CCH_C2,'실점']])+mo)}${cchCard('누적 득실 마진',`${cchSg(T.rs-T.ra)} · 득실 기대 승률 ${fmt3(py)}`,rd)}</div><p class="small muted cch-note">${nm} ${F.y}시즌 정규시즌 경기 기록 기준입니다. 점이나 막대에 마우스를 올리면 값이 나옵니다.</p>`; }
function cchRankTab(D,tid){ const R=D.ranks; if(!R)return cchNone('비교할 시즌 기록이 아직 없습니다.');
  const lab=R.y===D.sy?`${R.y}시즌 현재`:`${R.y}시즌 최종`;
  return `<div class="cch-grid">${cchCard('타격',lab+` · ${R.n}개 구단`,cchRankRows(R.bat,R.n))}${cchCard('투수·수비',lab+` · ${R.n}개 구단`,cchRankRows(R.pit,R.n))}</div><p class="small muted cch-note">막대 길이는 리그 최하위 구단(왼쪽 끝)부터 최상위 구단(오른쪽 끝) 사이의 위치이고, 세로 눈금은 리그 평균입니다. 평균자책점·WHIP·볼넷·피홈런·실책은 낮을수록 막대가 깁니다. 상위 3위는 초록, 하위 3위는 빨강입니다.</p>`; }
function cchSplitTab(D,tid){ const F=D.flow; if(!F)return cchNone('정규시즌 경기를 치르면 상황별 성적이 나옵니다.'); const S=F.split, r=(l,x)=>({l,w:x.w,l2:x.l,t:x.t,rs:x.rs,ra:x.ra});
  const sit=cchWLRows([r('홈',S.home),r('원정',S.away),r('1점 차',S.one),r('5점 차 이상',S.blow),r('홈런 친 경기',S.hr),r('홈런 없는 경기',S.nohr)].filter(x=>x.w+x.l2+x.t>0));
  const opp=cchWLRows(F.opp.slice().sort((a,b)=>(b.w-b.l)-(a.w-a.l)||a.tid-b.tid).map(o=>({l:tnick(o.tid),tt:tnick(o.tid)+'전',lh:`<span class="ch-op">${badge(o.tid,14)}${esc(tnick(o.tid))}</span>`,w:o.w,l2:o.l,t:o.t,rs:o.rs,ra:o.ra})));
  const mon=cchWLRows(F.months.map(m=>({l:m.m+'월',w:m.w,l2:m.l,t:m.t,rs:m.rs,ra:m.ra})));
  return `<div class="cch-grid cch-g3">${cchCard('상황별',`${F.y}시즌`,cchKey([['var(--good)','승'],['var(--bad)','패']])+sit)}${cchCard('상대 구단별','승패 마진 순',opp)}${cchCard('월별 승패','',mon)}</div><p class="small muted cch-note">연장전 여부는 경기 기록에 따로 남지 않아 넣지 않았습니다.</p>`; }
function cchWarTab(D,tid){ const W=D.war; if(!W||!(W.bat.length+W.pit.length))return cchNone('선수 기록이 아직 없습니다.');
  const row=x=>({l:`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button><small>${esc(x.pos)}</small>`,v:x.war,t:`${x.name} · ${x.pos} · WAR ${x.war.toFixed(2)} · ${x.isP?ipStr(x.outs)+'이닝':x.pa+'타석'}`,c:x.war<0?'var(--bad)':x.isP?CCH_C2:CCH_C1});
  const pos=cchHBars(W.pos.map(p=>({l:esc(p.pos),v:p.war,t:`${p.pos} 합계 WAR ${p.war.toFixed(1)}`,c:p.war<0?'var(--bad)':/투수/.test(p.pos)?CCH_C2:CCH_C1})));
  const lab=W.y===D.sy?`${W.y}시즌`:`${W.y}시즌 최종`;
  return `<div class="cch-grid cch-g3">${cchCard('타자 WAR 상위',lab+` · ${W.bat.length}명 중 10명`,cchHBars(W.bat.slice(0,10).map(row)))}${cchCard('투수 WAR 상위',lab+` · ${W.pit.length}명 중 10명`,cchHBars(W.pit.slice(0,10).map(row)))}${cchCard('포지션별 WAR',`팀 합계 ${W.tot.toFixed(1)}`,pos)}</div><p class="small muted cch-note">이 구단에서 뛴 1군 기록만 셉니다(시즌 중 이적한 선수는 이 구단 몫만). 포지션은 가장 많이 나선 자리, 투수는 선발 등판이 절반 이상이면 선발입니다.</p>`; }
function cchHistTab(D,tid){ const H=D.hist; if(!H.length)return cchNone('끝난 시즌 기록이 아직 없습니다.');
  const n=Math.max(...H.map(h=>h.n)), xl=cchXl(H.length,i=>String(H[i].y),6);
  const rk=H.length>=2?cchLine(H.map(h=>({v:h.fin,t:`${h.y}년 최종 ${h.fin}위 (정규시즌 ${h.reg}위)${h.champ?' · 우승':''}`})),{lo:1,hi:n,inv:true,ticks:[1,Math.round((1+n)/2),n],fmt:v=>Math.round(v)+'위',xl,aria:'연도별 최종 순위'}):cchNone(`${H[0].y}년 최종 ${H[0].fin}위 · 시즌이 두 번 이상 끝나면 그려집니다.`);
  const wins=cchCols(H.map(h=>({l:String(h.y).slice(2)+'년',v:[h.w],c:[h.champ?'#e6b93b':CCH_C1],t:[`${h.y}년 ${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''} · 정규시즌 ${h.reg}위${h.champ?' · 우승':''}`]})),[CCH_C1],{val:true,aria:'연도별 승수'});
  const P=H.filter(h=>h.pay!=null), A=H.filter(h=>h.att!=null);
  const pay=cchScatter(P.map(h=>({x:h.pay,y:h.w,l:String(h.y).slice(2),t:`${h.y}년 · 선수 연봉 ${money(h.pay)} · ${h.w}승 · 최종 ${h.fin}위`})),{fx:v=>money(Math.round(v)),fy:v=>Math.round(v)+'승',aria:'연도별 선수 연봉과 승수'});
  const att=A.length?cchCols(A.map(h=>({l:String(h.y).slice(2)+'년',v:[h.att],t:[`${h.y}년 시즌 관중 ${h.att.toLocaleString('ko-KR')}명`]})),[CCH_C1],{val:true,fmt:v=>(v/1e4).toFixed(0)+'만',aria:'연도별 시즌 관중'}):cchNone('결산 관중 기록이 없습니다.');
  return `<div class="cch-grid">${cchCard('연도별 최종 순위',`${H.length}시즌`,rk)}${cchCard('연도별 승수',`우승 ${H.filter(h=>h.champ).length}회`,cchKey([[CCH_C1,'승수'],['#e6b93b','우승한 해']])+wins)}${cchCard('선수 연봉과 승수','결산 장부 · 점 = 연도',pay)}${cchCard('시즌 관중','결산 장부',att)}</div><p class="small muted cch-note">끝난 시즌만 넣습니다. 선수 연봉은 결산 장부의 국내·외국인 선수 연봉 합계, 관중은 결산 때 집계한 시즌 관중입니다. 처음 시즌처럼 결산 장부가 없는 해는 빠집니다.</p>`; }
const CCH_TABS=[['flow','시즌 흐름'],['rank','팀 기록 순위'],['split','상황별'],['war','선수 기여'],['hist','연도별']];
function clubChartsView(tid){ if(tid==null||!team(tid))return cchNone('구단 정보가 없습니다.'); let D; try{ D=clubChartData(tid); }catch(e){ console.error(e); return cchNone('기록을 불러오지 못했습니다.'); }
  const it=inTabs('cchart',CCH_TABS,'flow'), body={flow:cchFlowTab,rank:cchRankTab,split:cchSplitTab,war:cchWarTab,hist:cchHistTab}[it.cur](D,tid);
  return `<div class="cch" data-club-id="${tid}">${it.bar}<div class="cch-body">${body}</div></div>`; }
